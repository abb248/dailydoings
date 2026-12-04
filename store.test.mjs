import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_SETTINGS,
  PROGRAM_30D_ID,
  STORAGE_KEY,
  addCategory,
  addDays,
  addItem,
  addNoteBlock,
  adjustItemCount,
  buildReminderIcs,
  buildWorkoutScheduleIcs,
  createCategoryWithOptions,
  deleteCategory,
  deleteNoteBlock,
  diffDays,
  ensureThirtyDayWorkoutProgram,
  exportStateJson,
  getDayStats,
  getDueWorkoutReminders,
  getItemLog,
  getMonthGrid,
  getNextSaturdayKey,
  getScheduledSessionsForDate,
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

test('getNextSaturdayKey finds Saturday on or after todayKey', () => {
  assert.equal(getNextSaturdayKey('2026-12-04'), '2026-12-05'); // Fri -> Sat
  assert.equal(getNextSaturdayKey('2026-12-05'), '2026-12-05'); // Sat -> same Sat
  assert.equal(getNextSaturdayKey('2026-12-07'), '2026-12-12'); // Mon -> next Sat
});

test('ensureThirtyDayWorkoutProgram schedules exact 30-day blocks, preserves user data, and round-trips JSON', () => {
  const storage = createMemoryStorage();
  let state = loadState(storage, '2026-12-04');
  // Add a custom user category to ensure it is preserved
  const custom = createCategoryWithOptions(state, {
    name: 'Okuma',
    tag: 'odak',
    firstItem: { name: 'Kitap', minutes: 20 },
  });
  state = custom.state;

  state = ensureThirtyDayWorkoutProgram(state, '2026-12-04');
  assert.equal(state.installedPrograms.includes(PROGRAM_30D_ID), true);
  assert.equal(state.startDate, '2026-12-05');

  // Untouched seed_workout is removed; seed_care and custom category remain
  assert.equal(state.categories.some((b) => b.id === 'seed_workout'), false);
  assert.equal(state.categories.some((b) => b.id === 'seed_care'), true);
  assert.equal(state.categories.some((b) => b.id === custom.categoryId), true);

  // Idempotent on second call
  const again = ensureThirtyDayWorkoutProgram(state, '2026-12-04');
  assert.equal(again, state);

  const visibleOn = (dateKey) =>
    state.categories.filter((b) => isBlockVisibleOnDate(b, dateKey));
  const visibleCatNames = (dateKey) =>
    visibleOn(dateKey)
      .filter((b) => b.kind === 'category' && b.id.startsWith('p30_'))
      .map((b) => b.name);

  // Friday 2026-12-04 (day before start): intro note only, 0 workout categories
  assert.equal(visibleOn('2026-12-04').some((b) => b.id === 'p30_intro_note'), true);
  assert.deepEqual(visibleCatNames('2026-12-04'), []);
  assert.equal(getDayStats(state, '2026-12-04').total, 2); // seed_care (1) + custom (1)

  // Day 1 (Sat 2026-12-05): Blok A Tamamı (3) + Blok C2 Üst Vücut (4) = 7 workout items (+2 existing = 9)
  assert.deepEqual(visibleCatNames('2026-12-05'), [
    'Blok A — Tamamı',
    'Blok C2 — Üst Vücut',
  ]);
  assert.equal(getDayStats(state, '2026-12-05').total, 9);

  // Day 2 (Sun 2026-12-06): Blok B (5) + Blok A Tamamı (3) = 8 workout items (+2 = 10) + rest note
  assert.deepEqual(visibleCatNames('2026-12-06'), [
    'Blok B — Full Body Devre',
    'Blok A — Tamamı',
  ]);
  assert.equal(visibleOn('2026-12-06').some((b) => b.id === 'p30_sun_rest'), true);
  assert.equal(getDayStats(state, '2026-12-06').total, 10);

  // Day 3 (Mon 2026-12-07): Blok A İlk 50 (3) + Blok C1 Alt Vücut (4) + Blok A Kalan 50 (3) = 10 workout items (+2 = 12)
  assert.deepEqual(visibleCatNames('2026-12-07'), [
    "Blok A — İlk 50'lik",
    'Blok C1 — Alt Vücut',
    'Blok A — Kalan 50',
  ]);
  assert.equal(getDayStats(state, '2026-12-07').total, 12);

  // Day 4 (Tue 2026-12-08): Blok A İlk 50 (3) + Blok C2 Üst Vücut (4) + Blok A Kalan 50 (3) = 10 workout items (+2 = 12)
  assert.deepEqual(visibleCatNames('2026-12-08'), [
    "Blok A — İlk 50'lik",
    'Blok C2 — Üst Vücut',
    'Blok A — Kalan 50',
  ]);
  assert.equal(getDayStats(state, '2026-12-08').total, 12);

  // Day 5 (Wed 2026-12-09): Blok A Tamamı (3) + Blok B (5) = 8 workout items (+2 = 10)
  assert.deepEqual(visibleCatNames('2026-12-09'), [
    'Blok A — Tamamı',
    'Blok B — Full Body Devre',
  ]);
  assert.equal(getDayStats(state, '2026-12-09').total, 10);

  // Day 6 (Thu 2026-12-10): Blok A İlk 50 (3) + Blok A Kalan 50 (3) = 6 workout items (+2 = 8)
  assert.deepEqual(visibleCatNames('2026-12-10'), [
    "Blok A — İlk 50'lik",
    'Blok A — Kalan 50',
  ]);
  assert.equal(getDayStats(state, '2026-12-10').total, 8);

  // Day 7 (Fri 2026-12-11): Blok A İlk 50 (3) + Blok C1 Alt Vücut (4) + Blok A Kalan 50 (3) = 10 workout items (+2 = 12)
  assert.deepEqual(visibleCatNames('2026-12-11'), [
    "Blok A — İlk 50'lik",
    'Blok C1 — Alt Vücut',
    'Blok A — Kalan 50',
  ]);
  assert.equal(getDayStats(state, '2026-12-11').total, 12);

  // Day 30 (Sun 2027-01-03): last active day of 30-day program
  assert.equal(diffDays('2026-12-05', '2027-01-03'), 29);
  assert.deepEqual(visibleCatNames('2027-01-03'), [
    'Blok B — Full Body Devre',
    'Blok A — Tamamı',
  ]);
  assert.equal(visibleOn('2027-01-03').some((b) => b.id === 'p30_sun_rest'), true);

  // Day 31 (Mon 2027-01-04): program ended -> 0 workout blocks
  assert.deepEqual(visibleCatNames('2027-01-04'), []);
  assert.equal(getDayStats(state, '2027-01-04').total, 2);

  // Round-trip saveState/loadState and exportStateJson/importStateJson preserve schedule, subtitle, spec, installedPrograms
  saveState(storage, state);
  const reloaded = loadState(storage, '2026-12-05');
  assert.deepEqual(reloaded.installedPrograms, [PROGRAM_30D_ID]);
  const c2 = reloaded.categories.find((b) => b.id === 'p30_c2');
  assert.ok(c2.subtitle.includes('17:30–19:00'));
  assert.deepEqual(c2.schedule, {
    startDate: '2026-12-05',
    endDate: '2027-01-03',
    weekdays: [2, 6],
    startTime: '17:30',
    durationMinutes: 25,
  });
  assert.equal(c2.items[0].spec, '60/45/30 sn');

  const imported = importStateJson(exportStateJson(reloaded), '2026-12-05');
  assert.deepEqual(imported.installedPrograms, [PROGRAM_30D_ID]);
  assert.equal(
    imported.categories.find((b) => b.id === 'p30_sun_b').items[4].spec,
    '3 × 30 sn'
  );
});

