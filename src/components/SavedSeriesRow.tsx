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
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ReadoutRow } from '@/components/ReadoutRow';
import { useLanguage } from '@/context/LanguageProvider';
import { seriesPivotHeightCm, type SavedSeries } from '@/hooks/useSeriesHistory';
import { SWAY_MODEL_VERSION } from '@/lib/stability';
import { conditionKey } from '@/lib/translations';

export function SavedSeriesRow({
  series,
  selectionMode,
  selected,
  onToggleSelected,
  onStartSelection,
  onLabelChange,
}: {
  series: SavedSeries;
  selectionMode: boolean;
  selected: boolean;
  onToggleSelected: (id: string) => void;
  onStartSelection: (id: string) => void;
  onLabelChange: (id: string, label: string) => void;
}) {
  const [label, setLabel] = useState(series.label ?? '');
  const { t, language, number } = useLanguage();
  const title = label.trim() || t(conditionKey(series.condition));

  return (
    <View style={styles.row}>
      {selectionMode && (
        <View style={[styles.checkbox, selected && styles.checkboxChecked]}>
          {selected && <Text style={styles.checkmark}>✓</Text>}
        </View>
      )}
      <View style={[styles.historyItem, selected && styles.historyItemSelected]}>
        <View style={styles.seriesHeader}>
          <TextInput
            accessibilityLabel={t('seriesLabel')}
            editable={!selectionMode}
            maxLength={60}
            placeholder={t('addLabel')}
            returnKeyType="done"
            style={styles.seriesLabelInput}
            value={label}
            onChangeText={setLabel}
            onEndEditing={() => {
              void onLabelChange(series.id, label);
            }}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('seriesDetails', { title })}
          accessibilityHint={t('selectSeriesHint')}
          delayLongPress={500}
          disabled={selectionMode}
          style={styles.seriesDetails}
          onLongPress={() => onStartSelection(series.id)}>
          <Text style={styles.historyCondition}>{t(conditionKey(series.condition))}</Text>
          <Text style={styles.historyDate}>{new Date(series.recordedAt).toLocaleString(language)}</Text>
          {series.swayModel !== SWAY_MODEL_VERSION && (
            <Text style={styles.outdatedNote}>
              {t('oldSeriesWarning')}
            </Text>
          )}
          <ReadoutRow label={t('trials')} value={`${series.aggregate.count}`} />
          {typeof series.durationS === 'number' && (
            <ReadoutRow label={t('trialDuration')} value={`${series.durationS} s`} />
          )}
          <ReadoutRow label={t('height')} value={`${number(seriesPivotHeightCm(series))} cm`} />
          <ReadoutRow label={t('meanSwayArea')} value={`${number(series.aggregate.meanSwayAreaCm2, 1)} cm²`} />
          <ReadoutRow label={t('areaSD')} value={`${number(series.aggregate.sdSwayAreaCm2, 1)} cm²`} />
          <ReadoutRow label={t('areaCV')} value={`${number(series.aggregate.cvPercent, 0)}%`} />
          <ReadoutRow label={t('stabilityIndex')} value={number(series.aggregate.meanStabilityIndex, 1)} />
          {typeof series.aggregate.meanPathLengthMm === 'number' ? (
            <>
              <ReadoutRow
                label={t('meanPath')}
                value={`${number(series.aggregate.meanPathLengthMm, 0)} mm`}
              />
              <ReadoutRow
                label={t('pathSD')}
                value={`${number(series.aggregate.sdPathLengthMm, 1)} mm`}
              />
              <ReadoutRow
                label={t('pathCV')}
                value={`${number(series.aggregate.cvPathLengthPercent, 0)}%`}
              />
              {series.trialPathLengthsMm?.map((pathLengthMm, index) => (
                <ReadoutRow key={index} label={t('trialPath', { trial: index + 1 })} value={`${number(pathLengthMm, 0)} mm`} />
              ))}
            </>
          ) : (
            <ReadoutRow label={t('pathLength')} value={t('pathUnavailable')} />
          )}
        </Pressable>
      </View>
      {selectionMode && (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={title}
          accessibilityState={{ checked: selected }}
          style={StyleSheet.absoluteFill}
          onPress={() => onToggleSelected(series.id)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkbox: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: '#8a99a6',
    borderWidth: 2,
    borderRadius: 6,
    backgroundColor: '#fff',
  },
  checkboxChecked: {
    borderColor: '#2f6fed',
    backgroundColor: '#2f6fed',
  },
  checkmark: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  historyItem: {
    flex: 1,
    padding: 16,
    borderColor: '#d5dce5',
    borderWidth: 1,
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  historyItemSelected: {
    borderColor: '#2f6fed',
    borderWidth: 2,
    backgroundColor: '#f1f6ff',
  },
  seriesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  seriesLabelInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 40,
    paddingVertical: 6,
    borderBottomColor: '#b9c4d1',
    borderBottomWidth: 1,
    color: '#202733',
    fontSize: 17,
    fontWeight: '700',
  },
  historyCondition: {
    color: '#202733',
    fontSize: 17,
    fontWeight: '700',
  },
  historyDate: {
    color: '#666',
    fontSize: 13,
    marginBottom: 4,
  },
  seriesDetails: {
    marginTop: 8,
    gap: 6,
  },
  outdatedNote: {
    color: '#b00020',
    fontSize: 13,
  },
});
