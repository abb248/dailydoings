export const STORAGE_KEY = 'dailydoings:v1';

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

export const DAYS_SHORT_TR = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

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

export function getWeekDates(selectedKey) {
  const d = parseDateKey(selectedKey);
  const mondayOffset = (d.getDay() + 6) % 7; // Monday = 0, Sunday = 6
  const mondayKey = addDays(selectedKey, -mondayOffset);
  return Array.from({ length: 7 }, (_, i) => addDays(mondayKey, i));
}

export function getMonthGrid(year, monthIndex) {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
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

export function createInitialState(todayKey = toDateKey()) {
  return {
    version: 1,
    startDate: todayKey,
    categories: [
      {
        id: 'seed_workout',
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

function normalizeState(raw, fallbackTodayKey) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.categories)) {
    return null;
  }

  const startDate = isValidDateKey(raw.startDate) ? raw.startDate : fallbackTodayKey;
  const categories = raw.categories
    .filter((c) => c && typeof c === 'object' && typeof c.id === 'string')
    .map((c) => ({
      id: c.id,
      name: typeof c.name === 'string' ? c.name : '',
      tag: typeof c.tag === 'string' && TAG_MAP.has(c.tag) ? c.tag : null,
      items: Array.isArray(c.items)
        ? c.items
            .filter((it) => it && typeof it === 'object' && typeof it.id === 'string')
            .map((it) => ({
              id: it.id,
              name: typeof it.name === 'string' ? it.name : '',
              note: typeof it.note === 'string' ? it.note : '',
              sets: clampCount(it.sets ?? 0),
              reps: clampCount(it.reps ?? 0),
              minutes: clampCount(it.minutes ?? 0),
            }))
        : [],
    }));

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

function buildDefaultItem(tagId) {
  const isExercise = tagId === 'spor';
  const isDuration = tagId === 'odak';
  return {
    id: makeId('item'),
    name: '',
    note: '',
    sets: isExercise ? 3 : 0,
    reps: isExercise ? 5 : 0,
    minutes: isDuration ? 30 : 0,
  };
}

export function addCategory(state) {
  const category = {
    id: makeId('cat'),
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
      const base = buildDefaultItem(validTag);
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
      cat.id === categoryId ? { ...cat, name: String(name ?? '') } : cat
    ),
  };
}

export function setCategoryTag(state, categoryId, tagId) {
  if (!TAG_MAP.has(tagId)) return state;
  return {
    ...state,
    categories: state.categories.map((cat) => {
      if (cat.id !== categoryId) return cat;
      const items =
        cat.items.length === 0 ? [buildDefaultItem(tagId)] : cat.items;
      return { ...cat, tag: tagId, items };
    }),
  };
}

export function deleteCategory(state, categoryId) {
  const target = state.categories.find((c) => c.id === categoryId);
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

export function addItem(state, categoryId) {
  const category = state.categories.find((c) => c.id === categoryId);
  if (!category) return { state, itemId: null };

  const item = buildDefaultItem(category.tag);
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
      if (cat.id !== categoryId) return cat;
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
      cat.id === categoryId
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
