export const STORAGE_KEY = 'dailydoings:v1';
export const PROGRAM_30D_ID = 'workout-30d-v1';

export const TAGS = [
  {
    id: 'spor',
    label: 'Spor',
    dot: '#d99b52',
    mode: 'exercise',
    defaultItemPlaceholder: 'Egzersiz adı',
  },
  {
    id: 'bakim',
    label: 'Bakım',
    dot: '#7ea8be',
    mode: 'check',
    defaultItemPlaceholder: 'Rutin adı',
  },
  {
    id: 'saglik',
    label: 'Sağlık',
    dot: '#4cc38a',
    mode: 'check',
    defaultItemPlaceholder: 'Alışkanlık adı',
  },
  {
    id: 'beslenme',
    label: 'Beslenme',
    dot: '#c29b70',
    mode: 'counter',
    defaultItemPlaceholder: 'Öğün / su adı',
  },
  {
    id: 'odak',
    label: 'Odak',
    dot: '#a1a1a6',
    mode: 'duration',
    defaultItemPlaceholder: 'Görev adı',
  },
  {
    id: 'genel',
    label: 'Genel',
    dot: '#85858b',
    mode: 'check',
    defaultItemPlaceholder: 'Madde adı',
  },
];

export const THEMES = [
  {
    id: 'opal',
    label: 'Opal Obsidian',
    bg: '#070909',
    surface: '#0f1313',
    accent: '#5eead4',
    themeColor: '#070909',
  },
  {
    id: 'graphite',
    label: 'Graphite',
    bg: '#141415',
    surface: '#19191b',
    accent: '#d99b52',
    themeColor: '#141415',
  },
  {
    id: 'midnight',
    label: 'Midnight Ink',
    bg: '#070910',
    surface: '#101522',
    accent: '#60a5fa',
    themeColor: '#070910',
  },
  {
    id: 'espresso',
    label: 'Warm Espresso',
    bg: '#110f0d',
    surface: '#1b1714',
    accent: '#e09f5a',
    themeColor: '#110f0d',
  },
  {
    id: 'amoled',
    label: 'AMOLED Pure',
    bg: '#000000',
    surface: '#0c0c0d',
    accent: '#34d399',
    themeColor: '#000000',
  },
  {
    id: 'paper',
    label: 'Light Paper',
    bg: '#f5f4f0',
    surface: '#ffffff',
    accent: '#0f8f68',
    themeColor: '#f5f4f0',
  },
];

export const ACCENTS = [
  { id: 'theme', label: 'Tema', color: null },
  { id: 'mint', label: 'Mint', color: '#5eead4' },
  { id: 'amber', label: 'Kehribar', color: '#e5a955' },
  { id: 'blue', label: 'Mavi', color: '#60a5fa' },
  { id: 'coral', label: 'Mercan', color: '#f07178' },
  { id: 'silver', label: 'Gümüş', color: '#d4d8d7' },
];

export const DEFAULT_SETTINGS = {
  theme: 'opal',
  accent: 'theme',
  ambientGlow: true,
  radius: 'normal',
  density: 'normal',
  fontSize: 'normal',
  showScore: true,
  showCategoryPills: true,
  showWeekStrip: true,
  showCardMeters: true,
  notePreviewLines: '2',
  initialExpand: 'first',
  weekStart: 'monday',
  defaultSportSets: 3,
  defaultSportReps: 5,
  defaultFocusMinutes: 30,
  dragEnabled: true,
  confirmDelete: true,
  reducedMotion: false,
  reminderEnabled: false,
  reminderMode: 'workout',
  reminderTime: '21:00',
  lastReminderDate: null,
  sentReminderKeys: [],
};

export const DAYS_SHORT_TR = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
export const DAYS_SHORT_SUN_TR = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

export const MONTHS_TR = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

const TAG_MAP = new Map(TAGS.map((t) => [t.id, t]));
const THEME_IDS = new Set(THEMES.map((t) => t.id));
const ACCENT_IDS = new Set(ACCENTS.map((a) => a.id));

export function getTagMeta(tagId) {
  return TAG_MAP.get(tagId) ?? null;
}

function makeId(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function clampCount(value) {
  const num = Number.parseInt(value, 10);
  if (!Number.isFinite(num) || num < 0) return 0;
  if (num > 999) return 999;
  return num;
}

/**
 * Formats a local Date into YYYY-MM-DD without UTC timezone drift.
 */
export function toDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = pad2(date.getMonth() + 1);
  const d = pad2(date.getDate());
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key) {
  const [y, m, d] = String(key).split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key, delta) {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + delta);
  return toDateKey(date);
}

export function diffDays(startKey, targetKey) {
  const start = parseDateKey(startKey);
  const target = parseDateKey(targetKey);
  const utcStart = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const utcTarget = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate());
  return Math.round((utcTarget - utcStart) / 86400000);
}

export function getWeekDates(selectedKey, weekStart = 'monday') {
  const d = parseDateKey(selectedKey);
  const startOffset = weekStart === 'sunday' ? d.getDay() : (d.getDay() + 6) % 7;
  const firstKey = addDays(selectedKey, -startOffset);
  return Array.from({ length: 7 }, (_, i) => addDays(firstKey, i));
}

export function getMonthGrid(year, monthIndex, weekStart = 'monday') {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startOffset =
    weekStart === 'sunday'
      ? firstOfMonth.getDay()
      : (firstOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
  const startDate = new Date(year, monthIndex, 1 - startOffset);

  const cells = [];
  for (let i = 0; i < totalCells; i += 1) {
    const cellDate = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate() + i
    );
    cells.push({
      dateKey: toDateKey(cellDate),
      day: cellDate.getDate(),
      inMonth: cellDate.getMonth() === monthIndex && cellDate.getFullYear() === year,
    });
  }
  return cells;
}

