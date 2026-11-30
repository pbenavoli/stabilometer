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

function load(file, dependencies = {}) {
  const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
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
    createContext: () => ({ Provider: 'Provider' }),
    useContext: () => null,
    useState(initial) {
      const slot = index++;
      if (!(slot in slots)) slots[slot] = initial;
      return [slots[slot], (value) => { slots[slot] = value; }];
    },
    useRef(initial) {
      const slot = index++;
      if (!(slot in slots)) slots[slot] = { current: initial };
      return slots[slot];
    },
    useEffect(effect) {
      const slot = index++;
      if (!(slot in slots)) effects.push(() => { slots[slot] = effect(); });
    },
  };
  return {
    react,
    render(component) {
      index = 0;
      const result = component({ children: 'app' });
      for (const effect of effects.splice(0)) effect();
      return result;
    },
  };
}

const translations = load('src/lib/translations.ts');
const jsx = { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) };
const tick = () => new Promise((resolve) => setImmediate(resolve));

test('system language chooses the first supported language and explicit choice wins', () => {
  const { resolveLanguage, translate, conditionKey, formatNumber } = translations;
  assert.equal(resolveLanguage('system', ['de', 'fr', 'en']), 'fr');
  assert.equal(resolveLanguage('system', ['de', null]), 'en-US');
  assert.equal(resolveLanguage('system', ['en', 'fr']), 'en-US');
  assert.equal(resolveLanguage('en-US', ['fr']), 'en-US');
  assert.equal(resolveLanguage('fr', ['en']), 'fr');
  assert.equal(translate('fr', conditionKey('Without orthosis')), 'Sans orthèse');
  assert.equal(translate('en-US', conditionKey('Without orthosis')), 'Without orthosis');
  assert.equal(translate('fr', 'participant', { name: 'P01' }), 'Participant : P01');
  assert.equal(formatNumber('fr', 87.5), '87,5');
  assert.equal(formatNumber('fr', 2.55, 1), '2,5');
  assert.equal(formatNumber('en-US', 2.55, 1), '2.5');
});

test('language choice persists, restores, and system mode follows locale changes', async () => {
  const values = new Map();
  const storage = {
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => { values.set(key, value); },
  };
  let locale = 'fr';
  const makeProvider = (runner) => load('src/context/LanguageProvider.tsx', {
    'expo-localization': { useLocales: () => [{ languageCode: locale }] },
    'expo-sqlite/kv-store': storage,
    react: runner.react,
    'react/jsx-runtime': jsx,
    'react-native': { Text: 'Text', View: 'View' },
    '@/lib/translations': translations,
  }).LanguageProvider;

  const runner = hookRunner();
  const Provider = makeProvider(runner);
  assert.equal(runner.render(Provider).type, 'View');
  await tick();
  let state = runner.render(Provider).props.value;
  assert.equal(state.preference, 'system');
  assert.equal(state.language, 'fr');
  await state.setPreference('en-US');
  locale = 'fr';
  state = runner.render(Provider).props.value;
  assert.equal(state.language, 'en-US');
  assert.equal(values.get('stabilometer.language.v1'), 'en-US');

  const restoredRunner = hookRunner();
  const RestoredProvider = makeProvider(restoredRunner);
  restoredRunner.render(RestoredProvider);
  await tick();
  state = restoredRunner.render(RestoredProvider).props.value;
  assert.equal(state.preference, 'en-US');
  assert.equal(state.language, 'en-US');
  await state.setPreference('system');
  state = restoredRunner.render(RestoredProvider).props.value;
  assert.equal(state.language, 'fr');
  locale = 'en';
  state = restoredRunner.render(RestoredProvider).props.value;
  assert.equal(state.language, 'en-US');
});

test('failed language writes do not change the active preference', async () => {
  const storage = {
    getItem: async () => null,
    setItem: async () => { throw new Error('storage unavailable'); },
  };
  const runner = hookRunner();
  const Provider = load('src/context/LanguageProvider.tsx', {
    'expo-localization': { useLocales: () => [{ languageCode: 'en' }] },
    'expo-sqlite/kv-store': storage,
    react: runner.react,
    'react/jsx-runtime': jsx,
    'react-native': { Text: 'Text', View: 'View' },
    '@/lib/translations': translations,
  }).LanguageProvider;
  runner.render(Provider);
  await tick();
  await assert.rejects(runner.render(Provider).props.value.setPreference('fr'), /storage unavailable/);
  assert.equal(runner.render(Provider).props.value.preference, 'system');
});

test('language menu selects a preference and reports save failures', async () => {
  const runner = hookRunner();
  let preference = 'system';
  let fail = false;
  const Screen = load('src/app/(tabs)/more/language.tsx', {
    react: runner.react,
    'react/jsx-runtime': jsx,
    'react-native': {
      Pressable: 'Pressable', ScrollView: 'ScrollView', Text: 'Text',
      StyleSheet: { create: (styles) => styles },
    },
    '@/components/commonStyles': { commonStyles: {} },
    '@/context/LanguageProvider': { useLanguage: () => ({
      preference,
      setPreference: async (value) => {
        if (fail) throw new Error('storage unavailable');
        preference = value;
      },
      t: (key, params) => translations.translate('en-US', key, params),
    }) },
  }).default;
  const nodes = (node) => {
    if (Array.isArray(node)) return node.flatMap(nodes);
    if (!node || typeof node !== 'object') return [];
    return [node, ...nodes(node.props.children)];
  };
  const radios = () => nodes(runner.render(Screen)).filter((node) => node.props.accessibilityRole === 'radio');
  let choices = radios();
  assert.deepEqual(choices.map((choice) => choice.props.accessibilityState.checked), [true, false, false]);
  choices[2].props.onPress();
  await tick();
  choices = radios();
  assert.equal(preference, 'fr');
  assert.deepEqual(choices.map((choice) => choice.props.accessibilityState.checked), [false, false, true]);
  fail = true;
  choices[1].props.onPress();
  await tick();
  const tree = runner.render(Screen);
  assert.equal(preference, 'fr');
  assert.ok(nodes(tree).some((node) => node.props.accessibilityRole === 'alert' &&
    node.props.children === 'Could not save the language preference. Please try again.'));
});

test('French translations preserve all English interpolation fields', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/lib/translations.ts'), 'utf8');
  const file = ts.createSourceFile('translations.ts', source, ts.ScriptTarget.Latest, true);
  const dictionaries = {};
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && (node.name.getText(file) === 'en' || node.name.getText(file) === 'fr')) {
      const object = ts.isAsExpression(node.initializer) ? node.initializer.expression : node.initializer;
      dictionaries[node.name.getText(file)] = Object.fromEntries(object.properties.map((property) => [
        property.name.getText(file),
        property.initializer.text,
      ]));
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  for (const [key, text] of Object.entries(dictionaries.en)) {
    const placeholders = (value) => [...value.matchAll(/\{\w+\}/g)].map((match) => match[0]).sort();
    assert.deepEqual(placeholders(dictionaries.fr[key]), placeholders(text), key);
  }
});
