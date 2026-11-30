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

import { createContext, type ReactNode, useCallback, useContext, useState } from 'react';
import { Text, View } from 'react-native';
import { type MeasurementOptions, useMeasurementOptions } from '@/hooks/useMeasurementOptions';
import { useParticipants } from '@/hooks/useParticipants';
import { type MeasurementCondition, useSeriesHistory } from '@/hooks/useSeriesHistory';
import { useLanguage } from '@/context/LanguageProvider';

/** Saved-series id picked for each condition's chart slot. */
export type ChartSelection = Partial<Record<MeasurementCondition, string>>;

type AppState = ReturnType<typeof useSeriesHistory> & {
    options: MeasurementOptions;
    updateOptions: (next: MeasurementOptions) => void;
    participants: NonNullable<ReturnType<typeof useParticipants>['data']>['participants'];
    currentParticipant: NonNullable<ReturnType<typeof useParticipants>['data']>['participants'][number];
    createParticipant: ReturnType<typeof useParticipants>['createParticipant'];
    selectParticipant: ReturnType<typeof useParticipants>['selectParticipant'];
    isSeriesInProgress: boolean;
    setIsSeriesInProgress: (inProgress: boolean) => void;
    /** True while a countdown or recording is running; the tab bar is hidden to avoid mid-trial navigation. */
    isMeasuring: boolean;
    setIsMeasuring: (isMeasuring: boolean) => void;
    chartSelection: ChartSelection;
    setChartSeries: (condition: MeasurementCondition, id: string | null) => void;
    clearChart: () => void;
  };

const AppStateContext = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const profiles = useParticipants();
  const { t } = useLanguage();
  const currentParticipant = profiles.data?.participants.find((participant) => participant.id === profiles.data?.currentId);
  const history = useSeriesHistory(currentParticipant?.id);
  const measurementOptions = useMeasurementOptions();
  const [isMeasuring, setIsMeasuring] = useState(false);
  const [isSeriesInProgress, setIsSeriesInProgress] = useState(false);
  const [chartSelection, setChartSelection] = useState<ChartSelection>({});

  const setChartSeries = useCallback((condition: MeasurementCondition, id: string | null) => {
    setChartSelection((previous) => {
      const next = { ...previous };
      if (id) next[condition] = id;
      else delete next[condition];
      return next;
    });
  }, []);

  const clearChart = useCallback(() => setChartSelection({}), []);

  if (!profiles.data || !currentParticipant || measurementOptions.optionsLoading || measurementOptions.optionsError ||
      history.isLoading || history.historyError) {
    const message = profiles.error === 'load' ? t('participantsLoadError') : (measurementOptions.optionsError || history.historyError
      ? t('dataLoadError')
      : t('loading'));
    return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}><Text>{message}</Text></View>;
  }

  const options = {
    ...measurementOptions.options,
    defaultLabel: currentParticipant.defaultLabel,
    pivotHeightCm: currentParticipant.pivotHeightCm,
  };
  const updateOptions = (next: MeasurementOptions) => {
    if (next.durationS !== options.durationS || next.trialsPerSeries !== options.trialsPerSeries) {
      measurementOptions.updateOptions({
        ...measurementOptions.options,
        durationS: next.durationS,
        trialsPerSeries: next.trialsPerSeries,
      });
    }
    if (next.defaultLabel !== options.defaultLabel || next.pivotHeightCm !== options.pivotHeightCm) {
      void profiles.updateParticipant({ defaultLabel: next.defaultLabel, pivotHeightCm: next.pivotHeightCm })
        .catch((error: unknown) => console.warn('[participants] Could not update settings:', error));
    }
  };
  const selectParticipant = (id: string) => {
    clearChart();
    setIsSeriesInProgress(false);
    return profiles.selectParticipant(id);
  };

  return (
    <AppStateContext.Provider
      value={{
        ...history,
        options,
        updateOptions,
        participants: profiles.data.participants,
        currentParticipant,
        createParticipant: profiles.createParticipant,
        selectParticipant,
        isSeriesInProgress,
        setIsSeriesInProgress,
        isMeasuring,
        setIsMeasuring,
        chartSelection,
        setChartSeries,
        clearChart,
      }}>
      {profiles.error === 'save' && <Text accessibilityRole="alert" style={{ color: '#b00020', padding: 8 }}>{t('participantsSaveError')}</Text>}
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const state = useContext(AppStateContext);
  if (!state) throw new Error('useAppState must be used inside AppStateProvider');
  return state;
}
