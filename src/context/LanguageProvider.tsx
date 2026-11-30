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

import { useLocales } from 'expo-localization';
import Storage from 'expo-sqlite/kv-store';
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import {
  type Language,
  type LanguagePreference,
  type TranslationKey,
  type TranslationParams,
  formatNumber,
  resolveLanguage,
  translate,
} from '@/lib/translations';

const STORAGE_KEY = 'stabilometer.language.v1';

interface LanguageState {
  language: Language;
  preference: LanguagePreference;
  setPreference: (preference: LanguagePreference) => Promise<void>;
  t: (key: TranslationKey, params?: TranslationParams) => string;
  number: (value: number, fractionDigits?: number) => string;
}

const LanguageContext = createContext<LanguageState | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const locales = useLocales();
  const [preference, setPreferenceState] = useState<LanguagePreference>('system');
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const writeQueue = useRef<Promise<void>>(Promise.resolve());
  const language = resolveLanguage(preference, locales.map((locale) => locale.languageCode));
  const t = (key: TranslationKey, params?: TranslationParams) => translate(language, key, params);

  useEffect(() => {
    let mounted = true;
    async function load() {
      const value = await Storage.getItem(STORAGE_KEY);
      if (value !== null && value !== 'system' && value !== 'en-US' && value !== 'fr') {
        throw new Error('Invalid language preference');
      }
      if (mounted && value !== null) setPreferenceState(value);
    }
    void load()
      .catch((error: unknown) => {
        console.warn('[language] Could not load preference:', error);
        if (mounted) setLoadError(true);
      })
      .finally(() => {
        if (mounted) setLoaded(true);
      });
    return () => { mounted = false; };
  }, []);

  function setPreference(next: LanguagePreference) {
    const operation = writeQueue.current.then(async () => {
      await Storage.setItem(STORAGE_KEY, next);
      setPreferenceState(next);
      setLoadError(false);
    });
    writeQueue.current = operation.catch((error: unknown) => {
      console.warn('[language] Could not save preference:', error);
    });
    return operation;
  }

  if (!loaded) {
    return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}><Text>{t('loading')}</Text></View>;
  }

  return (
    <LanguageContext.Provider value={{
      language,
      preference,
      setPreference,
      t,
      number: (value, fractionDigits) => formatNumber(language, value, fractionDigits),
    }}>
      {loadError && <Text accessibilityRole="alert" style={{ color: '#b00020', padding: 8 }}>{t('languageLoadError')}</Text>}
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error('useLanguage must be used inside LanguageProvider');
  return value;
}
