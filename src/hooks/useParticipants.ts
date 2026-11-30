/*
Copyright (C) 2026 Patrick Benavoli

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program. If not, see <https://gnu.org>.
*/

import Storage from 'expo-sqlite/kv-store';
import { useEffect, useRef, useState } from 'react';
import { DEFAULT_MEASUREMENT_OPTIONS, parseOptions } from '@/hooks/useMeasurementOptions';

const STORAGE_KEY = 'stabilometer.participants.v1';
const LEGACY_OPTIONS_KEY = 'stabilometer.measurement-options.v1';
export const MAX_PARTICIPANT_NAME_LENGTH = 40;

export interface Participant {
  id: string;
  name: string;
  defaultLabel: string;
  pivotHeightCm: number;
}

export interface ParticipantsData {
  participants: Participant[];
  currentId: string;
}

export function initialParticipants(legacyOptions: string | null): ParticipantsData {
  const { defaultLabel, pivotHeightCm } = parseOptions(legacyOptions);
  return { participants: [{ id: 'default', name: 'Default', defaultLabel, pivotHeightCm }], currentId: 'default' };
}

export function parseParticipants(value: string): ParticipantsData {
  const data: unknown = JSON.parse(value);
  if (!data || typeof data !== 'object' || !('participants' in data) || !('currentId' in data) ||
      !Array.isArray(data.participants) || typeof data.currentId !== 'string' ||
      data.participants.length === 0 || !data.participants.every((participant: unknown) => {
        if (!participant || typeof participant !== 'object') return false;
        const item = participant as Partial<Participant>;
        return typeof item.id === 'string' && item.id.length > 0 &&
          typeof item.name === 'string' && item.name.trim().length > 0 &&
          typeof item.defaultLabel === 'string' && typeof item.pivotHeightCm === 'number' &&
          Number.isFinite(item.pivotHeightCm) && item.pivotHeightCm > 0;
      }) || !data.participants.some((participant: Participant) => participant.id === data.currentId)) {
    throw new Error('Invalid participant data');
  }
  return data as ParticipantsData;
}

export function useParticipants() {
  const [data, setData] = useState<ParticipantsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dataRef = useRef<ParticipantsData | null>(null);
  const queueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let mounted = true;
    async function load() {
      const stored = await Storage.getItem(STORAGE_KEY);
      const next = stored === null
        ? initialParticipants(await Storage.getItem(LEGACY_OPTIONS_KEY))
        : parseParticipants(stored);
      if (stored === null) await Storage.setItem(STORAGE_KEY, JSON.stringify(next));
      if (mounted) {
        dataRef.current = next;
        setData(next);
      }
    }
    void load().catch((reason: unknown) => {
      console.warn('[participants] Could not load:', reason);
      if (mounted) setError('Could not load participants. Restart the app and try again.');
    });
    return () => { mounted = false; };
  }, []);

  function persist(next: ParticipantsData) {
    dataRef.current = next;
    setData(next);
    const operation = queueRef.current.then(() => Storage.setItem(STORAGE_KEY, JSON.stringify(next)));
    queueRef.current = operation.catch((reason: unknown) => {
      console.warn('[participants] Could not save:', reason);
      setError('Could not save participant changes. Check storage and restart the app.');
    });
    return operation;
  }

  function createParticipant(name: string) {
    const current = dataRef.current;
    const trimmed = name.trim();
    if (!current) throw new Error('Participants are still loading');
    if (!trimmed || trimmed.length > MAX_PARTICIPANT_NAME_LENGTH ||
        current.participants.some((participant) => participant.name.toLowerCase() === trimmed.toLowerCase())) {
      throw new Error('Enter a unique participant name.');
    }
    const participant: Participant = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name: trimmed,
      defaultLabel: '',
      pivotHeightCm: DEFAULT_MEASUREMENT_OPTIONS.pivotHeightCm,
    };
    return persist({ ...current, participants: [...current.participants, participant] });
  }

  function selectParticipant(id: string) {
    const current = dataRef.current;
    if (!current || !current.participants.some((participant) => participant.id === id)) {
      throw new Error('Participant not found');
    }
    return persist({ ...current, currentId: id });
  }

  function updateParticipant(values: Pick<Participant, 'defaultLabel' | 'pivotHeightCm'>) {
    const current = dataRef.current;
    if (!current) throw new Error('Participants are still loading');
    return persist({
      ...current,
      participants: current.participants.map((participant) =>
        participant.id === current.currentId ? { ...participant, ...values } : participant),
    });
  }

  return { data, error, createParticipant, selectParticipant, updateParticipant };
}
