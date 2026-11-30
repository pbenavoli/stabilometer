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

import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { commonStyles } from '@/components/commonStyles';
import { NavigationIcon } from '@/components/NavigationIcon';
import { useLanguage } from '@/context/LanguageProvider';

export default function MoreScreen() {
  const { t } = useLanguage();
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={commonStyles.title}>{t('more')}</Text>
      <Link href="/more/live" asChild>
        <Pressable accessibilityRole="button" style={styles.item}>
          <NavigationIcon name="live" color="#2f6fed" />
          <Text style={styles.itemText}>{t('liveAngles')}</Text>
        </Pressable>
      </Link>
      <Link href="/more/language" asChild>
        <Pressable accessibilityRole="button" style={styles.item}>
          <NavigationIcon name="language" color="#2f6fed" />
          <Text style={styles.itemText}>{t('language')}</Text>
        </Pressable>
      </Link>
      <Link href="/more/about" asChild>
        <Pressable accessibilityRole="button" style={styles.item}>
          <NavigationIcon name="about" color="#2f6fed" />
          <Text style={styles.itemText}>{t('about')}</Text>
        </Pressable>
      </Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    alignItems: 'center',
    padding: 24,
    paddingBottom: 48,
    gap: 8,
  },
  item: {
    alignSelf: 'stretch',
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#d5dce5',
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  itemText: {
    color: '#202733',
    fontSize: 16,
    fontWeight: '600',
    flexShrink: 1,
  },
});