test('ensureThirtyDayWorkoutProgram backfills startTime on legacy workout-30d-v1 blocks without duplicating', () => {
  const storage = createMemoryStorage();
  let state = ensureThirtyDayWorkoutProgram(
    loadState(storage, '2026-12-04'),
    '2026-12-04'
  );

  // Strip startTime & durationMinutes to simulate an already-installed state from 2aca5ca
  state = {
    ...state,
    categories: state.categories.map((b) => {
      if (b.kind !== 'category' || !b.schedule) return b;
      const { startDate, endDate, weekdays } = b.schedule;
      return { ...b, schedule: { startDate, endDate, weekdays } };
    }),
  };

  const countBefore = state.categories.length;
  const backfilled = ensureThirtyDayWorkoutProgram(state, '2026-12-04');
  assert.notEqual(backfilled, state);
  assert.equal(backfilled.categories.length, countBefore);
  assert.equal(
    backfilled.categories.find((b) => b.id === 'p30_c2').schedule.startTime,
    '17:30'
  );
  assert.equal(
    backfilled.categories.find((b) => b.id === 'p30_sun_b').schedule.durationMinutes,
    15
  );

  // Already backfilled -> returns exact same reference
  assert.equal(ensureThirtyDayWorkoutProgram(backfilled, '2026-12-04'), backfilled);
});

