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

import { Tabs } from 'expo-router';
import { NavigationIcon } from '@/components/NavigationIcon';
import { useAppState } from '@/context/AppStateProvider';

export default function TabLayout() {
  const { isMeasuring } = useAppState();

  return (
    <Tabs
      screenOptions={{
        headerTitleAlign: 'center',
        tabBarLabelPosition: 'below-icon',
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        // Hidden mid-trial so the screen can't be left by accident.
        tabBarStyle: isMeasuring ? { display: 'none' } : undefined,
      }}>
      <Tabs.Screen
        name="users"
        options={{
          title: 'Users',
          headerTitle: 'Participants',
          tabBarIcon: ({ color, size }) => <NavigationIcon name="users" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="index"
        options={{
          title: 'Measure',
          headerTitle: 'Stabilometer',
          tabBarIcon: ({ color, size }) => <NavigationIcon name="measure" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="series"
        options={{
          title: 'Series',
          headerTitle: 'Saved series',
          tabBarIcon: ({ color, size }) => <NavigationIcon name="series" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="chart"
        options={{
          title: 'Chart',
          headerTitle: 'Stability chart',
          tabBarIcon: ({ color, size }) => <NavigationIcon name="chart" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: 'More',
          headerShown: false,
          tabBarIcon: ({ color, size }) => <NavigationIcon name="more" color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
