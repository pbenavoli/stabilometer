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

import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { commonStyles } from '@/components/commonStyles';
import { useAppState } from '@/context/AppStateProvider';
import { useLanguage } from '@/context/LanguageProvider';
import { MAX_PARTICIPANT_NAME_LENGTH, ParticipantNameError } from '@/hooks/useParticipants';
import type { TranslationKey } from '@/lib/translations';

export default function UsersScreen() {
  const { participants, currentParticipant, createParticipant, selectParticipant, isSeriesInProgress } = useAppState();
  const { t } = useLanguage();
  const [name, setName] = useState('');
  const [message, setMessage] = useState<TranslationKey | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const addParticipant = async () => {
    try {
      await createParticipant(name);
      setName('');
      setMessage(null);
    } catch (error) {
      if (!(error instanceof ParticipantNameError)) console.warn('[participants] Could not create participant:', error);
      setMessage(error instanceof ParticipantNameError ? 'uniqueParticipant' : 'createParticipantError');
    }
  };

  const switchParticipant = (id: string) => {
    setPendingId(null);
    void selectParticipant(id).catch((error: unknown) => {
      console.warn('[participants] Could not select participant:', error);
      setMessage('selectParticipantError');
    });
  };

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={commonStyles.title}>{t('participants')}</Text>
      <Text style={styles.hint}>{t('participantHint')}</Text>
      {participants.map((participant) => (
        <Pressable
          key={participant.id}
          accessibilityRole="button"
          accessibilityState={{ selected: participant.id === currentParticipant.id }}
          style={[styles.participant, participant.id === currentParticipant.id && styles.selected]}
          onPress={() => {
            if (participant.id === currentParticipant.id) {
              setPendingId(null);
              return;
            }
            if (isSeriesInProgress) setPendingId(participant.id);
            else switchParticipant(participant.id);
          }}>
          <Text style={styles.participantName}>
            {participant.name}{participant.id === currentParticipant.id ? t('current') : ''}
          </Text>
        </Pressable>
      ))}
      {pendingId && (
        <View style={styles.confirmation}>
          <Text style={styles.hint}>{t('switchWarning')}</Text>
          <Pressable accessibilityRole="button" style={styles.confirmButton} onPress={() => switchParticipant(pendingId)}>
            <Text style={commonStyles.buttonText}>{t('discardSwitch')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={styles.cancelButton} onPress={() => setPendingId(null)}>
            <Text style={styles.cancelText}>{t('cancel')}</Text>
          </Pressable>
        </View>
      )}
      <Text style={styles.label}>{t('newParticipant')}</Text>
      <TextInput
        accessibilityLabel={t('participantName')}
        maxLength={MAX_PARTICIPANT_NAME_LENGTH}
        placeholder={t('participantPlaceholder')}
        returnKeyType="done"
        style={styles.input}
        value={name}
        onChangeText={setName}
      />
      {message ? <Text accessibilityRole="alert" style={styles.error}>{t(message)}</Text> : null}
      <Pressable accessibilityRole="button" style={commonStyles.button} onPress={() => void addParticipant()}>
        <Text style={commonStyles.buttonText}>{t('addParticipant')}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, alignItems: 'center', padding: 24, paddingBottom: 48, gap: 8 },
  hint: { alignSelf: 'stretch', color: '#666', fontSize: 14 },
  participant: { alignSelf: 'stretch', minHeight: 48, justifyContent: 'center', padding: 12, borderWidth: 1, borderColor: '#d5dce5', borderRadius: 8, backgroundColor: '#fff' },
  selected: { borderColor: '#2f6fed', backgroundColor: '#f1f6ff' },
  participantName: { color: '#202733', fontSize: 16, fontWeight: '600' },
  label: { alignSelf: 'stretch', marginTop: 16, color: '#444', fontSize: 14, fontWeight: '600' },
  input: { alignSelf: 'stretch', minHeight: 44, paddingHorizontal: 10, borderColor: '#b9c4d1', borderWidth: 1, borderRadius: 6, color: '#202733', fontSize: 16 },
  error: { alignSelf: 'stretch', color: '#b00020', fontSize: 14 },
  confirmation: { alignSelf: 'stretch', padding: 12, gap: 8, borderWidth: 1, borderColor: '#b00020', borderRadius: 8 },
  confirmButton: { alignItems: 'center', padding: 12, backgroundColor: '#b00020', borderRadius: 8 },
  cancelButton: { alignItems: 'center', padding: 12 },
  cancelText: { color: '#2f6fed', fontWeight: '600' },
});