test('getScheduledSessionsForDate merges blocks sharing a start time across weekdays', () => {
  const storage = createMemoryStorage();
  const state = ensureThirtyDayWorkoutProgram(
    loadState(storage, '2026-12-04'),
    '2026-12-04'
  );

  const sat = getScheduledSessionsForDate(state, '2026-12-05');
  assert.deepEqual(
    sat.map((s) => [s.startTime, s.durationMinutes]),
    [
      ['10:00', 10],
      ['17:30', 25],
    ]
  );

  const sun = getScheduledSessionsForDate(state, '2026-12-06');
  assert.deepEqual(
    sun.map((s) => [s.startTime, s.durationMinutes, s.title]),
    [['11:00', 25, 'Blok B — Full Body Devre + Blok A — Tamamı']]
  );

  const mon = getScheduledSessionsForDate(state, '2026-12-07');
  assert.deepEqual(
    mon.map((s) => [s.startTime, s.durationMinutes]),
    [
      ['10:00', 5],
      ['17:30', 30],
    ]
  );

  const wed = getScheduledSessionsForDate(state, '2026-12-09');
  assert.deepEqual(
    wed.map((s) => [s.startTime, s.durationMinutes]),
    [
      ['10:00', 10],
      ['13:30', 15],
    ]
  );

  const thu = getScheduledSessionsForDate(state, '2026-12-10');
  assert.deepEqual(
    thu.map((s) => [s.startTime, s.durationMinutes]),
    [
      ['10:00', 5],
      ['17:30', 5],
    ]
  );
});

test('getDueWorkoutReminders enforces 60m start window, completion, and dedupe keys', () => {
  const storage = createMemoryStorage();
  let state = ensureThirtyDayWorkoutProgram(
    loadState(storage, '2026-12-04'),
    '2026-12-04'
  );
  state = updateSettings(state, { reminderEnabled: true, reminderMode: 'workout' });

  // Before 10:00 -> empty
  assert.equal(
    getDueWorkoutReminders(state, new Date(2026, 11, 5, 9, 59, 0)).length,
    0
  );

  // At 10:00 -> 10:00 session due
  const dueAt10 = getDueWorkoutReminders(state, new Date(2026, 11, 5, 10, 0, 0));
  assert.equal(dueAt10.length, 1);
  assert.equal(dueAt10[0].key, '2026-12-05@10:00');

  // Within 60m window (10:30) -> still due
  assert.equal(
    getDueWorkoutReminders(state, new Date(2026, 11, 5, 10, 30, 0)).length,
    1
  );

  // Past 60m window (11:00) -> empty
  assert.equal(
    getDueWorkoutReminders(state, new Date(2026, 11, 5, 11, 0, 0)).length,
    0
  );

  // Already sent -> empty
  const alreadySent = updateSettings(state, {
    sentReminderKeys: ['2026-12-05@10:00'],
  });
  assert.equal(
    getDueWorkoutReminders(alreadySent, new Date(2026, 11, 5, 10, 15, 0)).length,
    0
  );

  // All items in 10:00 session completed -> empty
  const morningCat = state.categories.find((b) => b.id === 'p30_a_full_morning');
  let completedState = state;
  for (const item of morningCat.items) {
    completedState = toggleItemDone(completedState, '2026-12-05', item.id);
  }
  assert.equal(
    getDueWorkoutReminders(completedState, new Date(2026, 11, 5, 10, 5, 0)).length,
    0
  );
});

test('buildWorkoutScheduleIcs emits 55 30-day session events with alarms and falls back when empty', () => {
  const storage = createMemoryStorage();
  const baseState = loadState(storage, '2026-12-04');
  const fallback = buildWorkoutScheduleIcs(baseState, {
    fallbackTime: '09:15',
    fallbackStartDateKey: '2026-12-04',
  });
  assert.equal(fallback.eventCount, 1);
  assert.match(fallback.ics, /DTSTART:20261204T091500/);

  const programState = ensureThirtyDayWorkoutProgram(baseState, '2026-12-04');
  const result = buildWorkoutScheduleIcs(programState);
  assert.equal(result.eventCount, 55);
  assert.match(result.ics, /DTSTART:20261205T100000/);
  assert.match(result.ics, /DTSTART:20261205T173000/);
  assert.match(result.ics, /DTSTART:20261206T110000/);
  assert.match(result.ics, /DTSTART:20261209T133000/);
  assert.match(result.ics, /TRIGGER:PT0M/);
});
