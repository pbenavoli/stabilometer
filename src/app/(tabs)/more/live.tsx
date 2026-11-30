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

import { useFocusEffect } from 'expo-router';
import type { DeviceMotionMeasurement } from 'expo-sensors';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { commonStyles } from '@/components/commonStyles';
import { ReadoutRow } from '@/components/ReadoutRow';
import { useAppState } from '@/context/AppStateProvider';
import { useLanguage } from '@/context/LanguageProvider';
import { useDeviceMotion } from '@/hooks/useDeviceMotion';
import { gravityOf, leanDegrees, tiltSines } from '@/lib/orientation';

const DISPLAY_INTERVAL_MS = 100;
const LEVEL_FULL_SCALE_DEG = 5;
const LEVEL_DOT_SIZE = 18;
const RAD_TO_DEG = 180 / Math.PI;

const clamp = (value: number) => Math.max(-1, Math.min(1, value));

export default function LiveScreen() {
  const { status, subscribe } = useDeviceMotion();
  const { options } = useAppState();
  const { t, number } = useLanguage();
  const direction = (deg: number, positive: string, negative: string) =>
    `${number(Math.abs(deg), 1)}° ${deg >= 0 ? positive : negative}`;
  const degrees = (radians: number | undefined) => radians === undefined ? '—' : `${number(radians * RAD_TO_DEG, 1)}°`;
  const { width } = useWindowDimensions();
  const [reading, setReading] = useState<DeviceMotionMeasurement | null>(null);
  const latestRef = useRef<DeviceMotionMeasurement | null>(null);

  // Stream only while this screen is focused, and repaint at a calm rate rather than at the sensor rate.
  useFocusEffect(
    useCallback(() => {
      if (status !== 'ready') return undefined;
      const unsubscribe = subscribe((measurement) => {
        latestRef.current = measurement;
      });
      const timer = setInterval(() => setReading(latestRef.current), DISPLAY_INTERVAL_MS);
      return () => {
        unsubscribe();
        clearInterval(timer);
      };
    }, [status, subscribe]),
  );

  const gravity = reading ? gravityOf(reading) : null;
  const lean = gravity ? leanDegrees(gravity) : null;
  const tilt = gravity ? tiltSines(gravity.x, gravity.y, gravity.z) : null;

  const levelSize = Math.min(width - 96, 280);
  const travel = levelSize / 2 - LEVEL_DOT_SIZE / 2;
  const dotLeft = levelSize / 2 - LEVEL_DOT_SIZE / 2 + (lean ? clamp(lean.lateralDeg / LEVEL_FULL_SCALE_DEG) * travel : 0);
  const dotTop = levelSize / 2 - LEVEL_DOT_SIZE / 2 - (lean ? clamp(lean.forwardDeg / LEVEL_FULL_SCALE_DEG) * travel : 0);

  return (
    <ScrollView alwaysBounceVertical={false} contentContainerStyle={styles.content}>
      <Text style={commonStyles.title}>{t('liveAngles')}</Text>
      <Text style={styles.hint}>
        {t('liveHint')}
      </Text>

      {status !== 'ready' ? (
        <Text style={styles.warning}>
          {t(status === 'checking' ? 'checkingSensors' : 'sensorsUnavailableOrDenied')}
        </Text>
      ) : (
        <>
          <View
            accessibilityLabel={
              lean
                ? t('level', {
                  lateral: direction(lean.lateralDeg, t('rightDirection'), t('leftDirection')),
                  forward: direction(lean.forwardDeg, t('forward'), t('backward')),
                })
                : t('levelWaiting')
            }
            style={[styles.level, { width: levelSize, height: levelSize }]}>
            <View style={styles.levelVertical} />
            <View style={styles.levelHorizontal} />
            <Text style={[styles.levelLabel, styles.levelFront]}>{t('front')}</Text>
            <Text style={[styles.levelLabel, styles.levelBack]}>{t('back')}</Text>
            <Text style={[styles.levelLabel, styles.levelLeft]}>{t('left')}</Text>
            <Text style={[styles.levelLabel, styles.levelRight]}>{t('right')}</Text>
            <View style={[styles.levelDot, { left: dotLeft, top: dotTop }]} />
          </View>
          <Text style={styles.hint}>{t('fullScale', { degrees: LEVEL_FULL_SCALE_DEG })}</Text>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('leanForChart')}</Text>
            <ReadoutRow label={t('leftRight')} value={lean ? direction(lean.lateralDeg, t('rightDirection'), t('leftDirection')) : '—'} />
            <ReadoutRow label={t('frontBack')} value={lean ? direction(lean.forwardDeg, t('forward'), t('backward')) : '—'} />
            <ReadoutRow
              label={t('swayLeftRight', { height: number(options.pivotHeightCm) })}
              value={tilt ? `${number(options.pivotHeightCm * tilt.right, 2)} cm` : '—'}
            />
            <ReadoutRow
              label={t('swayFrontBack', { height: number(options.pivotHeightCm) })}
              value={tilt ? `${number(options.pivotHeightCm * tilt.forward, 2)} cm` : '—'}
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('gravity')}</Text>
            <ReadoutRow label={t('xAxis')} value={gravity ? `${number(gravity.x, 2)} m/s²` : '—'} />
            <ReadoutRow label={t('yAxis')} value={gravity ? `${number(gravity.y, 2)} m/s²` : '—'} />
            <ReadoutRow label={t('zAxis')} value={gravity ? `${number(gravity.z, 2)} m/s²` : '—'} />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('rawAngles')}</Text>
            <ReadoutRow label={t('yaw')} value={degrees(reading?.rotation.alpha)} />
            <ReadoutRow label={t('pitch')} value={degrees(reading?.rotation.beta)} />
            <ReadoutRow label={t('roll')} value={degrees(reading?.rotation.gamma)} />
            <Text style={styles.hint}>
              {t('anglesHint')}
            </Text>
          </View>
        </>
      )}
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
  hint: {
    alignSelf: 'stretch',
    color: '#666',
    fontSize: 13,
  },
  warning: {
    color: '#b00020',
    fontSize: 14,
    textAlign: 'center',
  },
  level: {
    marginTop: 12,
    borderColor: '#b9c4d1',
    borderWidth: 1,
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  levelVertical: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '50%',
    width: 1,
    backgroundColor: '#d5dce5',
  },
  levelHorizontal: {
    position: 'absolute',
    right: 0,
    left: 0,
    top: '50%',
    height: 1,
    backgroundColor: '#d5dce5',
  },
  levelLabel: {
    position: 'absolute',
    color: '#344955',
    fontSize: 12,
    fontWeight: '700',
  },
  levelFront: {
    top: 4,
    alignSelf: 'center',
  },
  levelBack: {
    bottom: 4,
    alignSelf: 'center',
  },
  levelLeft: {
    left: 6,
    top: '50%',
    marginTop: 6,
  },
  levelRight: {
    right: 6,
    top: '50%',
    marginTop: 6,
  },
  levelDot: {
    position: 'absolute',
    width: LEVEL_DOT_SIZE,
    height: LEVEL_DOT_SIZE,
    borderRadius: LEVEL_DOT_SIZE / 2,
    backgroundColor: '#2f6fed',
  },
  section: {
    alignSelf: 'stretch',
    marginTop: 16,
    gap: 4,
  },
  sectionTitle: {
    color: '#202733',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
});
