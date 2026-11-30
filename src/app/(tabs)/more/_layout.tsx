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

import { Stack } from 'expo-router';

export default function MoreLayout() {
  return (
    <Stack screenOptions={{ headerTitleAlign: 'center', headerTransparent: false }}>
      <Stack.Screen name="index" options={{ title: 'More' }} />
      <Stack.Screen name="live" options={{ title: 'Live angles' }} />
      <Stack.Screen name="about" options={{ title: 'About' }} />
    </Stack>
  );
}
