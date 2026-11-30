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

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

function load(file, dependencies) {
  const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  });
  const exports = {};
  new Function('require', 'exports', outputText)((name) => dependencies[name] ?? require(name), exports);
  return exports;
}

function hookRunner() {
  const slots = [];
  let index = 0;
  const effects = [];
  const react = {
    useState(initial) {
      const slot = index++;
      if (!(slot in slots)) slots[slot] = initial;
      return [slots[slot], (value) => { slots[slot] = typeof value === 'function' ? value(slots[slot]) : value; }];
    },
    useRef(initial) {
      const slot = index++;
      if (!(slot in slots)) slots[slot] = { current: initial };
      return slots[slot];
    },
    useEffect(effect, dependencies) {
      const slot = index++;
      const previous = slots[slot];
      if (!previous || dependencies.some((value, i) => value !== previous.dependencies[i])) {
        effects.push(() => {
          previous?.cleanup?.();
          slots[slot] = { dependencies, cleanup: effect() };
        });
      }
    },
  };
  return {
    react,
    render(hook, ...args) {
      index = 0;
      const result = hook(...args);
      for (const effect of effects.splice(0)) effect();
      return result;
    },
  };
}

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => { values.set(key, value); },
    removeItem: async (key) => { values.delete(key); },
  };
}

const tick = () => new Promise((resolve) => setImmediate(resolve));
const stability = { DEFAULT_PIVOT_HEIGHT_CM: 100, SWAY_MODEL_VERSION: 2, toTrialShape: () => ({}) };
const { translate } = load('src/lib/translations.ts', {});
const languageContext = { useLanguage: () => ({ t: (key, params) => translate('en-US', key, params) }) };

test('migrates default settings once and persists separate participant settings and selection', async () => {
  const storage = memoryStorage({
    'stabilometer.measurement-options.v1': JSON.stringify({
      trialsPerSeries: 4, durationS: 45, pivotHeightCm: 87.5, defaultLabel: 'baseline',
    }),
  });
  const runner = hookRunner();
  const options = load('src/hooks/useMeasurementOptions.ts', {
    'expo-sqlite/kv-store': storage, react: runner.react, '@/lib/stability': stability,
  });
  const { useParticipants } = load('src/hooks/useParticipants.ts', {
    'expo-sqlite/kv-store': storage, react: runner.react, '@/hooks/useMeasurementOptions': options,
  });
  runner.render(useParticipants);
  await tick();
  let hook = runner.render(useParticipants);
  assert.deepEqual(hook.data.participants[0], {
    id: 'default', name: 'Default', pivotHeightCm: 87.5, defaultLabel: 'baseline',
  });
  await hook.createParticipant(' P01 ');
  hook = runner.render(useParticipants);
  assert.throws(() => hook.createParticipant('p01'), /unique/);
  const newId = hook.data.participants[1].id;
  await hook.selectParticipant(newId);
  hook = runner.render(useParticipants);
  await hook.updateParticipant({ pivotHeightCm: 120, defaultLabel: 'follow-up' });
  hook = runner.render(useParticipants);
  assert.equal(hook.data.currentId, newId);
  assert.equal(hook.data.participants[0].pivotHeightCm, 87.5);
  assert.equal(hook.data.participants[1].defaultLabel, 'follow-up');

  const freshRunner = hookRunner();
  const freshHook = load('src/hooks/useParticipants.ts', {
    'expo-sqlite/kv-store': storage, react: freshRunner.react, '@/hooks/useMeasurementOptions': options,
  }).useParticipants;
  freshRunner.render(freshHook);
  await tick();
  const restored = freshRunner.render(freshHook).data;
  assert.equal(restored.currentId, newId);
  assert.equal(restored.participants[1].pivotHeightCm, 120);
});

