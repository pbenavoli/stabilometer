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
import type { StabilityMetrics, TrialAggregate, TrialShape } from '@/lib/stability';
import { DEFAULT_PIVOT_HEIGHT_CM, SWAY_MODEL_VERSION, toTrialShape } from '@/lib/stability';

const STORAGE_KEY = 'stabilometer.series-history.v1';

export type MeasurementCondition = 'Without orthosis' | 'With orthosis';

export interface SavedSeries {
  id: string;
  recordedAt: string;
  condition: MeasurementCondition;
  label?: string;
  aggregate: TrialAggregate;
  trialAreasCm2: number[];
  trialPathLengthsMm?: number[];
  durationS?: number;
  /** Older series were recorded using the fixed 100 cm height. */
  pivotHeightCm?: number;
  /** Centred paths and ellipses used by the chart; absent on series saved before charting existed. */
  trialShapes?: TrialShape[];
  /** Version of the sway maths used; absent or older means the values came from the flawed Euler-angle model. */
  swayModel?: number;
}

export const seriesPivotHeightCm = (series: SavedSeries) => series.pivotHeightCm ?? DEFAULT_PIVOT_HEIGHT_CM;

function parseHistory(value: string | null): SavedSeries[] {
  if (!value) return [];
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed)) throw new Error('Invalid series history');
  return parsed as SavedSeries[];
}

export function useSeriesHistory(participantId = 'default') {
  const [history, setHistory] = useState<SavedSeries[]>([]);
  const [historyId, setHistoryId] = useState(participantId);
  const [isLoading, setIsLoading] = useState(true);
  const [historyError, setHistoryError] = useState(false);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const activeParticipantRef = useRef(participantId);
  const storageKey = participantId === 'default' ? STORAGE_KEY : `${STORAGE_KEY}.${participantId}`;

  function updateHistory(transform: (current: SavedSeries[]) => SavedSeries[]) {
    const operation = writeQueueRef.current.then(async () => {
      const stored = await Storage.getItem(storageKey);
      const nextHistory = transform(parseHistory(stored));
      if (nextHistory.length === 0) {
        await Storage.removeItem(storageKey);
      } else {
        await Storage.setItem(storageKey, JSON.stringify(nextHistory));
      }
      if (activeParticipantRef.current === participantId) setHistory(nextHistory);
    });
    writeQueueRef.current = operation.catch(() => undefined);
    return operation;
  }

  useEffect(() => {
    let isMounted = true;
    activeParticipantRef.current = participantId;

    async function loadHistory() {
      try {
        await writeQueueRef.current;
        const stored = await Storage.getItem(storageKey);
        if (isMounted && activeParticipantRef.current === participantId) {
          setHistory(parseHistory(stored));
          setHistoryId(participantId);
          setHistoryError(false);
        }
      } catch (error) {
        console.warn('[series history] Could not load:', error);
        if (isMounted) setHistoryError(true);
      } finally {
        if (isMounted && activeParticipantRef.current === participantId) setIsLoading(false);
      }
    }

    void loadHistory();
    return () => {
      isMounted = false;
    };
  }, [participantId, storageKey]);

  async function saveSeries(
    condition: MeasurementCondition,
    aggregate: TrialAggregate,
    trials: StabilityMetrics[],
    durationS: number,
    pivotHeightCm: number,
    label?: string,
  ) {
    const trimmedLabel = label?.trim();
    const savedSeries: SavedSeries = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      recordedAt: new Date().toISOString(),
      condition,
      ...(trimmedLabel ? { label: trimmedLabel } : {}),
      aggregate,
      trialAreasCm2: trials.map((trial) => trial.swayAreaCm2),
      trialPathLengthsMm: trials.map((trial) => trial.pathLengthCm * 10),
      durationS,
      pivotHeightCm,
      trialShapes: trials.map(toTrialShape),
      swayModel: SWAY_MODEL_VERSION,
    };

    await updateHistory((current) => [savedSeries, ...current]);
  }

  async function clearHistory() {
    await updateHistory(() => []);
  }

  async function updateSeriesLabel(id: string, label: string) {
    await updateHistory((current) => current.map((series) => (series.id === id ? { ...series, label } : series)));
  }

  async function deleteSeries(ids: string[]) {
    await updateHistory((current) => current.filter((series) => !ids.includes(series.id)));
  }

  return {
    history: historyId === participantId ? history : [],
    isLoading: isLoading || historyId !== participantId,
    historyError,
    saveSeries,
    clearHistory,
    updateSeriesLabel,
    deleteSeries,
  };
}