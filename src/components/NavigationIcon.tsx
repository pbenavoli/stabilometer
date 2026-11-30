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

import type { ReactNode } from 'react';
import type { ColorValue } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

type IconName = 'users' | 'measure' | 'series' | 'chart' | 'more' | 'live' | 'about' | 'language';

const icons = {
  users: (
    <>
      <Circle cx="9" cy="8" r="3" />
      <Path d="M3.5 19v-1.5a5.5 5.5 0 0 1 11 0V19zM16 5.5a3 3 0 0 1 0 5.8M17 13.5a4.5 4.5 0 0 1 3.5 4.4V19H17" />
    </>
  ),
  measure: (
    <>
      <Rect x="7" y="2.5" width="10" height="19" rx="2" />
      <Path d="M9 11.5h2l1-2.5 1.5 5 1-2.5H16M11 19h2" />
    </>
  ),
  series: (
    <>
      <Rect x="5" y="3" width="14" height="18" rx="2" />
      <Path d="M9 8h6M9 12h6M9 16h6" />
    </>
  ),
  chart: (
    <>
      <Path d="M4 3v17h17M7 16l4-5 3 2 5-7" />
      <Circle cx="19" cy="6" r="1" />
    </>
  ),
  more: (
    <>
      <Circle cx="5" cy="12" r="1.5" />
      <Circle cx="12" cy="12" r="1.5" />
      <Circle cx="19" cy="12" r="1.5" />
    </>
  ),
  live: (
    <>
      <Circle cx="12" cy="12" r="9" />
      <Path d="M3 12h4l2-4 3 8 2-4h7" />
    </>
  ),
  about: (
    <>
      <Circle cx="12" cy="12" r="9" />
      <Path d="M12 10.5v6M12 7.5h.01" />
    </>
  ),
  language: (
    <>
      <Circle cx="12" cy="12" r="9" />
      <Path d="M3 12h18M12 3c-3 3-3 15 0 18M12 3c3 3 3 15 0 18M5 7h14M5 17h14" />
    </>
  ),
} satisfies Record<IconName, ReactNode>;

export function NavigationIcon({ name, color, size = 24 }: { name: IconName; color: ColorValue; size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <G fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        {icons[name]}
      </G>
    </Svg>
  );
}
