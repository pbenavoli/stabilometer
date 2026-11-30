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

import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { commonStyles } from '@/components/commonStyles';
import { OptionStepper } from '@/components/OptionStepper';
import { ReadoutRow } from '@/components/ReadoutRow';
import { SwayPlot } from '@/components/SwayPlot';
import { useAppState } from '@/context/AppStateProvider';
import { useLanguage } from '@/context/LanguageProvider';
import { useDeviceMotion } from '@/hooks/useDeviceMotion';
import {
  DURATION_STEP_S,
  MAX_DURATION_S,
  MAX_DEFAULT_LABEL_LENGTH,
  MAX_TRIALS,
  MIN_DURATION_S,
  MIN_TRIALS,
} from '@/hooks/useMeasurementOptions';
import { useMotionSession } from '@/hooks/useMotionSession';
import type { MeasurementCondition } from '@/hooks/useSeriesHistory';
import { useSessionSounds } from '@/hooks/useSessionSounds';
import { strongBuzz } from '@/lib/haptics';
import { parsePivotHeight } from '@/lib/pivotHeight';
import { conditionKey } from '@/lib/translations';
import { aggregateTrials, computeStabilityMetrics, type StabilityMetrics } from '@/lib/stability';

export default function MeasureScreen() {
  const { status, subscribe } = useDeviceMotion();
  const { options, updateOptions, saveSeries, setIsMeasuring, currentParticipant, setIsSeriesInProgress } = useAppState();
  const { t, number } = useLanguage();
  const { playStart, playEnd } = useSessionSounds();
  const [trials, setTrials] = useState<StabilityMetrics[]>([]);
  const [condition, setCondition] = useState<MeasurementCondition>('Without orthosis');
  const [showOptions, setShowOptions] = useState(false);
  const [heightInput, setHeightInput] = useState<string | null>(null);
  const savedHeight = number(options.pivotHeightCm);
  const heightValue = parsePivotHeight(heightInput ?? savedHeight);

  const session = useMotionSession(subscribe, {
    durationMs: options.durationS * 1000,
    onRecordingStart: () => playStart(trials.length + 1),
    onRecordingStop: () => {
      playEnd();
      setIsMeasuring(false);
    },
  });

  const handleStart = () => {
    if (heightValue === null) return;
    Keyboard.dismiss();
    if (heightValue !== options.pivotHeightCm) {
      updateOptions({ ...options, pivotHeightCm: heightValue });
    }
    strongBuzz();
    setIsSeriesInProgress(true);
    setIsMeasuring(true);
    session.start();
  };

  const handleStop = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    session.stop();
  };

  const metrics = useMemo(
    () => (session.state === 'done' ? computeStabilityMetrics(session.samples, options.pivotHeightCm) : null),
    [session.state, session.samples, options.pivotHeightCm],
  );

  const recordedThisTrialRef = useRef(false);

  // Append the trial's metrics to the series exactly once when a recording finishes.
  useEffect(() => {
    if (session.state === 'done' && metrics && !recordedThisTrialRef.current) {
      recordedThisTrialRef.current = true;
      setTrials((prev) => [...prev, metrics]);
    }
    if (session.state !== 'done') {
      recordedThisTrialRef.current = false;
    }
  }, [session.state, metrics]);

  const seriesComplete = trials.length >= options.trialsPerSeries;
  const aggregate = useMemo(() => (seriesComplete ? aggregateTrials(trials) : null), [seriesComplete, trials]);
  const savedSeriesRef = useRef(false);

  useEffect(() => {
    if (seriesComplete && aggregate && !savedSeriesRef.current) {
      savedSeriesRef.current = true;
      setIsSeriesInProgress(false);
      void saveSeries(condition, aggregate, trials, options.durationS, options.pivotHeightCm, options.defaultLabel).catch(
        (error: unknown) => console.warn('[series history] Could not save series:', error),
      );
    }
    if (!seriesComplete) {
      savedSeriesRef.current = false;
    }
  }, [aggregate, condition, options.defaultLabel, options.durationS, options.pivotHeightCm, saveSeries, seriesComplete, setIsSeriesInProgress, trials]);

  const startNewSeries = () => {
    setTrials([]);
    setIsSeriesInProgress(false);
    session.reset();
  };

  if (showOptions) {
    return (
      <ScrollView alwaysBounceVertical={false} contentContainerStyle={styles.container}>
        <Text style={commonStyles.title}>{t('options')}</Text>
        <OptionStepper
          label={t('trialsPerSeries')}
          valueText={`${options.trialsPerSeries}`}
          canDecrease={options.trialsPerSeries > MIN_TRIALS}
          canIncrease={options.trialsPerSeries < MAX_TRIALS}
          onDecrease={() => updateOptions({ ...options, trialsPerSeries: options.trialsPerSeries - 1 })}
          onIncrease={() => updateOptions({ ...options, trialsPerSeries: options.trialsPerSeries + 1 })}
        />
        <OptionStepper
          label={t('trialDuration')}
          valueText={`${options.durationS} s`}
          canDecrease={options.durationS > MIN_DURATION_S}
          canIncrease={options.durationS < MAX_DURATION_S}
          onDecrease={() => updateOptions({ ...options, durationS: options.durationS - DURATION_STEP_S })}
          onIncrease={() => updateOptions({ ...options, durationS: options.durationS + DURATION_STEP_S })}
        />
        <Pressable style={commonStyles.button} onPress={() => setShowOptions(false)}>
          <Text style={commonStyles.buttonText}>{t('done')}</Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      alwaysBounceVertical={false}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled">
      <Text style={commonStyles.title}>Stabilometer</Text>
      <Text style={commonStyles.subtitle}>{t('participant', { name: currentParticipant.name })}</Text>
      <Text style={commonStyles.subtitle}>{t('sensorStatus', { status: t(status) })}</Text>

      {status === 'unavailable' && (
        <Text style={styles.warning}>{t('sensorsUnavailable')}</Text>
      )}
      {status === 'denied' && (
        <Text style={styles.warning}>
          {t('permissionDenied')}
        </Text>
      )}

      {status === 'ready' && session.state === 'idle' && (
        <>
          {trials.length === 0 ? (
            <View style={styles.conditionPicker}>
              <Text style={styles.conditionLabel}>{t('measurementCondition')}</Text>
              <View style={styles.segmentedControl}>
                {(['Without orthosis', 'With orthosis'] as const).map((option) => (
                  <Pressable
                    key={option}
                    accessibilityRole="button"
                    accessibilityState={{ selected: condition === option }}
                    style={[styles.segment, condition === option && styles.segmentSelected]}
                    onPress={() => setCondition(option)}>
                    <Text style={[styles.segmentText, condition === option && styles.segmentTextSelected]}>
                      {t(conditionKey(option))}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.conditionLabel}>{t('defaultSeriesLabel')}</Text>
              <TextInput
                accessibilityLabel={t('defaultSeriesLabel')}
                maxLength={MAX_DEFAULT_LABEL_LENGTH}
                placeholder={t('optionalLabel')}
                returnKeyType="done"
                style={styles.labelInput}
                value={options.defaultLabel}
                onChangeText={(defaultLabel) => updateOptions({ ...options, defaultLabel })}
              />
              <Text style={styles.conditionLabel}>{t('heightCm')}</Text>
              <Text style={styles.heightHint}>{t('heightHint')}</Text>
              <TextInput
                accessibilityLabel={t('heightAccessibility')}
                keyboardType="decimal-pad"
                maxLength={8}
                style={styles.labelInput}
                value={heightInput ?? savedHeight}
                onChangeText={setHeightInput}
                onBlur={() => {
                  if (heightValue !== null && heightValue !== options.pivotHeightCm) {
                    updateOptions({ ...options, pivotHeightCm: heightValue });
                  }
                  if (heightValue !== null) setHeightInput(null);
                }}
              />
              {heightValue === null && <Text style={styles.warning}>{t('heightInvalid')}</Text>}
            </View>
          ) : (
            <Text style={styles.conditionStatus}>
              {options.defaultLabel.trim() ? `${t(conditionKey(condition))} · ${options.defaultLabel.trim()}` : t(conditionKey(condition))}
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: trials.length === 0 && heightValue === null }}
            disabled={trials.length === 0 && heightValue === null}
            style={[styles.bigButton, trials.length === 0 && heightValue === null && styles.disabledButton]}
            onPressIn={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
            onPress={handleStart}>
            <Text style={styles.bigButtonText}>
              {trials.length === 0
                ? t('startSeries')
                : t('startTrial', { trial: trials.length + 1, total: options.trialsPerSeries })}
            </Text>
          </Pressable>
          {trials.length === 0 && (
            <Pressable accessibilityRole="button" style={styles.optionsButton} onPress={() => setShowOptions(true)}>
              <Text style={styles.optionsButtonText}>
                {t('optionsSummary', { count: options.trialsPerSeries, duration: options.durationS })}
              </Text>
            </Pressable>
          )}
        </>
      )}

      {session.state === 'countdown' && (
        <View style={styles.readout}>
          <Text style={styles.countdown}>{Math.ceil(session.remainingMs / 1000)}</Text>
          <Text style={commonStyles.subtitle}>{t('getReady')}</Text>
        </View>
      )}

      {session.state === 'recording' && (
        <View style={styles.readout}>
          <Text style={styles.countdown}>{Math.ceil(session.remainingMs / 1000)}s</Text>
          <Text style={commonStyles.subtitle}>{t('holdPhone')}</Text>
          <Pressable style={[styles.bigButton, styles.stopButton]} onPress={handleStop}>
            <Text style={styles.bigButtonText}>{t('stop')}</Text>
          </Pressable>
        </View>
      )}

      {session.state === 'done' && !seriesComplete && (
        <View style={styles.readout}>
          <Text style={commonStyles.subtitle}>
            {t('trialComplete', { trial: trials.length, total: options.trialsPerSeries })}
          </Text>
          {metrics && (
            <>
              <ReadoutRow label={t('swayArea')} value={`${number(metrics.swayAreaCm2, 1)} cm²`} />
              <ReadoutRow
                label={t('estimatedPath')}
                value={`${number(metrics.pathLengthCm * 10, 0)} mm`}
              />
              <ReadoutRow label={t('meanSpeed')} value={`${number(metrics.meanVelocityCmPerS, 2)} cm/s`} />
              <ReadoutRow label={t('stabilityIndex')} value={number(metrics.stabilityIndex, 1)} />
              <SwayPlot points={metrics.points} />
            </>
          )}
          <Pressable style={commonStyles.button} onPress={session.reset}>
            <Text style={commonStyles.buttonText}>{t('continueTrial', { trial: trials.length + 1 })}</Text>
          </Pressable>
          <Pressable style={styles.textButton} onPress={startNewSeries}>
            <Text style={styles.textButtonLabel}>{t('restartSeries')}</Text>
          </Pressable>
        </View>
      )}

      {session.state === 'done' && seriesComplete && aggregate && (
        <View style={styles.readout}>
          <Text style={commonStyles.subtitle}>{t('allTrialsComplete', { count: options.trialsPerSeries })}</Text>
          <ReadoutRow label={t('meanSwayArea')} value={`${number(aggregate.meanSwayAreaCm2, 1)} cm²`} />
          <ReadoutRow label={t('areaSD')} value={`${number(aggregate.sdSwayAreaCm2, 1)} cm²`} />
          <ReadoutRow label={t('areaCV')} value={`${number(aggregate.cvPercent, 0)}%`} />
          <ReadoutRow label={t('stabilityIndex')} value={number(aggregate.meanStabilityIndex, 1)} />
          <ReadoutRow
            label={t('meanPath')}
            value={`${number(aggregate.meanPathLengthMm, 0)} mm`}
          />
          <ReadoutRow label={t('pathSD')} value={`${number(aggregate.sdPathLengthMm, 1)} mm`} />
          <ReadoutRow
            label={t('pathCV')}
            value={`${number(aggregate.cvPathLengthPercent, 0)}%`}
          />
          {trials.map((trial, index) => (
            <View key={index}>
              <ReadoutRow label={t('trialArea', { trial: index + 1 })} value={`${number(trial.swayAreaCm2, 1)} cm²`} />
              <ReadoutRow
                label={t('trialPath', { trial: index + 1 })}
                value={`${number(trial.pathLengthCm * 10, 0)} mm`}
              />
            </View>
          ))}
          <Pressable style={commonStyles.button} onPress={startNewSeries}>
            <Text style={commonStyles.buttonText}>{t('startNewSeries')}</Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  conditionPicker: {
    alignSelf: 'stretch',
    marginTop: 16,
    gap: 8,
  },
  labelInput: {
    minHeight: 44,
    paddingHorizontal: 10,
    borderColor: '#b9c4d1',
    borderWidth: 1,
    borderRadius: 6,
    color: '#202733',
    fontSize: 16,
  },
  conditionLabel: {
    color: '#444',
    fontSize: 14,
    fontWeight: '600',
  },
  heightHint: {
    color: '#666',
    fontSize: 13,
  },
  disabledButton: {
    opacity: 0.5,
  },
  segmentedControl: {
    flexDirection: 'row',
    borderColor: '#2f6fed',
    borderWidth: 1,
    borderRadius: 6,
    overflow: 'hidden',
  },
  segment: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  segmentSelected: {
    backgroundColor: '#2f6fed',
  },
  segmentText: {
    color: '#2f6fed',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  segmentTextSelected: {
    color: '#fff',
  },
  conditionStatus: {
    alignSelf: 'center',
    color: '#444',
    fontSize: 16,
    fontWeight: '600',
  },
  warning: {
    fontSize: 14,
    color: '#b00020',
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  textButton: {
    marginTop: 12,
    alignSelf: 'center',
  },
  textButtonLabel: {
    color: '#666',
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  readout: {
    marginTop: 16,
    gap: 4,
    alignSelf: 'stretch',
  },
  optionsButton: {
    alignSelf: 'center',
    minHeight: 44,
    justifyContent: 'center',
    marginTop: 12,
    paddingHorizontal: 16,
    borderColor: '#2f6fed',
    borderWidth: 1,
    borderRadius: 8,
  },
  optionsButtonText: {
    color: '#2f6fed',
    fontSize: 15,
    fontWeight: '600',
  },
  stopButton: {
    backgroundColor: '#b00020',
  },
  bigButton: {
    marginTop: 24,
    alignSelf: 'stretch',
    minHeight: 220,
    borderRadius: 16,
    backgroundColor: '#2f6fed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigButtonText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  countdown: {
    fontSize: 48,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
