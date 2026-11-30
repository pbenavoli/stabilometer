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
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { commonStyles } from '@/components/commonStyles';
import { useLanguage } from '@/context/LanguageProvider';
import type { LanguagePreference, TranslationKey } from '@/lib/translations';

const choices: { value: LanguagePreference; label: TranslationKey }[] = [
  { value: 'system', label: 'systemLanguage' },
  { value: 'en-US', label: 'englishUS' },
  { value: 'fr', label: 'french' },
];

export default function LanguageScreen() {
  const { preference, setPreference, t } = useLanguage();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  const select = async (value: LanguagePreference) => {
    if (saving || value === preference) return;
    setSaving(true);
    try {
      await setPreference(value);
      setError(false);
    } catch (reason) {
      console.warn('[language] Could not change preference:', reason);
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={commonStyles.title}>{t('language')}</Text>
      <Text style={styles.hint}>{t('languageHint')}</Text>
      {choices.map((choice) => (
        <Pressable
          key={choice.value}
          accessibilityRole="radio"
          accessibilityState={{ checked: preference === choice.value, disabled: saving }}
          disabled={saving}
          style={[styles.item, preference === choice.value && styles.selected]}
          onPress={() => void select(choice.value)}>
          <Text style={styles.itemText}>{t(choice.label)}</Text>
          {preference === choice.value && <Text style={styles.checkmark}>✓</Text>}
        </Pressable>
      ))}
      {error && <Text accessibilityRole="alert" style={styles.error}>{t('languageSaveError')}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, alignItems: 'center', padding: 24, paddingBottom: 48, gap: 8 },
  hint: { alignSelf: 'stretch', color: '#666', fontSize: 14 },
  item: { alignSelf: 'stretch', minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderWidth: 1, borderColor: '#d5dce5', borderRadius: 8, backgroundColor: '#fff' },
  selected: { borderColor: '#2f6fed', backgroundColor: '#f1f6ff' },
  itemText: { color: '#202733', fontSize: 16, fontWeight: '600', flexShrink: 1 },
  checkmark: { color: '#2f6fed', fontSize: 18, fontWeight: '700' },
  error: { alignSelf: 'stretch', color: '#b00020', fontSize: 14 },
});
