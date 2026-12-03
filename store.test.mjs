import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_SETTINGS,
  STORAGE_KEY,
  addCategory,
  addDays,
  addItem,
  addNoteBlock,
  adjustItemCount,
  buildReminderIcs,
  createCategoryWithOptions,
  deleteCategory,
  deleteNoteBlock,
  diffDays,
  exportStateJson,
  getDayStats,
  getItemLog,
  getMonthGrid,
  getTagMeta,
  getWeekDates,
  hasActivityOnDate,
  importStateJson,
  isBlockVisibleOnDate,
  loadState,
  reorderBlocks,
  resetSettings,
  saveState,
  setCategoryTag,
  setStartDate,
  shouldTriggerReminder,
  toDateKey,
  toggleItemDone,
  updateCategoryName,
  updateItem,
  updateNoteBlock,
  updateSettings,
} from './store.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
  };
}

test('local date helpers avoid UTC drift and calculate Monday-first weeks', () => {
  const d = new Date(2026, 11, 3, 0, 15, 0); // 2026-12-03 00:15 local
  const key = toDateKey(d);
  assert.equal(key, '2026-12-03');
  assert.equal(addDays(key, -1), '2026-12-02');
  assert.equal(addDays(key, 7), '2026-12-10');
  assert.equal(diffDays('2026-12-03', '2026-12-05'), 2);

  const week = getWeekDates('2026-12-03'); // Thursday
  assert.equal(week.length, 7);
  assert.equal(week[0], '2026-11-30'); // Monday
  assert.equal(week[6], '2026-12-06'); // Sunday

  const grid = getMonthGrid(2026, 11); // December 2026
  assert.equal(grid.length % 7, 0);
  assert.equal(grid[0].dateKey, '2026-11-30');
  assert.equal(grid[1].dateKey, '2026-12-01');
  assert.equal(grid[1].inMonth, true);
});

test('addCategory starts empty with null tag, and Spor auto-creates 3x5 exercise', () => {
  const storage = createMemoryStorage();
  let state = loadState(storage, '2026-12-03');

  const added = addCategory(state);
  state = added.state;
  const newCat = state.categories.find((c) => c.id === added.categoryId);
  assert.equal(newCat.name, '');
  assert.equal(newCat.tag, null);
  assert.equal(newCat.items.length, 0);

  state = updateCategoryName(state, added.categoryId, 'Üst Vücut');
  state = setCategoryTag(state, added.categoryId, 'spor');

  const updatedCat = state.categories.find((c) => c.id === added.categoryId);
  assert.equal(updatedCat.name, 'Üst Vücut');
  assert.equal(updatedCat.tag, 'spor');
  assert.equal(updatedCat.items.length, 1);
  assert.equal(updatedCat.items[0].sets, 3);
  assert.equal(updatedCat.items[0].reps, 5);
});

test('item edits, long notes, and set/rep persist across reload', () => {
  const storage = createMemoryStorage();
  let state = loadState(storage, '2026-12-03');
  const addedCat = addCategory(state);
  state = setCategoryTag(addedCat.state, addedCat.categoryId, 'spor');
  const itemId = state.categories.find((c) => c.id === addedCat.categoryId).items[0].id;

  const longNote = 'Dirsekleri gövdeye yakın tut.\nHer tekrarda 2 sn kontrollü in.\nSon sette tükenişe gitme.';
  state = updateItem(state, addedCat.categoryId, itemId, {
    name: 'Barfiks',
    note: longNote,
    sets: 4,
    reps: 8,
  });
  saveState(storage, state);

  const reloaded = loadState(storage, '2026-12-04');
  const cat = reloaded.categories.find((c) => c.id === addedCat.categoryId);
  assert.equal(cat.items[0].name, 'Barfiks');
  assert.equal(cat.items[0].note, longNote);
  assert.equal(cat.items[0].sets, 4);
  assert.equal(cat.items[0].reps, 8);
  assert.equal(reloaded.startDate, '2026-12-03');
});

test('daily logs are isolated per date while routines stay shared', () => {
  const storage = createMemoryStorage();
  let state = loadState(storage, '2026-12-03');
  const itemId = state.categories[1].items[0].id; // Diş fırçalama

  state = adjustItemCount(state, '2026-12-03', itemId, 1);
  state = adjustItemCount(state, '2026-12-03', itemId, 1);
  assert.deepEqual(getItemLog(state, '2026-12-03', itemId), { done: true, count: 2 });
  assert.deepEqual(getItemLog(state, '2026-12-04', itemId), { done: false, count: 0 });
  assert.equal(hasActivityOnDate(state, '2026-12-03'), true);
  assert.equal(hasActivityOnDate(state, '2026-12-04'), false);

  state = toggleItemDone(state, '2026-12-04', state.categories[0].items[0].id);
  const statsDay4 = getDayStats(state, '2026-12-04');
  assert.equal(statsDay4.completed, 1);
  assert.equal(statsDay4.total, 2);
});