export function formatTurkishDate(key) {
  const d = parseDateKey(key);
  return `${d.getDate()} ${MONTHS_TR[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatShortTurkishDate(key) {
  const d = parseDateKey(key);
  return `${d.getDate()} ${MONTHS_TR[d.getMonth()]}`;
}

export function normalizeSettings(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    theme: THEME_IDS.has(src.theme) ? src.theme : DEFAULT_SETTINGS.theme,
    accent: ACCENT_IDS.has(src.accent) ? src.accent : DEFAULT_SETTINGS.accent,
    ambientGlow:
      typeof src.ambientGlow === 'boolean'
        ? src.ambientGlow
        : DEFAULT_SETTINGS.ambientGlow,
    radius: ['sharp', 'normal', 'soft'].includes(src.radius)
      ? src.radius
      : DEFAULT_SETTINGS.radius,
    density: ['compact', 'normal', 'spacious'].includes(src.density)
      ? src.density
      : DEFAULT_SETTINGS.density,
    fontSize: ['sm', 'normal', 'lg'].includes(src.fontSize)
      ? src.fontSize
      : DEFAULT_SETTINGS.fontSize,
    showScore:
      typeof src.showScore === 'boolean'
        ? src.showScore
        : DEFAULT_SETTINGS.showScore,
    showCategoryPills:
      typeof src.showCategoryPills === 'boolean'
        ? src.showCategoryPills
        : DEFAULT_SETTINGS.showCategoryPills,
    showWeekStrip:
      typeof src.showWeekStrip === 'boolean'
        ? src.showWeekStrip
        : DEFAULT_SETTINGS.showWeekStrip,
    showCardMeters:
      typeof src.showCardMeters === 'boolean'
        ? src.showCardMeters
        : DEFAULT_SETTINGS.showCardMeters,
    notePreviewLines: ['0', '1', '2', 'full'].includes(String(src.notePreviewLines))
      ? String(src.notePreviewLines)
      : DEFAULT_SETTINGS.notePreviewLines,
    initialExpand: ['first', 'all', 'none'].includes(src.initialExpand)
      ? src.initialExpand
      : DEFAULT_SETTINGS.initialExpand,
    weekStart: ['monday', 'sunday'].includes(src.weekStart)
      ? src.weekStart
      : DEFAULT_SETTINGS.weekStart,
    defaultSportSets:
      src.defaultSportSets !== undefined
        ? clampCount(src.defaultSportSets)
        : DEFAULT_SETTINGS.defaultSportSets,
    defaultSportReps:
      src.defaultSportReps !== undefined
        ? clampCount(src.defaultSportReps)
        : DEFAULT_SETTINGS.defaultSportReps,
    defaultFocusMinutes:
      src.defaultFocusMinutes !== undefined
        ? clampCount(src.defaultFocusMinutes)
        : DEFAULT_SETTINGS.defaultFocusMinutes,
    dragEnabled:
      typeof src.dragEnabled === 'boolean'
        ? src.dragEnabled
        : DEFAULT_SETTINGS.dragEnabled,
    confirmDelete:
      typeof src.confirmDelete === 'boolean'
        ? src.confirmDelete
        : DEFAULT_SETTINGS.confirmDelete,
    reducedMotion:
      typeof src.reducedMotion === 'boolean'
        ? src.reducedMotion
        : DEFAULT_SETTINGS.reducedMotion,
    reminderEnabled:
      typeof src.reminderEnabled === 'boolean'
        ? src.reminderEnabled
        : DEFAULT_SETTINGS.reminderEnabled,
    reminderMode: ['workout', 'daily'].includes(src.reminderMode)
      ? src.reminderMode
      : DEFAULT_SETTINGS.reminderMode,
    reminderTime:
      typeof src.reminderTime === 'string' &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(src.reminderTime)
        ? src.reminderTime
        : DEFAULT_SETTINGS.reminderTime,
    lastReminderDate: isValidDateKey(src.lastReminderDate)
      ? src.lastReminderDate
      : null,
    sentReminderKeys: Array.isArray(src.sentReminderKeys)
      ? [
          ...new Set(
            src.sentReminderKeys.filter(
              (k) =>
                typeof k === 'string' &&
                /^\d{4}-\d{2}-\d{2}@([01]\d|2[0-3]):[0-5]\d$/.test(k)
            )
          ),
        ].slice(-30)
      : [],
  };
}

export function createInitialState(todayKey = toDateKey()) {
  return {
    version: 1,
    startDate: todayKey,
    installedPrograms: [],
    settings: { ...DEFAULT_SETTINGS },
    categories: [
      {
        id: 'seed_workout',
        kind: 'category',
        name: 'Antrenman',
        tag: 'spor',
        items: [
          {
            id: 'seed_pushup',
            name: 'Şınav',
            note: 'Göğüs yere yaklaşacak şekilde kontrollü in, nefes vererek kalk.',
            sets: 3,
            reps: 12,
            minutes: 0,
          },
        ],
      },
      {
        id: 'seed_care',
        kind: 'category',
        name: 'Günlük Bakım',
        tag: 'bakim',
        items: [
          {
            id: 'seed_teeth',
            name: 'Diş fırçalama',
            note: 'Sabah kahvaltı sonrası ve gece yatmadan önce.',
            sets: 0,
            reps: 0,
            minutes: 0,
          },
        ],
      },
    ],
    logs: {},
  };
}

function isValidDateKey(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isValidTimeHHMM(value) {
  return typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function normalizeSchedule(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {};
  if (isValidDateKey(raw.startDate)) {
    out.startDate = raw.startDate;
  }
  if (isValidDateKey(raw.endDate)) {
    out.endDate = raw.endDate;
  }
  if (Array.isArray(raw.weekdays)) {
    const unique = [...new Set(raw.weekdays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))];
    if (unique.length > 0) {
      out.weekdays = unique;
    }
  }
  if (isValidTimeHHMM(raw.startTime)) {
    out.startTime = raw.startTime;
  }
  if (raw.durationMinutes !== undefined) {
    const dur = Number.parseInt(raw.durationMinutes, 10);
    if (Number.isFinite(dur) && dur >= 1) {
      out.durationMinutes = Math.min(300, dur);
    }
  }
  return Object.keys(out).length > 0 ? out : null;
}

function normalizeState(raw, fallbackTodayKey) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.categories)) {
    return null;
  }

  const startDate = isValidDateKey(raw.startDate) ? raw.startDate : fallbackTodayKey;
  const installedPrograms = Array.isArray(raw.installedPrograms)
    ? raw.installedPrograms.filter((x) => typeof x === 'string')
    : [];
  const settings = normalizeSettings(raw.settings);
  const categories = raw.categories
    .filter((c) => c && typeof c === 'object' && typeof c.id === 'string')
    .map((c) => {
      const schedule = normalizeSchedule(c.schedule);
      if (c.kind === 'note') {
        const scope = c.scope === 'daily' ? 'daily' : 'global';
        const noteBlock = {
          id: c.id,
          kind: 'note',
          title: typeof c.title === 'string' ? c.title : '',
          content: typeof c.content === 'string' ? c.content : '',
          scope,
          dateKey:
            scope === 'daily' && isValidDateKey(c.dateKey)
              ? c.dateKey
              : scope === 'daily'
              ? fallbackTodayKey
              : null,
        };
        if (schedule) noteBlock.schedule = schedule;
        return noteBlock;
      }
      const subtitle = typeof c.subtitle === 'string' ? c.subtitle.trim() : '';
      const catBlock = {
        id: c.id,
        kind: 'category',
        name: typeof c.name === 'string' ? c.name : '',
        tag: typeof c.tag === 'string' && TAG_MAP.has(c.tag) ? c.tag : null,
        items: Array.isArray(c.items)
          ? c.items
              .filter((it) => it && typeof it === 'object' && typeof it.id === 'string')
              .map((it) => {
                const spec = typeof it.spec === 'string' ? it.spec.trim() : '';
                const normalizedItem = {
                  id: it.id,
                  name: typeof it.name === 'string' ? it.name : '',
                  note: typeof it.note === 'string' ? it.note : '',
                  sets: clampCount(it.sets ?? 0),
                  reps: clampCount(it.reps ?? 0),
                  minutes: clampCount(it.minutes ?? 0),
                };
                if (spec) normalizedItem.spec = spec;
                return normalizedItem;
              })
          : [],
      };
      if (subtitle) catBlock.subtitle = subtitle;
      if (schedule) catBlock.schedule = schedule;
      return catBlock;
    });

  const logs = {};
  if (raw.logs && typeof raw.logs === 'object' && !Array.isArray(raw.logs)) {
    for (const [dateKey, dayMap] of Object.entries(raw.logs)) {
      if (!isValidDateKey(dateKey) || !dayMap || typeof dayMap !== 'object' || Array.isArray(dayMap)) {
        continue;
      }
      const cleanDay = {};
      for (const [itemId, entry] of Object.entries(dayMap)) {
        if (!entry || typeof entry !== 'object') continue;
        const count = clampCount(entry.count ?? (entry.done ? 1 : 0));
        const done = Boolean(entry.done) || count > 0;
        if (done || count > 0) {
          cleanDay[itemId] = { done, count: done && count === 0 ? 1 : count };
        }
      }
      if (Object.keys(cleanDay).length > 0) {
        logs[dateKey] = cleanDay;
      }
    }
  }

  return {
    version: 1,
    startDate,
    installedPrograms,
    settings,
    categories,
    logs,
  };
}

export function loadState(storage, todayKey = toDateKey()) {
  try {
    const raw = storage?.getItem?.(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState(todayKey);
      saveState(storage, initial);
      return initial;
    }
    const parsed = JSON.parse(raw);
    const normalized = normalizeState(parsed, todayKey);
    if (normalized) return normalized;
  } catch {
    // Fall back to fresh initial state if storage is unreadable or corrupt.
  }
  const fallback = createInitialState(todayKey);
  saveState(storage, fallback);
  return fallback;
}

export function saveState(storage, state) {
  try {
    storage?.setItem?.(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors gracefully.
  }
}

export function updateSettings(state, patch) {
  return {
    ...state,
    settings: normalizeSettings({ ...(state.settings || DEFAULT_SETTINGS), ...patch }),
  };
}

export function resetSettings(state) {
  return {
    ...state,
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function setStartDate(state, dateKey) {
  if (!isValidDateKey(dateKey)) return state;
  return {
    ...state,
    startDate: dateKey,
  };
}

export function isBlockVisibleOnDate(block, dateKey) {
  if (!block) return false;
  if (block.kind === 'note' && block.scope === 'daily' && block.dateKey !== dateKey) {
    return false;
  }
  const schedule = block.schedule;
  if (schedule) {
    if (schedule.startDate && dateKey < schedule.startDate) return false;
    if (schedule.endDate && dateKey > schedule.endDate) return false;
    if (Array.isArray(schedule.weekdays) && schedule.weekdays.length > 0) {
      const dow = parseDateKey(dateKey).getDay();
      if (!schedule.weekdays.includes(dow)) return false;
    }
  }
  return true;
}

function buildDefaultItem(tagId, settings = DEFAULT_SETTINGS) {
  const cfg = normalizeSettings(settings);
  const isExercise = tagId === 'spor';
  const isDuration = tagId === 'odak';
  return {
    id: makeId('item'),
    name: '',
    note: '',
    sets: isExercise ? cfg.defaultSportSets : 0,
    reps: isExercise ? cfg.defaultSportReps : 0,
    minutes: isDuration ? cfg.defaultFocusMinutes : 0,
  };
}

export function addCategory(state) {
  const category = {
    id: makeId('cat'),
    kind: 'category',
    name: '',
    tag: null,
    items: [],
  };
  const nextState = {
    ...state,
    categories: [...state.categories, category],
  };
  return { state: nextState, categoryId: category.id };
}

export function createCategoryWithOptions(
  state,
  { name = '', tag = 'genel', firstItem = null } = {}
) {
  const validTag = TAG_MAP.has(tag) ? tag : 'genel';
  const cleanName = String(name ?? '').trim();

  const items = [];
  if (firstItem && typeof firstItem === 'object') {
    const itemName = String(firstItem.name ?? '').trim();
    const itemNote = String(firstItem.note ?? '').trim();
    if (itemName.length > 0 || itemNote.length > 0) {
      const base = buildDefaultItem(validTag, state.settings);
      items.push({
        ...base,
        name: itemName,
        note: itemNote,
        sets:
          firstItem.sets !== undefined ? clampCount(firstItem.sets) : base.sets,
        reps:
          firstItem.reps !== undefined ? clampCount(firstItem.reps) : base.reps,
        minutes:
          firstItem.minutes !== undefined
            ? clampCount(firstItem.minutes)
            : base.minutes,
      });
    }
  }

  const category = {
    id: makeId('cat'),
    kind: 'category',
    name: cleanName,
    tag: validTag,
    items,
  };
  const nextState = {
    ...state,
    categories: [...state.categories, category],
  };
  return { state: nextState, categoryId: category.id };
}

export function updateCategoryName(state, categoryId, name) {
  return {
    ...state,
    categories: state.categories.map((cat) =>
      cat.id === categoryId && cat.kind !== 'note'
        ? { ...cat, name: String(name ?? '') }
        : cat
    ),
  };
}

export function setCategoryTag(state, categoryId, tagId) {
  if (!TAG_MAP.has(tagId)) return state;
  return {
    ...state,
    categories: state.categories.map((cat) => {
      if (cat.id !== categoryId || cat.kind === 'note') return cat;
      const items =
        cat.items.length === 0
          ? [buildDefaultItem(tagId, state.settings)]
          : cat.items;
      return { ...cat, tag: tagId, items };
    }),
  };
}

export function deleteCategory(state, categoryId) {
  const target = state.categories.find(
    (c) => c.id === categoryId && c.kind !== 'note'
  );
  if (!target) return state;

  const removedIds = new Set(target.items.map((it) => it.id));
  const nextLogs = {};
  for (const [dateKey, dayMap] of Object.entries(state.logs)) {
    const cleanDay = {};
    for (const [itemId, entry] of Object.entries(dayMap)) {
      if (!removedIds.has(itemId)) {
        cleanDay[itemId] = entry;
      }
    }
    if (Object.keys(cleanDay).length > 0) {
      nextLogs[dateKey] = cleanDay;
    }
  }

  return {
    ...state,
    categories: state.categories.filter((c) => c.id !== categoryId),
    logs: nextLogs,
  };
}

export function addNoteBlock(
  state,
  { title = '', content = '', scope = 'global', dateKey = null } = {}
) {
  const validScope = scope === 'daily' ? 'daily' : 'global';
  const noteBlock = {
    id: makeId('note'),
    kind: 'note',
    title: String(title ?? '').trim(),
    content: String(content ?? '').trim(),
    scope: validScope,
    dateKey: validScope === 'daily' && isValidDateKey(dateKey) ? dateKey : null,
  };
  return {
    state: {
      ...state,
      categories: [...state.categories, noteBlock],
    },
    noteId: noteBlock.id,
  };
}

export function updateNoteBlock(state, noteId, patch) {
  return {
    ...state,
    categories: state.categories.map((block) => {
      if (block.id !== noteId || block.kind !== 'note') return block;
      const nextScope =
        patch.scope === 'daily' || patch.scope === 'global'
          ? patch.scope
          : block.scope;
      const nextDateKey =
        nextScope === 'daily'
          ? isValidDateKey(patch.dateKey)
            ? patch.dateKey
            : block.dateKey
          : null;
      return {
        ...block,
        title:
          patch.title !== undefined ? String(patch.title).trim() : block.title,
        content:
          patch.content !== undefined
            ? String(patch.content).trim()
            : block.content,
        scope: nextScope,
        dateKey: nextDateKey,
      };
    }),
  };
}

export function deleteNoteBlock(state, noteId) {
  return {
    ...state,
    categories: state.categories.filter(
      (b) => !(b.id === noteId && b.kind === 'note')
    ),
  };
}

export function reorderBlocks(state, orderedVisibleIds) {
  if (!Array.isArray(orderedVisibleIds) || orderedVisibleIds.length === 0) {
    return state;
  }
  const blockMap = new Map(state.categories.map((b) => [b.id, b]));
  const visibleSet = new Set(orderedVisibleIds.filter((id) => blockMap.has(id)));
  if (visibleSet.size === 0) return state;

  const orderedVisibleBlocks = orderedVisibleIds
    .map((id) => blockMap.get(id))
    .filter(Boolean);

  let cursor = 0;
  const nextBlocks = state.categories.map((block) => {
    if (!visibleSet.has(block.id)) return block;
    const replacement = orderedVisibleBlocks[cursor];
    cursor += 1;
    return replacement || block;
  });

  return {
    ...state,
    categories: nextBlocks,
  };
}

export function addItem(state, categoryId) {
  const category = state.categories.find(
    (c) => c.id === categoryId && c.kind !== 'note'
  );
  if (!category) return { state, itemId: null };

  const item = buildDefaultItem(category.tag, state.settings);
  const nextState = {
    ...state,
    categories: state.categories.map((cat) =>
      cat.id === categoryId ? { ...cat, items: [...cat.items, item] } : cat
    ),
  };
  return { state: nextState, itemId: item.id };
}

export function updateItem(state, categoryId, itemId, patch) {
  return {
    ...state,
    categories: state.categories.map((cat) => {
      if (cat.id !== categoryId || cat.kind === 'note') return cat;
      return {
        ...cat,
        items: cat.items.map((item) => {
          if (item.id !== itemId) return item;
          return {
            ...item,
            name: patch.name !== undefined ? String(patch.name) : item.name,
            note: patch.note !== undefined ? String(patch.note) : item.note,
            sets: patch.sets !== undefined ? clampCount(patch.sets) : item.sets,
            reps: patch.reps !== undefined ? clampCount(patch.reps) : item.reps,
            minutes:
              patch.minutes !== undefined
                ? clampCount(patch.minutes)
                : item.minutes ?? 0,
          };
        }),
      };
    }),
  };
}

export function deleteItem(state, categoryId, itemId) {
  const nextLogs = {};
  for (const [dateKey, dayMap] of Object.entries(state.logs)) {
    const cleanDay = {};
    for (const [id, entry] of Object.entries(dayMap)) {
      if (id !== itemId) cleanDay[id] = entry;
    }
    if (Object.keys(cleanDay).length > 0) {
      nextLogs[dateKey] = cleanDay;
    }
  }

  return {
    ...state,
    categories: state.categories.map((cat) =>
      cat.id === categoryId && cat.kind !== 'note'
        ? { ...cat, items: cat.items.filter((it) => it.id !== itemId) }
        : cat
    ),
    logs: nextLogs,
  };
}

export function getItemLog(state, dateKey, itemId) {
  const entry = state.logs?.[dateKey]?.[itemId];
  if (!entry) return { done: false, count: 0 };
  return { done: Boolean(entry.done), count: clampCount(entry.count) };
}

function setItemLog(state, dateKey, itemId, entry) {
  const dayMap = { ...(state.logs[dateKey] || {}) };
  if (!entry.done && entry.count <= 0) {
    delete dayMap[itemId];
  } else {
    dayMap[itemId] = {
      done: Boolean(entry.done),
      count: clampCount(entry.count),
    };
  }

  const nextLogs = { ...state.logs };
  if (Object.keys(dayMap).length === 0) {
    delete nextLogs[dateKey];
  } else {
    nextLogs[dateKey] = dayMap;
  }

  return {
    ...state,
    logs: nextLogs,
  };
}

export function toggleItemDone(state, dateKey, itemId) {
  const current = getItemLog(state, dateKey, itemId);
  if (current.done) {
    return setItemLog(state, dateKey, itemId, { done: false, count: 0 });
  }
  return setItemLog(state, dateKey, itemId, {
    done: true,
    count: current.count > 0 ? current.count : 1,
  });
}

export function adjustItemCount(state, dateKey, itemId, delta) {
  const current = getItemLog(state, dateKey, itemId);
  const nextCount = clampCount(current.count + delta);
  return setItemLog(state, dateKey, itemId, {
    done: nextCount > 0,
    count: nextCount,
  });
}

export function getDayStats(state, dateKey) {
  let total = 0;
  let completed = 0;
  const byCategory = {};

  for (const cat of state.categories) {
    if (cat.kind === 'note' || !isBlockVisibleOnDate(cat, dateKey)) continue;
    const catTotal = cat.items.length;
    let catCompleted = 0;
    for (const item of cat.items) {
      if (getItemLog(state, dateKey, item.id).done) {
        catCompleted += 1;
      }
    }
    byCategory[cat.id] = { total: catTotal, completed: catCompleted };
    total += catTotal;
    completed += catCompleted;
  }

  return {
    total,
    completed,
    ratio: total > 0 ? completed / total : 0,
    byCategory,
  };
}

export function hasActivityOnDate(state, dateKey) {
  const dayMap = state.logs?.[dateKey];
  if (!dayMap) return false;
  for (const cat of state.categories) {
    if (cat.kind === 'note' || !isBlockVisibleOnDate(cat, dateKey)) continue;
    for (const item of cat.items) {
      if (dayMap[item.id]?.done) return true;
    }
  }
  return false;
}

export function exportStateJson(state) {
  return JSON.stringify(state, null, 2);
}

export function importStateJson(jsonStr, todayKey = toDateKey()) {
  let parsed;
  try {
    parsed = JSON.parse(jsonStr);
  } catch {
    throw new Error('Geçersiz JSON dosyası.');
  }
  const normalized = normalizeState(parsed, todayKey);
  if (!normalized) {
    throw new Error('Yedek formatı dailydoings ile uyumlu değil.');
  }
  return normalized;
}

export function shouldTriggerReminder(state, now = new Date()) {
  const cfg = state?.settings;
  if (!cfg?.reminderEnabled) return false;

  const today = toDateKey(now);
  if (cfg.lastReminderDate === today) return false;

  const currentHHMM = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
  if (currentHHMM < cfg.reminderTime) return false;

  const stats = getDayStats(state, today);
  return stats.total > 0 && stats.completed < stats.total;
}

export function buildReminderIcs({
  time = '21:00',
  url = 'https://abb248.github.io/dailydoings/',
  startDateKey = toDateKey(),
} = {}) {
  const validTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : '21:00';
  const [hh, mm] = validTime.split(':').map(Number);
  const start = parseDateKey(startDateKey);
  const end = new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate(),
    hh,
    mm + 5,
    0
  );
  const dtStamp = `${startDateKey.replace(/-/g, '')}T${pad2(hh)}${pad2(mm)}00`;
  const dtEnd = `${toDateKey(end).replace(/-/g, '')}T${pad2(end.getHours())}${pad2(end.getMinutes())}00`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//dailydoings//TR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:dailydoings-reminder-${validTime.replace(':', '')}@abb248.github.io`,
    `DTSTAMP:${dtStamp}Z`,
    `DTSTART:${dtStamp}`,
    `DTEND:${dtEnd}`,
    'RRULE:FREQ=DAILY',
    'SUMMARY:dailydoings',
    'DESCRIPTION:Günlük rutinlerini kontrol et',
    `URL:${url}`,
    'BEGIN:VALARM',
    'TRIGGER:PT0M',
    'ACTION:DISPLAY',
    'DESCRIPTION:dailydoings günlük hatırlatma',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function getNextSaturdayKey(todayKey = toDateKey()) {
  const d = parseDateKey(todayKey);
  const dow = d.getDay();
  if (dow === 6) return todayKey;
  return addDays(todayKey, (6 - dow + 7) % 7);
}

function makeBlokAItems(prefix, sets) {
  return [
    {
      id: `${prefix}_neck`,
      name: 'Neck Curls (Boyun Bükme)',
      note: 'Sırtüstü yat, başını yerden hafifçe kaldırıp çeneni göğsüne yaklaştır. Yavaş ve kontrollü yap, savurma. (100 tekrarı 4×25 veya 50+50 böl)',
      sets,
      reps: 25,
      minutes: 0,
    },
    {
      id: `${prefix}_scap`,
      name: 'Scapular Push-ups (Kürek Kemiği Şınavı)',
      note: 'Şınav pozisyonunda dirsekleri hiç bükmeden sadece kürek kemiklerini birbirine yaklaştırıp geri it. Omuz sağlığı ve dik duruş için.',
      sets,
      reps: 25,
      minutes: 0,
    },
    {
      id: `${prefix}_cat`,
      name: 'Cat-Cows (Kedi-İnek)',
      note: 'Dört ayak üzerinde sırtı kambur yapıp (nefes ver) ardından beli hafifçe çukurlaştır (nefes al). Omurgayı açar.',
      sets,
      reps: 25,
      minutes: 0,
    },
  ];
}

function makeBlokBItems(prefix) {
  return [
    {
      id: `${prefix}_push`,
      name: 'Push-ups (Şınav)',
      note: 'Vücut plank gibi düz, bel çökmesin. 5 hareketi ara vermeden peş peşe yap → 1 dk dinlen → toplam 3 tur (270 tekrar + 90 sn statik tutuş).',
      sets: 3,
      reps: 20,
      minutes: 0,
    },
    {
      id: `${prefix}_squat`,
      name: 'Squats',
      note: 'Uyluklar yere paralel, topuklar yerden kalkmasın. 5 hareket peş peşe → 1 dk dinlen → 3 tur.',
      sets: 3,
      reps: 20,
      minutes: 0,
    },
    {
      id: `${prefix}_leg`,
      name: 'Leg Raises (Bacak Kaldırma)',
      note: 'Sırtüstü, bacaklar düz; bel boşluğu yere yapışık kalacak. 5 hareket peş peşe → 1 dk dinlen → 3 tur.',
      sets: 3,
      reps: 10,
      minutes: 0,
    },
    {
      id: `${prefix}_climb`,
      name: 'Mountain Climbers (Dağ Tırmanışı)',
      note: 'Eller sabit, dizleri hızla göğse çek (sağ+sol=2 say). 5 hareket peş peşe → 1 dk dinlen → 3 tur.',
      sets: 3,
      reps: 40,
      minutes: 0,
    },
    {
      id: `${prefix}_hollow`,
      name: 'Hollow Hold (Muz Duruşu)',
      note: 'Sırtüstü, bel yere tam basılı, kollar geride bacaklar düz ve yerden hafif yukarıda 30 sn sabit tut. 3 tur = 90 sn statik tutuş.',
      sets: 3,
      reps: 30,
      minutes: 0,
      spec: '3 × 30 sn',
    },
  ];
}

function makeBlokC1Items(prefix) {
  return [
    {
      id: `${prefix}_airsquat`,
      name: 'Air Squats',
      note: 'Vücut ağırlığıyla seri squat. 1. Tur 60 sn · 2. Tur 45 sn · 3. Tur 30 sn. Hareketler arası 15 sn geçiş, turlar arası 60–90 sn dinlenme.',
      sets: 3,
      reps: 60,
      minutes: 0,
      spec: '60/45/30 sn',
    },
    {
      id: `${prefix}_lunge`,
      name: 'Reverse Lunge',
      note: 'Geriye adım atıp dizini yere yaklaştır, geri dön (sağ-sol değişimli). 1. Tur 60 sn · 2. Tur 45 sn · 3. Tur 30 sn · 15 sn geçiş · 60–90 sn dinlenme.',
      sets: 3,
      reps: 60,
      minutes: 0,
      spec: '60/45/30 sn',
    },
    {
      id: `${prefix}_split`,
      name: 'Split Squat',
      note: 'Ayaklar önde-arkada sabit kalır, sadece aşağı-yukarı inip kalkarsın (sürenin yarısı sağ, yarısı sol bacak). 1. Tur 60 sn · 2. Tur 45 sn · 3. Tur 30 sn.',
      sets: 3,
      reps: 60,
      minutes: 0,
      spec: '60/45/30 sn',
    },
    {
      id: `${prefix}_bridge`,
      name: 'Single Leg Glute Bridges',
      note: 'Sırtüstü, tek ayak yerde diğeri havada; kalçayı yukarı sık (sürenin yarısı sağ, yarısı sol). 1. Tur 60 sn · 2. Tur 45 sn · 3. Tur 30 sn.',
      sets: 3,
      reps: 60,
      minutes: 0,
      spec: '60/45/30 sn',
    },
  ];
}

function makeBlokC2Items(prefix) {
  return [
    {
      id: `${prefix}_push`,
      name: 'Push-ups',
      note: 'Klasik şınav; yorulunca diz üstüne geçip süreyi tamamla. 1. Tur 60 sn · 2. Tur 45 sn · 3. Tur 30 sn. Hareketler arası 15 sn geçiş, turlar arası 60–90 sn dinlenme.',
      sets: 3,
      reps: 60,
      minutes: 0,
      spec: '60/45/30 sn',
    },
    {
      id: `${prefix}_taps`,
      name: 'Alternating Shoulder Taps',
      note: 'Şınav pozisyonunda kalçayı sallamadan sağ elle sol omza, sol elle sağ omza dokun. 1. Tur 60 sn · 2. Tur 45 sn · 3. Tur 30 sn.',
      sets: 3,
      reps: 60,
      minutes: 0,
      spec: '60/45/30 sn',
    },
    {
      id: `${prefix}_pike`,
      name: 'Pike Push-up (Omuz Şınavı)',
      note: 'Kalçayı yukarı kaldırıp vücudu ters "V" yap, başını ellerinin biraz önüne indirip it (omuz odaklı). 1. Tur 60 sn · 2. Tur 45 sn · 3. Tur 30 sn.',
      sets: 3,
      reps: 60,
      minutes: 0,
      spec: '60/45/30 sn',
    },
    {
      id: `${prefix}_dips`,
      name: 'Dips on a Chair (Sandalye Dips)',
      note: 'Sağlam bir sandalyeye ellerini koy, kalçayı indirip kaldır (arka kol/triceps). 1. Tur 60 sn · 2. Tur 45 sn · 3. Tur 30 sn.',
      sets: 3,
      reps: 60,
      minutes: 0,
      spec: '60/45/30 sn',
    },
  ];
}

const WORKOUT_30D_TIMES = {
  p30_sun_b: { startTime: '11:00', durationMinutes: 15 },
  p30_a_first50: { startTime: '10:00', durationMinutes: 5 },
  p30_a_full_morning: { startTime: '10:00', durationMinutes: 10 },
  p30_a_full_sun: { startTime: '11:00', durationMinutes: 10 },
  p30_wed_b: { startTime: '13:30', durationMinutes: 15 },
  p30_c1: { startTime: '17:30', durationMinutes: 25 },
  p30_c2: { startTime: '17:30', durationMinutes: 25 },
  p30_a_rem50: { startTime: '17:30', durationMinutes: 5 },
  p30_a_rem50_thu: { startTime: '17:30', durationMinutes: 5 },
};

export function ensureThirtyDayWorkoutProgram(state, todayKey = toDateKey()) {
  const installed = Array.isArray(state.installedPrograms)
    ? state.installedPrograms
    : [];
  if (installed.includes(PROGRAM_30D_ID)) {
    let changed = false;
    const nextCategories = (state.categories || []).map((block) => {
      const timing = WORKOUT_30D_TIMES[block.id];
      if (
        block.kind === 'category' &&
        timing &&
        block.schedule &&
        !isValidTimeHHMM(block.schedule.startTime)
      ) {
        changed = true;
        return {
          ...block,
          schedule: {
            ...block.schedule,
            startTime: timing.startTime,
            durationMinutes: block.schedule.durationMinutes || timing.durationMinutes,
          },
        };
      }
      return block;
    });
    return changed ? { ...state, categories: nextCategories } : state;
  }

  const programStart = getNextSaturdayKey(todayKey);
  const programEnd = addDays(programStart, 29);

  const scheduleFor = (weekdays, id = null) => {
    const timing = id ? WORKOUT_30D_TIMES[id] : null;
    return timing
      ? {
          startDate: programStart,
          endDate: programEnd,
          weekdays,
          startTime: timing.startTime,
          durationMinutes: timing.durationMinutes,
        }
      : {
          startDate: programStart,
          endDate: programEnd,
          weekdays,
        };
  };

  const programBlocks = [
    {
      id: 'p30_sun_b',
      kind: 'category',
      name: 'Blok B — Full Body Devre',
      subtitle: 'Sabah · 11:00–11:30 · ~15 dk · 5 hareket peş peşe → 1 dk dinlen → 3 tur',
      tag: 'spor',
      schedule: scheduleFor([0], 'p30_sun_b'),
      items: makeBlokBItems('p30_sun_b'),
    },
    {
      id: 'p30_a_first50',
      kind: 'category',
      name: "Blok A — İlk 50'lik",
      subtitle: 'Sabah · 10:00–10:30 · 5 dk · 2×25 (ilk 50 tekrar)',
      tag: 'spor',
      schedule: scheduleFor([1, 2, 4, 5], 'p30_a_first50'),
      items: makeBlokAItems('p30_a_first50', 2),
    },
    {
      id: 'p30_a_full_morning',
      kind: 'category',
      name: 'Blok A — Tamamı',
      subtitle: 'Sabah · 10:00–10:30 · 10 dk · 4×25 (toplam 100 tekrar)',
      tag: 'spor',
      schedule: scheduleFor([3, 6], 'p30_a_full_morning'),
      items: makeBlokAItems('p30_a_full_m', 4),
    },
    {
      id: 'p30_a_full_sun',
      kind: 'category',
      name: 'Blok A — Tamamı',
      subtitle: 'Sabah · 11:00–11:30 · 10 dk · 4×25 (Blok B sonrası)',
      tag: 'spor',
      schedule: scheduleFor([0], 'p30_a_full_sun'),
      items: makeBlokAItems('p30_a_full_s', 4),
    },
    {
      id: 'p30_wed_b',
      kind: 'category',
      name: 'Blok B — Full Body Devre',
      subtitle: 'Öğlen · 13:30–14:30 (veya 18:00) · 15 dk · 5 hareket peş peşe → 1 dk dinlen → 3 tur',
      tag: 'spor',
      schedule: scheduleFor([3], 'p30_wed_b'),
      items: makeBlokBItems('p30_wed_b'),
    },
    {
      id: 'p30_c1',
      kind: 'category',
      name: 'Blok C1 — Alt Vücut',
      subtitle: 'Akşamüstü · 17:30–19:00 · 3 tur (60/45/30 sn · 15 sn geçiş · 60–90 sn dinlenme)',
      tag: 'spor',
      schedule: scheduleFor([1, 5], 'p30_c1'),
      items: makeBlokC1Items('p30_c1'),
    },
    {
      id: 'p30_c2',
      kind: 'category',
      name: 'Blok C2 — Üst Vücut',
      subtitle: 'Akşamüstü · 17:30–19:00 · 3 tur (60/45/30 sn · 15 sn geçiş · 60–90 sn dinlenme)',
      tag: 'spor',
      schedule: scheduleFor([2, 6], 'p30_c2'),
      items: makeBlokC2Items('p30_c2'),
    },
    {
      id: 'p30_a_rem50',
      kind: 'category',
      name: 'Blok A — Kalan 50',
      subtitle: 'Akşamüstü · 17:30–19:00 · 5 dk · 2×25 (C bloğu ile toplam ~30 dk)',
      tag: 'spor',
      schedule: scheduleFor([1, 2, 5], 'p30_a_rem50'),
      items: makeBlokAItems('p30_a_rem50', 2),
    },
    {
      id: 'p30_a_rem50_thu',
      kind: 'category',
      name: 'Blok A — Kalan 50',
      subtitle: 'Akşamüstü · 17:30–19:00 · 5 dk · 2×25 (aktif dinlenme)',
      tag: 'spor',
      schedule: scheduleFor([4], 'p30_a_rem50_thu'),
      items: makeBlokAItems('p30_a_rem50_t', 2),
    },
    {
      id: 'p30_sun_rest',
      kind: 'note',
      title: 'Akşamüstü · Dinlenme',
      content: 'Pazar akşamüstü tam dinlenme. 11:00–11:30 Blok B + Blok A tamamlandıysa bugün başka antrenman yok.',
      scope: 'global',
      dateKey: null,
      schedule: scheduleFor([0]),
    },
  ];

  if (todayKey < programStart) {
    programBlocks.unshift({
      id: 'p30_intro_note',
      kind: 'note',
      title: '30 Günlük Program · Yarın başlıyor',
      content: 'Cumartesi 10:00 Blok A (Tamamı) ve 17:30 Blok C2 (Üst Vücut) ile 1. Gün başlıyor. Yarınki programı görmek için sola kaydır veya Cmt gününe dokun.',
      scope: 'daily',
      dateKey: todayKey,
    });
  }

  const hasPushupLog = Object.values(state.logs || {}).some(
    (dayMap) => Boolean(dayMap?.seed_pushup)
  );
  const existingRemaining = (state.categories || []).filter((block) => {
    if (
      block.id === 'seed_workout' &&
      block.items?.length === 1 &&
      block.items[0].id === 'seed_pushup' &&
      block.items[0].name === 'Şınav' &&
      !hasPushupLog
    ) {
      return false;
    }
    return true;
  });

  const hasAnyLogs = Object.keys(state.logs || {}).length > 0;

  return {
    ...state,
    startDate: hasAnyLogs ? state.startDate : programStart,
    installedPrograms: [...installed, PROGRAM_30D_ID],
    categories: [...programBlocks, ...existingRemaining],
  };
}

export function getScheduledSessionsForDate(state, dateKey) {
  const groups = new Map();
  for (const block of state?.categories || []) {
    if (
      block.kind !== 'category' ||
      !isBlockVisibleOnDate(block, dateKey) ||
      !isValidTimeHHMM(block.schedule?.startTime)
    ) {
      continue;
    }
    const time = block.schedule.startTime;
    if (!groups.has(time)) {
      groups.set(time, []);
    }
    groups.get(time).push(block);
  }

  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([startTime, categories]) => {
      let durationMinutes = 0;
      let totalItems = 0;
      let completedItems = 0;
      const itemNames = [];
      const titles = [];

      for (const cat of categories) {
        const cleanName = cat.name.trim();
        if (cleanName) titles.push(cleanName);
        durationMinutes += cat.schedule?.durationMinutes || 15;
        for (const item of cat.items || []) {
          totalItems += 1;
          if (getItemLog(state, dateKey, item.id).done) {
            completedItems += 1;
          }
          const itemName = item.name.trim();
          if (itemName) itemNames.push(itemName);
        }
      }

      return {
        startTime,
        durationMinutes,
        categories,
        title: titles.join(' + '),
        totalItems,
        completedItems,
        remainingItems: Math.max(0, totalItems - completedItems),
        itemNames,
      };
    });
}