test('series are loaded, saved, and cleared only for the selected participant', async () => {
  const legacyKey = 'stabilometer.series-history.v1';
  const storage = memoryStorage({ [legacyKey]: JSON.stringify([{ id: 'old', label: 'legacy' }]) });
  const runner = hookRunner();
  const { useSeriesHistory } = load('src/hooks/useSeriesHistory.ts', {
    'expo-sqlite/kv-store': storage, react: runner.react, '@/lib/stability': stability,
  });
  runner.render(useSeriesHistory, 'default');
  await tick();
  let hook = runner.render(useSeriesHistory, 'default');
  assert.equal(hook.history[0].id, 'old');
  hook = runner.render(useSeriesHistory, 'p1');
  assert.equal(hook.isLoading, true);
  assert.deepEqual(hook.history, []);
  await tick();
  hook = runner.render(useSeriesHistory, 'p1');
  await hook.saveSeries('With orthosis', {}, [], 30, 120, 'new');
  hook = runner.render(useSeriesHistory, 'p1');
  assert.equal(hook.history[0].label, 'new');
  assert.equal(JSON.parse(storage.values.get(legacyKey))[0].id, 'old');
  await hook.clearHistory();
  assert.equal(storage.values.has(`${legacyKey}.p1`), false);
  runner.render(useSeriesHistory, 'default');
  await tick();
  assert.equal(runner.render(useSeriesHistory, 'default').history[0].id, 'old');
});

test('a pending save stays with its original participant when switching', async () => {
  const legacyKey = 'stabilometer.series-history.v1';
  const storage = memoryStorage();
  let release;
  const blocked = new Promise((resolve) => { release = resolve; });
  const setItem = storage.setItem;
  storage.setItem = async (key, value) => {
    if (key === legacyKey) await blocked;
    await setItem(key, value);
  };
  const runner = hookRunner();
  const { useSeriesHistory } = load('src/hooks/useSeriesHistory.ts', {
    'expo-sqlite/kv-store': storage, react: runner.react, '@/lib/stability': stability,
  });
  runner.render(useSeriesHistory, 'default');
  await tick();
  const save = runner.render(useSeriesHistory, 'default').saveSeries('With orthosis', {}, [], 30, 100, 'original');
  await tick();
  assert.equal(runner.render(useSeriesHistory, 'p1').isLoading, true);
  release();
  await save;
  await tick();
  const other = runner.render(useSeriesHistory, 'p1');
  assert.equal(other.isLoading, false);
  assert.deepEqual(other.history, []);
  assert.equal(JSON.parse(storage.values.get(legacyKey))[0].label, 'original');
});

test('corrupt history is not overwritten by a new save', async () => {
  const legacyKey = 'stabilometer.series-history.v1';
  const storage = memoryStorage({ [legacyKey]: 'not valid json' });
  const runner = hookRunner();
  const { useSeriesHistory } = load('src/hooks/useSeriesHistory.ts', {
    'expo-sqlite/kv-store': storage, react: runner.react, '@/lib/stability': stability,
  });
  const hook = runner.render(useSeriesHistory, 'default');
  await assert.rejects(hook.saveSeries('With orthosis', {}, [], 30, 100));
  assert.equal(storage.values.get(legacyKey), 'not valid json');
});