test('deleteCategory cleans category and logs; export/import validates schema', () => {
  const storage = createMemoryStorage();
  let state = loadState(storage, '2026-12-03');
  const extra = addItem(state, state.categories[0].id);
  state = extra.state;
  state = toggleItemDone(state, '2026-12-03', extra.itemId);

  const json = exportStateJson(state);
  const imported = importStateJson(json, '2026-12-03');
  assert.equal(imported.categories[0].items.length, 2);

  assert.throws(() => importStateJson('{"bad": true}'), /uyumlu değil/);
  assert.throws(() => importStateJson('not-json'), /Geçersiz JSON/);

  const catId = state.categories[0].id;
  state = deleteCategory(state, catId);
  assert.equal(state.categories.some((c) => c.id === catId), false);
  assert.ok(storage.getItem(STORAGE_KEY));
});

test('tag modes differentiate controls and Odak persists minutes', () => {
  assert.equal(getTagMeta('spor').mode, 'exercise');
  assert.equal(getTagMeta('beslenme').mode, 'counter');
  assert.equal(getTagMeta('odak').mode, 'duration');
  assert.equal(getTagMeta('bakim').mode, 'check');
  assert.equal(getTagMeta('saglik').mode, 'check');
  assert.equal(getTagMeta('genel').mode, 'check');

  const storage = createMemoryStorage();
  let state = loadState(storage, '2026-12-03');
  const added = addCategory(state);
  state = setCategoryTag(added.state, added.categoryId, 'odak');
  const focusItem = state.categories.find((c) => c.id === added.categoryId).items[0];
  assert.equal(focusItem.minutes, 30);

  state = updateItem(state, added.categoryId, focusItem.id, { minutes: 45 });
  saveState(storage, state);
  const reloaded = loadState(storage, '2026-12-03');
  const reloadedItem = reloaded.categories.find((c) => c.id === added.categoryId).items[0];
  assert.equal(reloadedItem.minutes, 45);
});

test('createCategoryWithOptions creates configured category with or without first item', () => {
  const storage = createMemoryStorage();
  let state = loadState(storage, '2026-12-03');

  const withExercise = createCategoryWithOptions(state, {
    name: '  Bacak Günü ',
    tag: 'spor',
    firstItem: {
      name: 'Squat',
      note: 'Derin çömelme',
      sets: 4,
      reps: 10,
    },
  });
  state = withExercise.state;
  const sportCat = state.categories.find((c) => c.id === withExercise.categoryId);
  assert.equal(sportCat.name, 'Bacak Günü');
  assert.equal(sportCat.tag, 'spor');
  assert.equal(sportCat.items.length, 1);
  assert.equal(sportCat.items[0].name, 'Squat');
  assert.equal(sportCat.items[0].note, 'Derin çömelme');
  assert.equal(sportCat.items[0].sets, 4);
  assert.equal(sportCat.items[0].reps, 10);

  const emptyItemsCat = createCategoryWithOptions(state, {
    name: 'Akşam Rutini',
    tag: 'bakim',
    firstItem: { name: '   ', note: '' },
  });
  const careCat = emptyItemsCat.state.categories.find(
    (c) => c.id === emptyItemsCat.categoryId
  );
  assert.equal(careCat.name, 'Akşam Rutini');
  assert.equal(careCat.tag, 'bakim');
  assert.equal(careCat.items.length, 0);
});

test('settings update, defaults apply to new items, and resetSettings restores defaults', () => {
  const storage = createMemoryStorage();
  let state = loadState(storage, '2026-12-03');
  assert.equal(state.settings.theme, 'opal');

  state = updateSettings(state, {
    theme: 'paper',
    accent: 'amber',
    weekStart: 'sunday',
    defaultSportSets: 4,
    defaultSportReps: 10,
    defaultFocusMinutes: 45,
    showScore: false,
  });
  saveState(storage, state);

  const reloaded = loadState(storage, '2026-12-03');
  assert.equal(reloaded.settings.theme, 'paper');
  assert.equal(reloaded.settings.weekStart, 'sunday');
  assert.equal(reloaded.settings.showScore, false);

  const sundayWeek = getWeekDates('2026-12-03', 'sunday'); // Thu Dec 3 -> Sun Nov 29..Sat Dec 5
  assert.equal(sundayWeek[0], '2026-11-29');
  assert.equal(sundayWeek[6], '2026-12-05');

  const addedCat = addCategory(reloaded);
  const sportState = setCategoryTag(addedCat.state, addedCat.categoryId, 'spor');
  const sportItem = sportState.categories.find((c) => c.id === addedCat.categoryId).items[0];
  assert.equal(sportItem.sets, 4);
  assert.equal(sportItem.reps, 10);

  const reset = resetSettings(sportState);
  assert.deepEqual(reset.settings, DEFAULT_SETTINGS);

  const shifted = setStartDate(reset, '2026-12-01');
  assert.equal(shifted.startDate, '2026-12-01');
});