export function getDueWorkoutReminders(state, now = new Date()) {
  const cfg = state?.settings;
  if (!cfg?.reminderEnabled || cfg.reminderMode !== 'workout') return [];

  const today = toDateKey(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const sentSet = new Set(Array.isArray(cfg.sentReminderKeys) ? cfg.sentReminderKeys : []);
  const sessions = getScheduledSessionsForDate(state, today);
  const due = [];

  for (const session of sessions) {
    if (session.remainingItems <= 0) continue;
    const [hh, mm] = session.startTime.split(':').map(Number);
    const startMinutes = hh * 60 + mm;
    if (nowMinutes < startMinutes || nowMinutes >= startMinutes + 60) continue;

    const key = `${today}@${session.startTime}`;
    if (sentSet.has(key)) continue;

    due.push({
      key,
      startTime: session.startTime,
      durationMinutes: session.durationMinutes,
      title: `${session.startTime} · ${session.title}`,
      body: `${session.remainingItems} hareket (${session.durationMinutes} dk): ${session.itemNames.slice(0, 4).join(', ')}`,
      remainingCount: session.remainingItems,
    });
  }

  return due;
}

function escapeIcsText(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function buildWorkoutScheduleIcs(
  state,
  {
    url = 'https://abb248.github.io/dailydoings/',
    fallbackTime = '21:00',
    fallbackStartDateKey = toDateKey(),
  } = {}
) {
  const scheduled = (state?.categories || []).filter(
    (b) =>
      b.kind === 'category' &&
      isValidTimeHHMM(b.schedule?.startTime) &&
      isValidDateKey(b.schedule?.startDate) &&
      isValidDateKey(b.schedule?.endDate)
  );

  if (scheduled.length === 0) {
    return {
      ics: buildReminderIcs({
        time: fallbackTime,
        url,
        startDateKey: fallbackStartDateKey,
      }),
      eventCount: 1,
    };
  }

  let minStart = scheduled[0].schedule.startDate;
  let maxEnd = scheduled[0].schedule.endDate;
  for (const b of scheduled) {
    if (b.schedule.startDate < minStart) minStart = b.schedule.startDate;
    if (b.schedule.endDate > maxEnd) maxEnd = b.schedule.endDate;
  }

  const totalDays = Math.min(90, Math.max(0, diffDays(minStart, maxEnd) + 1));
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//dailydoings//TR',
    'CALSCALE:GREGORIAN',
  ];
  let eventCount = 0;

  for (let offset = 0; offset < totalDays; offset += 1) {
    const dateKey = addDays(minStart, offset);
    const sessions = getScheduledSessionsForDate(state, dateKey);
    for (const session of sessions) {
      const [hh, mm] = session.startTime.split(':').map(Number);
      const start = parseDateKey(dateKey);
      const end = new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate(),
        hh,
        mm + session.durationMinutes,
        0
      );
      const dtStart = `${dateKey.replace(/-/g, '')}T${pad2(hh)}${pad2(mm)}00`;
      const dtEnd = `${toDateKey(end).replace(/-/g, '')}T${pad2(end.getHours())}${pad2(end.getMinutes())}00`;

      lines.push(
        'BEGIN:VEVENT',
        `UID:dailydoings-${dateKey}-${session.startTime.replace(':', '')}@abb248.github.io`,
        `DTSTAMP:${dtStart}Z`,
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        `SUMMARY:${escapeIcsText(`${session.title} (${session.durationMinutes} dk)`)}`,
        `DESCRIPTION:${escapeIcsText(session.itemNames.join(', '))}`,
        `URL:${url}`,
        'BEGIN:VALARM',
        'TRIGGER:PT0M',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escapeIcsText(`${session.startTime} · ${session.title}`)}`,
        'END:VALARM',
        'END:VEVENT'
      );
      eventCount += 1;
    }
  }

  if (eventCount === 0) {
    return {
      ics: buildReminderIcs({
        time: fallbackTime,
        url,
        startDateKey: fallbackStartDateKey,
      }),
      eventCount: 1,
    };
  }

  lines.push('END:VCALENDAR');
  return {
    ics: lines.join('\r\n'),
    eventCount,
  };
}