test('switching during an unfinished series requires explicit confirmation', () => {
  const runner = hookRunner();
  const selected = [];
  const jsx = { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) };
  const screen = load('src/app/(tabs)/users.tsx', {
    react: runner.react,
    'react/jsx-runtime': jsx,
    'react-native': {
      Pressable: 'Pressable', ScrollView: 'ScrollView', Text: 'Text', TextInput: 'TextInput', View: 'View',
      StyleSheet: { create: (styles) => styles },
    },
    '@/components/commonStyles': { commonStyles: {} },
    '@/context/LanguageProvider': languageContext,
    '@/hooks/useParticipants': { MAX_PARTICIPANT_NAME_LENGTH: 40 },
    '@/context/AppStateProvider': { useAppState: () => ({
      participants: [{ id: 'default', name: 'Default' }, { id: 'p1', name: 'P01' }],
      currentParticipant: { id: 'default', name: 'Default' },
      createParticipant: () => Promise.resolve(),
      selectParticipant: (id) => { selected.push(id); return Promise.resolve(); },
      isSeriesInProgress: true,
    }) },
  }).default;
  const descendants = (node) => {
    if (Array.isArray(node)) return node.flatMap(descendants);
    if (!node || typeof node !== 'object') return [];
    return [node, ...descendants(node.props.children)];
  };
  const text = (node) => {
    if (Array.isArray(node)) return node.map(text).join('');
    if (!node || typeof node !== 'object') return node ?? '';
    return text(node.props.children);
  };
  const button = (tree, label) => descendants(tree).find((node) => node.type === 'Pressable' && text(node) === label);
  let tree = runner.render(screen);
  button(tree, 'P01').props.onPress();
  tree = runner.render(screen);
  assert.deepEqual(selected, []);
  button(tree, 'Cancel').props.onPress();
  tree = runner.render(screen);
  assert.equal(button(tree, 'Discard and switch'), undefined);
  button(tree, 'P01').props.onPress();
  tree = runner.render(screen);
  button(tree, 'Discard and switch').props.onPress();
  assert.deepEqual(selected, ['p1']);
});

test('measurement options are shared while labels and heights follow the participant', () => {
  const runner = hookRunner();
  const profiles = {
    data: {
      currentId: 'default',
      participants: [
        { id: 'default', name: 'Default', pivotHeightCm: 90, defaultLabel: 'A' },
        { id: 'p1', name: 'P01', pivotHeightCm: 110, defaultLabel: 'B' },
      ],
    },
    error: null,
    createParticipant: async () => {},
    selectParticipant: async (id) => { profiles.data.currentId = id; },
    updateParticipant: async (values) => {
      Object.assign(profiles.data.participants.find((participant) => participant.id === profiles.data.currentId), values);
    },
  };
  let globalOptions = { trialsPerSeries: 3, durationS: 30, pivotHeightCm: 90, defaultLabel: 'A' };
  const jsx = { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) };
  const { AppStateProvider } = load('src/context/AppStateProvider.tsx', {
    react: { ...runner.react, createContext: () => ({ Provider: 'Provider' }), useCallback: (fn) => fn, useContext: () => null },
    'react/jsx-runtime': jsx,
    'react-native': { Text: 'Text', View: 'View' },
    '@/context/LanguageProvider': languageContext,
    '@/hooks/useParticipants': { useParticipants: () => profiles },
    '@/hooks/useMeasurementOptions': { useMeasurementOptions: () => ({
      options: globalOptions,
      optionsLoading: false,
      optionsError: false,
      updateOptions: (next) => { globalOptions = next; },
    }) },
    '@/hooks/useSeriesHistory': { useSeriesHistory: () => ({ history: [], isLoading: false, historyError: false }) },
  });
  let state = runner.render(AppStateProvider, { children: null }).props.value;
  state.updateOptions({ ...state.options, durationS: 45 });
  state.updateOptions({ ...state.options, defaultLabel: 'updated', pivotHeightCm: 95 });
  assert.equal(globalOptions.durationS, 45);
  assert.equal(globalOptions.defaultLabel, 'A');
  profiles.data.currentId = 'p1';
  state = runner.render(AppStateProvider, { children: null }).props.value;
  assert.equal(state.options.durationS, 45);
  assert.equal(state.options.pivotHeightCm, 110);
  assert.equal(state.options.defaultLabel, 'B');
  profiles.data.currentId = 'default';
  state = runner.render(AppStateProvider, { children: null }).props.value;
  assert.equal(state.options.pivotHeightCm, 95);
  assert.equal(state.options.defaultLabel, 'updated');
});