test('standalone note blocks support global/daily visibility, exclude from score, and reorder safely', () => {
  const storage = createMemoryStorage();
  let state = loadState(storage, '2026-12-03');
  const initialStats = getDayStats(state, '2026-12-03');

  const globalAdd = addNoteBlock(state, {
    title: 'Haftalık Hedef',
    content: 'Günde 2.5L su iç.',
    scope: 'global',
  });
  state = globalAdd.state;

  const dailyAdd = addNoteBlock(state, {
    title: 'Bugün',
    content: 'Kargo gelecek.',
    scope: 'daily',
    dateKey: '2026-12-03',
  });
  state = dailyAdd.state;

  const otherDayAdd = addNoteBlock(state, {
    title: 'Yarın',
    content: 'Randevu 14:00',
    scope: 'daily',
    dateKey: '2026-12-04',
  });
  state = otherDayAdd.state;

  // Standalone notes never inflate daily task totals
  assert.deepEqual(getDayStats(state, '2026-12-03'), initialStats);

  // Visibility filtering
  const visibleDec3 = state.categories
    .filter((b) => isBlockVisibleOnDate(b, '2026-12-03'))
    .map((b) => b.id);
  assert.equal(visibleDec3.includes(globalAdd.noteId), true);
  assert.equal(visibleDec3.includes(dailyAdd.noteId), true);
  assert.equal(visibleDec3.includes(otherDayAdd.noteId), false);

  // Reordering Dec 3 visible blocks puts global note between the 2 seed categories
  // while preserving hidden Dec 4 daily note intact!
  const reorderedIds = [
    'seed_workout',
    globalAdd.noteId,
    'seed_care',
    dailyAdd.noteId,
  ];
  state = reorderBlocks(state, reorderedIds);
  assert.equal(state.categories[1].id, globalAdd.noteId);
  assert.equal(
    state.categories.some((b) => b.id === otherDayAdd.noteId),
    true
  );

  // Update & delete note block
  state = updateNoteBlock(state, globalAdd.noteId, { content: 'Günde 3L su iç.' });
  assert.equal(
    state.categories.find((b) => b.id === globalAdd.noteId).content,
    'Günde 3L su iç.'
  );
  state = deleteNoteBlock(state, dailyAdd.noteId);
  assert.equal(
    state.categories.some((b) => b.id === dailyAdd.noteId),
    false
  );
});

test('reminder trigger checks time, completion and daily dedupe, and builds valid ICS', () => {
  const storage = createMemoryStorage();
  let state = loadState(storage, '2026-12-03');
  state = updateSettings(state, { reminderEnabled: true, reminderTime: '21:00' });

  // Before reminder time -> false
  assert.equal(
    shouldTriggerReminder(state, new Date(2026, 11, 3, 20, 59, 0)),
    false
  );
  // At/after reminder time with incomplete items -> true
  assert.equal(
    shouldTriggerReminder(state, new Date(2026, 11, 3, 21, 0, 0)),
    true
  );

  // Already sent today -> false
  const sentToday = updateSettings(state, { lastReminderDate: '2026-12-03' });
  assert.equal(
    shouldTriggerReminder(sentToday, new Date(2026, 11, 3, 21, 15, 0)),
    false
  );

  // All items completed -> false
  let doneAll = toggleItemDone(state, '2026-12-03', state.categories[0].items[0].id);
  doneAll = toggleItemDone(doneAll, '2026-12-03', state.categories[1].items[0].id);
  assert.equal(
    shouldTriggerReminder(doneAll, new Date(2026, 11, 3, 21, 30, 0)),
    false
  );

  const ics = buildReminderIcs({
    time: '08:30',
    url: 'https://abb248.github.io/dailydoings/',
    startDateKey: '2026-12-03',
  });
  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /BEGIN:VEVENT/);
  assert.match(ics, /DTSTART:20261203T083000/);
  assert.match(ics, /RRULE:FREQ=DAILY/);
  assert.match(ics, /BEGIN:VALARM/);
  assert.match(ics, /END:VCALENDAR/);
});
