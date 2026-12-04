import { attachVerticalDragReorder } from './drag.js';
import {
  attachHorizontalDaySwipe,
  attachItemSwipeDelete,
  attachSheetDismiss,
} from './gestures.js';
import { icons } from './icons.js';
import {
  ACCENTS,
  DAYS_SHORT_SUN_TR,
  DAYS_SHORT_TR,
  MONTHS_TR,
  TAGS,
  THEMES,
  addDays,
  addItem,
  addNoteBlock,
  adjustItemCount,
  buildReminderIcs,
  buildWorkoutScheduleIcs,
  createCategoryWithOptions,
  deleteCategory,
  deleteItem,
  deleteNoteBlock,
  diffDays,
  ensureThirtyDayWorkoutProgram,
  exportStateJson,
  formatShortTurkishDate,
  formatTurkishDate,
  getDayStats,
  getDueWorkoutReminders,
  getItemLog,
  getMonthGrid,
  getScheduledSessionsForDate,
  getTagMeta,
  getWeekDates,
  hasActivityOnDate,
  importStateJson,
  isBlockVisibleOnDate,
  loadState,
  parseDateKey,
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

let todayKey = toDateKey();
let selectedDateKey = todayKey;
let state = loadState(window.localStorage, todayKey);
const hydrated = ensureThirtyDayWorkoutProgram(state, todayKey);
if (hydrated !== state) {
  state = hydrated;
  saveState(window.localStorage, state);
}

function computeInitialExpanded(currentState, dateKey = selectedDateKey) {
  const mode = currentState.settings?.initialExpand || 'first';
  const cats = currentState.categories.filter(
    (b) => b.kind !== 'note' && isBlockVisibleOnDate(b, dateKey)
  );
  if (mode === 'all') return new Set(cats.map((c) => c.id));
  if (mode === 'none') return new Set();
  return cats.length > 0 ? new Set([cats[0].id]) : new Set();
}

// UI-only state
const expandedCategories = computeInitialExpanded(state);
const openTagPickers = new Set();
let fabMenuOpen = false;
let calendarCursor = parseDateKey(selectedDateKey);
let activeNoteTarget = null; // { categoryId, itemId }
let activeStandaloneNoteId = null; // null = create mode, string = edit mode
let standaloneNoteScope = 'global';
let modalSelectedTag = 'genel';
let activeSettingsTab = 'appearance';
let displayedScore = 0;
let scoreAnimFrame = null;
let lastCheckedItemId = null;
let closeActiveSwipeRow = null;

// DOM refs
const appShellEl = document.querySelector('.app-shell');
const themeColorMetaEl = document.querySelector('meta[name="theme-color"]');
const btnPrevDayEl = document.getElementById('btn-prev-day');
const btnNextDayEl = document.getElementById('btn-next-day');
const btnDateTriggerEl = document.getElementById('btn-date-trigger');
const headerDayTitleEl = document.getElementById('header-day-title');
const dayMetaEl = document.getElementById('day-meta');
const btnTodayEl = document.getElementById('btn-today');
const todayBtnIconEl = document.getElementById('today-btn-icon');
const btnCalendarEl = document.getElementById('btn-calendar');
const calendarBtnIconEl = document.getElementById('calendar-btn-icon');
const btnBackupEl = document.getElementById('btn-backup');

const heroScoreEl = document.querySelector('.hero-score');
const gaugeWrapEl = document.querySelector('.gauge-wrap');
const weekBarEl = document.querySelector('.week-bar');
const btnPrevWeekEl = document.getElementById('btn-prev-week');
const btnNextWeekEl = document.getElementById('btn-next-week');
const weekStripEl = document.getElementById('week-strip');
const scoreArcEl = document.getElementById('score-arc');
const scoreValueEl = document.getElementById('score-value');
const scoreTrendEl = document.getElementById('score-trend');
const progressReadoutEl = document.getElementById('progress-readout');
const categoryPillsEl = document.getElementById('category-pills');
const categoriesListEl = document.getElementById('categories-list');
const emptyStateEl = document.getElementById('empty-state');

const fabMenuEl = document.getElementById('fab-menu');
const btnFabEl = document.getElementById('btn-fab');
const btnAddCategoryEl = document.getElementById('btn-add-category');
const addCategoryIconEl = document.getElementById('add-category-icon');
const btnAddNoteBlockEl = document.getElementById('btn-add-note-block');
const addNoteBlockIconEl = document.getElementById('add-note-block-icon');

// Item Note dialog
const noteDialogEl = document.getElementById('note-dialog');
const noteFormEl = document.getElementById('note-form');
const noteDialogSubtitleEl = document.getElementById('note-dialog-subtitle');
const noteTextareaEl = document.getElementById('note-textarea');
const btnNoteCloseEl = document.getElementById('btn-note-close');
const btnNoteCancelEl = document.getElementById('btn-note-cancel');

// Calendar dialog
const calendarDialogEl = document.getElementById('calendar-dialog');
const calendarTitleEl = document.getElementById('calendar-dialog-title');
const calendarWeekdaysEl = document.getElementById('calendar-weekdays');
const calendarGridEl = document.getElementById('calendar-grid');
const btnPrevMonthEl = document.getElementById('btn-prev-month');
const btnNextMonthEl = document.getElementById('btn-next-month');
const btnCalendarCloseEl = document.getElementById('btn-calendar-close');
const btnJumpStartEl = document.getElementById('btn-jump-start');
const btnJumpTodayEl = document.getElementById('btn-jump-today');

// Category dialog
const categoryDialogEl = document.getElementById('category-dialog');
const categoryFormEl = document.getElementById('category-form');
const btnCategoryCloseEl = document.getElementById('btn-category-close');
const btnCategoryCancelEl = document.getElementById('btn-category-cancel');
const catNameInputEl = document.getElementById('cat-name-input');
const catTagOptionsEl = document.getElementById('cat-tag-options');
const catTagHintEl = document.getElementById('cat-tag-hint');
const catFirstItemLabelEl = document.getElementById('cat-first-item-label');
const catFirstItemNameEl = document.getElementById('cat-first-item-name');
const catSportFieldsEl = document.getElementById('cat-sport-fields');
const catFirstSetsEl = document.getElementById('cat-first-sets');
const catFirstRepsEl = document.getElementById('cat-first-reps');
const catFocusFieldsEl = document.getElementById('cat-focus-fields');
const catFirstMinutesEl = document.getElementById('cat-first-minutes');
const catFirstNoteEl = document.getElementById('cat-first-note');

// Standalone Note dialog
const standaloneNoteDialogEl = document.getElementById('standalone-note-dialog');
const standaloneNoteFormEl = document.getElementById('standalone-note-form');
const standaloneNoteDialogTitleEl = document.getElementById('standalone-note-dialog-title');
const btnStandaloneNoteCloseEl = document.getElementById('btn-standalone-note-close');
const btnStandaloneNoteCancelEl = document.getElementById('btn-standalone-note-cancel');
const standaloneNoteTitleEl = document.getElementById('standalone-note-title');
const standaloneNoteContentEl = document.getElementById('standalone-note-content');
const standaloneNoteScopeEl = document.getElementById('standalone-note-scope');
const btnStandaloneNoteSubmitEl = document.getElementById('btn-standalone-note-submit');

// Settings dialog
const settingsDialogEl = document.getElementById('settings-dialog');
const btnSettingsCloseEl = document.getElementById('btn-settings-close');
const settingsThemesEl = document.getElementById('settings-themes');
const settingsAccentsEl = document.getElementById('settings-accents');
const setAmbientGlowEl = document.getElementById('set-ambient-glow');
const setRadiusEl = document.getElementById('set-radius');
const setDensityEl = document.getElementById('set-density');
const setFontSizeEl = document.getElementById('set-font-size');
const setShowScoreEl = document.getElementById('set-show-score');
const setShowPillsEl = document.getElementById('set-show-pills');
const setShowWeekEl = document.getElementById('set-show-week');
const setShowMetersEl = document.getElementById('set-show-meters');
const setNotePreviewEl = document.getElementById('set-note-preview');
const setInitialExpandEl = document.getElementById('set-initial-expand');
const setWeekStartEl = document.getElementById('set-week-start');
const setDefaultSetsEl = document.getElementById('set-default-sets');
const setDefaultRepsEl = document.getElementById('set-default-reps');
const setDefaultMinutesEl = document.getElementById('set-default-minutes');
const setDragEnabledEl = document.getElementById('set-drag-enabled');
const setConfirmDeleteEl = document.getElementById('set-confirm-delete');
const setReducedMotionEl = document.getElementById('set-reduced-motion');
const setReminderEnabledEl = document.getElementById('set-reminder-enabled');
const setReminderModeEl = document.getElementById('set-reminder-mode');
const reminderScheduleSummaryEl = document.getElementById('reminder-schedule-summary');
const reminderTimeRowEl = document.getElementById('reminder-time-row');
const setReminderTimeEl = document.getElementById('set-reminder-time');
const btnTestNotificationEl = document.getElementById('btn-test-notification');
const bellIconEl = document.getElementById('bell-icon');
const btnDownloadIcsEl = document.getElementById('btn-download-ics');
const downloadIcsLabelEl = document.getElementById('download-ics-label');
const reminderStatusEl = document.getElementById('reminder-status');
const setStartDateEl = document.getElementById('set-start-date');
const btnExportJsonEl = document.getElementById('btn-export-json');
const exportIconEl = document.getElementById('export-icon');
const importIconEl = document.getElementById('import-icon');
const inputImportJsonEl = document.getElementById('input-import-json');
const btnResetSettingsEl = document.getElementById('btn-reset-settings');
const resetSettingsIconEl = document.getElementById('reset-settings-icon');
const backupStatusEl = document.getElementById('backup-status');

function initStaticIcons() {
  btnPrevDayEl.innerHTML = icons.chevronLeft(16);
  btnNextDayEl.innerHTML = icons.chevronRight(16);
  todayBtnIconEl.innerHTML = icons.ring(16);
  calendarBtnIconEl.innerHTML = icons.calendar(16);
  btnBackupEl.innerHTML = icons.settings(16);
  btnPrevWeekEl.innerHTML = icons.chevronLeft(16);
  btnNextWeekEl.innerHTML = icons.chevronRight(16);
  addCategoryIconEl.innerHTML = icons.folderPlus(16);
  addNoteBlockIconEl.innerHTML = icons.fileText(16);
  btnFabEl.innerHTML = icons.plus(16);

  btnNoteCloseEl.innerHTML = icons.x(16);
  btnCategoryCloseEl.innerHTML = icons.x(16);
  btnStandaloneNoteCloseEl.innerHTML = icons.x(16);
  btnPrevMonthEl.innerHTML = icons.chevronLeft(16);
  btnNextMonthEl.innerHTML = icons.chevronRight(16);
  btnCalendarCloseEl.innerHTML = icons.x(16);
  btnSettingsCloseEl.innerHTML = icons.x(16);
  exportIconEl.innerHTML = icons.download(16);
  importIconEl.innerHTML = icons.upload(16);
  resetSettingsIconEl.innerHTML = icons.rotateCcw(16);
  bellIconEl.innerHTML = icons.bell(16);
}

function haptic(ms = 8) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // Ignore unsupported environments.
  }
}

function prefersReducedMotion() {
  return (
    Boolean(state.settings?.reducedMotion) ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function closeSheet(dialogEl) {
  if (!dialogEl?.open) return;
  if (prefersReducedMotion()) {
    dialogEl.close();
    return;
  }
  if (dialogEl.classList.contains('is-closing')) return;
  dialogEl.classList.add('is-closing');
  window.setTimeout(() => {
    dialogEl.classList.remove('is-closing');
    if (dialogEl.open) dialogEl.close();
  }, 210);
}

function commitState(nextState) {
  state = nextState;
  saveState(window.localStorage, state);
}

function applySettingsToDom(settings = state.settings) {
  const root = document.documentElement;
  root.dataset.theme = settings.theme;
  root.dataset.accent = settings.accent;
  root.dataset.glow = settings.ambientGlow ? 'on' : 'off';
  root.dataset.radius = settings.radius;
  root.dataset.density = settings.density;
  root.dataset.fontSize = settings.fontSize;
  root.dataset.meters = settings.showCardMeters ? 'on' : 'off';
  root.dataset.drag = settings.dragEnabled ? 'on' : 'off';
  root.dataset.motion = settings.reducedMotion ? 'reduced' : 'normal';
  root.dataset.notePreview = settings.notePreviewLines;

  const themeObj = THEMES.find((t) => t.id === settings.theme) || THEMES[0];
  if (themeColorMetaEl) {
    themeColorMetaEl.setAttribute('content', themeObj.themeColor);
  }

  gaugeWrapEl.classList.toggle('hidden', !settings.showScore);
  categoryPillsEl.classList.toggle('hidden', !settings.showCategoryPills);
  heroScoreEl.classList.toggle(
    'hidden',
    !settings.showScore && !settings.showCategoryPills
  );
  weekBarEl.classList.toggle('hidden', !settings.showWeekStrip);

  const dayNames =
    settings.weekStart === 'sunday' ? DAYS_SHORT_SUN_TR : DAYS_SHORT_TR;
  calendarWeekdaysEl.innerHTML = dayNames
    .map((day) => `<span>${day}</span>`)
    .join('');
}

function formatDayCounter(startKey, targetKey) {
  const offset = diffDays(startKey, targetKey);
  if (offset >= 0) return `${offset + 1}. Gün`;
  return `Başlangıca ${Math.abs(offset)} gün`;
}

function renderHeaderMeta() {
  const isToday = selectedDateKey === todayKey;
  const dayOffsetFromToday = diffDays(todayKey, selectedDateKey);

  if (dayOffsetFromToday === 0) {
    headerDayTitleEl.textContent = 'Bugün';
  } else if (dayOffsetFromToday === -1) {
    headerDayTitleEl.textContent = 'Dün';
  } else if (dayOffsetFromToday === 1) {
    headerDayTitleEl.textContent = 'Yarın';
  } else {
    headerDayTitleEl.textContent = formatShortTurkishDate(selectedDateKey);
  }

  const sameYear = selectedDateKey.slice(0, 4) === todayKey.slice(0, 4);
  const datePart = sameYear
    ? formatShortTurkishDate(selectedDateKey)
    : formatTurkishDate(selectedDateKey);
  const dayNumPart = formatDayCounter(state.startDate, selectedDateKey);

  dayMetaEl.textContent = `${datePart} · ${dayNumPart}`;
  btnTodayEl.classList.toggle('is-active', isToday);
}

function renderWeekStrip() {
  const weekStart = state.settings?.weekStart || 'monday';
  const weekDates = getWeekDates(selectedDateKey, weekStart);
  const dayNames = weekStart === 'sunday' ? DAYS_SHORT_SUN_TR : DAYS_SHORT_TR;
  weekStripEl.innerHTML = '';

  weekDates.forEach((dateKey, idx) => {
    const d = parseDateKey(dateKey);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'day-pill';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(dateKey === selectedDateKey));
    btn.setAttribute('aria-label', formatTurkishDate(dateKey));
    btn.dataset.dateKey = dateKey;

    if (dateKey === selectedDateKey) btn.classList.add('is-selected');
    if (dateKey === todayKey) btn.classList.add('is-today');
    if (hasActivityOnDate(state, dateKey)) btn.classList.add('has-activity');

    const label = document.createElement('span');
    label.className = 'day-pill-label';
    label.textContent = dayNames[idx];

    const num = document.createElement('span');
    num.className = 'day-pill-num';
    num.textContent = String(d.getDate());

    const dot = document.createElement('span');
    dot.className = 'day-pill-dot';

    btn.append(label, num, dot);
    btn.addEventListener('click', () => {
      selectDate(dateKey);
    });

    weekStripEl.appendChild(btn);
  });
}

const SCORE_ARC_LENGTH = 276.46;

function animateScoreNumber(target) {
  if (scoreAnimFrame) {
    cancelAnimationFrame(scoreAnimFrame);
    scoreAnimFrame = null;
  }
  if (prefersReducedMotion() || displayedScore === target) {
    displayedScore = target;
    scoreValueEl.textContent = String(target);
    return;
  }

  const from = displayedScore;
  const start = performance.now();
  const duration = 280;

  function step(now) {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    const current = Math.round(from + (target - from) * eased);
    displayedScore = current;
    scoreValueEl.textContent = String(current);
    if (t < 1) {
      scoreAnimFrame = requestAnimationFrame(step);
    } else {
      scoreAnimFrame = null;
    }
  }
  scoreAnimFrame = requestAnimationFrame(step);
}

function renderProgress() {
  const stats = getDayStats(state, selectedDateKey);
  const score = stats.total > 0 ? Math.round(stats.ratio * 100) : 0;
  const prevStats = getDayStats(state, addDays(selectedDateKey, -1));
  const prevScore = prevStats.total > 0 ? Math.round(prevStats.ratio * 100) : 0;

  animateScoreNumber(score);
  scoreArcEl.style.strokeDashoffset = String(
    SCORE_ARC_LENGTH * (1 - stats.ratio)
  );
  scoreTrendEl.classList.toggle('is-muted', score === 0);

  if (stats.total === 0) {
    progressReadoutEl.textContent = 'Kategori ekleyerek başla';
  } else if (prevStats.completed > 0) {
    const diff = score - prevScore;
    const cmp =
      diff > 0
        ? `Düne göre +${diff}`
        : diff < 0
        ? `Düne göre ${diff}`
        : 'Dünle aynı';
    progressReadoutEl.textContent = `${stats.completed} / ${stats.total} · ${cmp}`;
  } else {
    progressReadoutEl.textContent = `${stats.completed} / ${stats.total} tamamlandı`;
  }

  renderCategoryPills(stats);
  return stats;
}

function renderCategoryPills(stats) {
  categoryPillsEl.innerHTML = '';
  for (const block of state.categories) {
    if (block.kind === 'note' || !isBlockVisibleOnDate(block, selectedDateKey)) {
      continue;
    }
    const tagMeta = getTagMeta(block.tag);
    const catStat = stats.byCategory[block.id] || { total: 0, completed: 0 };
    const isComplete = catStat.total > 0 && catStat.completed === catStat.total;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cat-pill';
    if (isComplete) btn.classList.add('is-complete');

    const badge = document.createElement('span');
    badge.className = 'cat-pill-badge';

    const dot = document.createElement('span');
    dot.className = 'tag-dot';
    dot.style.background = tagMeta ? tagMeta.dot : 'var(--text-muted)';

    const value = document.createElement('span');
    value.textContent = `${catStat.completed}/${catStat.total}`;

    badge.append(dot, value);

    const label = document.createElement('span');
    label.className = 'cat-pill-label';
    label.textContent = block.name.trim() || tagMeta?.label || 'Kategori';

    btn.append(badge, label);
    btn.addEventListener('click', () => {
      expandedCategories.add(block.id);
      renderAll();
      const card = categoriesListEl.querySelector(
        `[data-block-id="${block.id}"]`
      );
      card?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    categoryPillsEl.appendChild(btn);
  }
}

function buildTagPicker(category) {
  const picker = document.createElement('div');
  picker.className = 'tag-picker';
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', 'Kategori etiketi seç');

  for (const tag of TAGS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tag-option-btn';
    if (category.tag === tag.id) btn.classList.add('is-active');

    const dot = document.createElement('span');
    dot.className = 'tag-dot';
    dot.style.background = tag.dot;

    const label = document.createElement('span');
    label.textContent = tag.label;

    btn.append(dot, label);
    btn.addEventListener('click', () => {
      const hadItems = category.items.length > 0;
      const next = setCategoryTag(state, category.id, tag.id);
      commitState(next);
      openTagPickers.delete(category.id);
      expandedCategories.add(category.id);
      renderAll();

      if (!hadItems) {
        const updatedCat = state.categories.find((c) => c.id === category.id);
        const firstItemId = updatedCat?.items?.[0]?.id;
        if (firstItemId) {
          const input = categoriesListEl.querySelector(
            `[data-item-id="${firstItemId}"] .item-name-input`
          );
          input?.focus();
        }
      }
    });

    picker.appendChild(btn);
  }

  return picker;
}

function buildItemRow(category, item, tagMeta) {
  const log = getItemLog(state, selectedDateKey, item.id);
  const mode = tagMeta?.mode || 'check';

  const swipeShell = document.createElement('div');
  swipeShell.className = 'item-swipe-shell';

  const swipeDeleteBtn = document.createElement('button');
  swipeDeleteBtn.type = 'button';
  swipeDeleteBtn.className = 'item-swipe-action';
  swipeDeleteBtn.textContent = 'Sil';
  swipeDeleteBtn.setAttribute('aria-label', `${item.name || 'Madde'} sil`);
  swipeDeleteBtn.addEventListener('click', () => {
    haptic(12);
    closeActiveSwipeRow = null;
    commitState(deleteItem(state, category.id, item.id));
    renderAll();
  });

  const swipeContent = document.createElement('div');
  swipeContent.className = 'item-swipe-content';

  const row = document.createElement('div');
  row.className = 'item-row';
  if (log.done) row.classList.add('is-done');
  if (log.done && lastCheckedItemId === item.id) {
    row.classList.add('just-checked');
    lastCheckedItemId = null;
  }
  row.dataset.itemId = item.id;

  const mainRow = document.createElement('div');
  mainRow.className = 'item-main';

  const checkBtn = document.createElement('button');
  checkBtn.type = 'button';
  checkBtn.className = 'check-btn';
  checkBtn.setAttribute('aria-pressed', String(log.done));
  checkBtn.setAttribute(
    'aria-label',
    `${item.name || 'Madde'} tamamlandı olarak işaretle`
  );
  checkBtn.innerHTML = icons.check(16);
  checkBtn.addEventListener('click', () => {
    const nextState = toggleItemDone(state, selectedDateKey, item.id);
    const nextDone = getItemLog(nextState, selectedDateKey, item.id).done;
    lastCheckedItemId = nextDone ? item.id : null;
    haptic(nextDone ? 10 : 6);
    commitState(nextState);
    renderAll();
  });

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'item-name-input';
  nameInput.value = item.name;
  nameInput.placeholder = tagMeta?.defaultItemPlaceholder || 'Madde adı';
  nameInput.setAttribute('aria-label', 'Madde adı');
  nameInput.addEventListener('input', (e) => {
    commitState(
      updateItem(state, category.id, item.id, { name: e.target.value })
    );
  });

  const noteBtn = document.createElement('button');
  noteBtn.type = 'button';
  noteBtn.className = 'note-btn';
  if (item.note.trim().length > 0) noteBtn.classList.add('has-note');
  noteBtn.setAttribute('aria-label', 'Açıklamayı aç');
  noteBtn.title = item.note.trim() ? item.note : 'Açıklama ekle';
  noteBtn.innerHTML = icons.note(16);
  noteBtn.addEventListener('click', () => {
    openNoteModal(category.id, item.id);
  });

  mainRow.append(checkBtn, nameInput, noteBtn);

  if (typeof item.spec === 'string' && item.spec.trim().length > 0) {
    const specPill = document.createElement('span');
    specPill.className = 'item-spec-pill';
    specPill.textContent = item.spec;
    mainRow.appendChild(specPill);
  } else if (mode === 'exercise') {
    const setRepGroup = document.createElement('div');
    setRepGroup.className = 'set-rep-group';

    const setsInput = document.createElement('input');
    setsInput.type = 'number';
    setsInput.inputMode = 'numeric';
    setsInput.min = '0';
    setsInput.max = '999';
    setsInput.className = 'num-input';
    setsInput.value = String(item.sets);
    setsInput.setAttribute('aria-label', 'Set sayısı');
    setsInput.addEventListener('input', (e) => {
      commitState(
        updateItem(state, category.id, item.id, { sets: e.target.value })
      );
    });

    const sep = document.createElement('span');
    sep.className = 'set-rep-sep';
    sep.textContent = '×';

    const repsInput = document.createElement('input');
    repsInput.type = 'number';
    repsInput.inputMode = 'numeric';
    repsInput.min = '0';
    repsInput.max = '999';
    repsInput.className = 'num-input';
    repsInput.value = String(item.reps);
    repsInput.setAttribute('aria-label', 'Tekrar sayısı');
    repsInput.addEventListener('input', (e) => {
      commitState(
        updateItem(state, category.id, item.id, { reps: e.target.value })
      );
    });

    setRepGroup.append(setsInput, sep, repsInput);
    mainRow.appendChild(setRepGroup);
  } else if (mode === 'counter') {
    const stepper = document.createElement('div');
    stepper.className = 'stepper-group';

    const minusBtn = document.createElement('button');
    minusBtn.type = 'button';
    minusBtn.className = 'stepper-btn';
    minusBtn.setAttribute('aria-label', 'Sayacı azalt');
    minusBtn.innerHTML = icons.minus(16);
    minusBtn.addEventListener('click', () => {
      commitState(adjustItemCount(state, selectedDateKey, item.id, -1));
      renderAll();
    });

    const val = document.createElement('span');
    val.className = 'stepper-val';
    val.textContent = String(log.count);

    const plusBtn = document.createElement('button');
    plusBtn.type = 'button';
    plusBtn.className = 'stepper-btn';
    plusBtn.setAttribute('aria-label', 'Sayacı artır');
    plusBtn.innerHTML = icons.plus(16);
    plusBtn.addEventListener('click', () => {
      commitState(adjustItemCount(state, selectedDateKey, item.id, 1));
      renderAll();
    });

    stepper.append(minusBtn, val, plusBtn);
    mainRow.appendChild(stepper);
  } else if (mode === 'duration') {
    const durationGroup = document.createElement('div');
    durationGroup.className = 'duration-group';

    const minutesInput = document.createElement('input');
    minutesInput.type = 'number';
    minutesInput.inputMode = 'numeric';
    minutesInput.min = '0';
    minutesInput.max = '999';
    minutesInput.className = 'num-input';
    minutesInput.value = String(item.minutes ?? 0);
    minutesInput.setAttribute('aria-label', 'Dakika');
    minutesInput.addEventListener('input', (e) => {
      commitState(
        updateItem(state, category.id, item.id, { minutes: e.target.value })
      );
    });

    const unit = document.createElement('span');
    unit.className = 'set-rep-sep';
    unit.textContent = 'dk';

    durationGroup.append(minutesInput, unit);
    mainRow.appendChild(durationGroup);
  }

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'item-delete-btn';
  delBtn.setAttribute('aria-label', 'Maddeyi sil');
  delBtn.innerHTML = icons.x(16);
  delBtn.addEventListener('click', () => {
    haptic(10);
    commitState(deleteItem(state, category.id, item.id));
    renderAll();
  });

  mainRow.appendChild(delBtn);
  row.appendChild(mainRow);

  const trimmedNote = item.note.trim();
  if (trimmedNote.length > 0) {
    const previewBtn = document.createElement('button');
    previewBtn.type = 'button';
    previewBtn.className = 'item-note-preview';
    previewBtn.textContent = trimmedNote;
    previewBtn.setAttribute('aria-label', 'Açıklama notunu düzenle');
    previewBtn.addEventListener('click', () => {
      openNoteModal(category.id, item.id);
    });
    row.appendChild(previewBtn);
  }

  swipeContent.appendChild(row);
  swipeShell.append(swipeDeleteBtn, swipeContent);

  attachItemSwipeDelete(swipeShell, swipeContent, {
    onOpen: (closeFn) => {
      if (closeActiveSwipeRow && closeActiveSwipeRow !== closeFn) {
        closeActiveSwipeRow();
      }
      closeActiveSwipeRow = closeFn;
    },
    onClose: () => {
      closeActiveSwipeRow = null;
    },
  });

  return swipeShell;
}

function buildDragHandle() {
  const handle = document.createElement('button');
  handle.type = 'button';
  handle.className = 'drag-handle';
  handle.setAttribute('aria-label', 'Sürükleyerek sırala');
  handle.innerHTML = icons.grip(16);
  return handle;
}

function buildNoteCard(noteBlock) {
  const card = document.createElement('article');
  card.className = 'note-card block-card';
  card.dataset.blockId = noteBlock.id;

  const head = document.createElement('div');
  head.className = 'note-card-head';

  const handle = buildDragHandle();

  const iconWrap = document.createElement('span');
  iconWrap.className = 'note-card-icon';
  iconWrap.innerHTML = icons.fileText(16);

  const titleEl = document.createElement('span');
  titleEl.className = 'note-card-title';
  titleEl.textContent = noteBlock.title || 'Not';

  head.append(handle, iconWrap, titleEl);

  if (noteBlock.scope === 'daily') {
    const scopePill = document.createElement('span');
    scopePill.className = 'note-scope-pill';
    scopePill.textContent = 'Bugüne özel';
    head.appendChild(scopePill);
  }

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'note-btn';
  editBtn.setAttribute('aria-label', 'Notu düzenle');
  editBtn.innerHTML = icons.note(16);
  editBtn.addEventListener('click', () => {
    openStandaloneNoteModal(noteBlock.id);
  });

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'item-delete-btn';
  delBtn.setAttribute('aria-label', 'Notu sil');
  delBtn.innerHTML = icons.trash(16);
  delBtn.addEventListener('click', () => {
    const shouldConfirm = state.settings?.confirmDelete ?? true;
    if (
      shouldConfirm &&
      !window.confirm(
        `"${noteBlock.title || 'Bu not'}" silinsin mi?`
      )
    ) {
      return;
    }
    commitState(deleteNoteBlock(state, noteBlock.id));
    renderAll();
  });

  head.append(editBtn, delBtn);

  const bodyBtn = document.createElement('button');
  bodyBtn.type = 'button';
  bodyBtn.className = 'note-card-body';
  bodyBtn.textContent = noteBlock.content;
  bodyBtn.addEventListener('click', () => {
    openStandaloneNoteModal(noteBlock.id);
  });

  card.append(head, bodyBtn);
  return card;
}

function buildCategoryCard(category, stats) {
  const tagMeta = getTagMeta(category.tag);
  const isExpanded = expandedCategories.has(category.id);
  const showTagPicker =
    category.tag === null || openTagPickers.has(category.id);
  const catStat = stats.byCategory[category.id] || { total: 0, completed: 0 };

  const card = document.createElement('article');
  card.className = 'category-card block-card';
  if (isExpanded) card.classList.add('is-expanded');
  card.dataset.blockId = category.id;
  card.dataset.categoryId = category.id;

  const headerWrap = document.createElement('div');
  headerWrap.className = 'category-header-wrap';

  const header = document.createElement('div');
  header.className = 'category-header';

  const handle = buildDragHandle();

  const dot = document.createElement('span');
  dot.className = 'tag-dot';
  dot.style.background = tagMeta ? tagMeta.dot : 'var(--text-muted)';

  const titleInput = document.createElement('input');
  titleInput.type = 'text';
  titleInput.className = 'category-title-input';
  titleInput.value = category.name;
  titleInput.placeholder = 'Kategori adı';
  titleInput.setAttribute('aria-label', 'Kategori adı');
  titleInput.addEventListener('input', (e) => {
    commitState(updateCategoryName(state, category.id, e.target.value));
    renderCategoryPills(getDayStats(state, selectedDateKey));
  });

  const tagChip = document.createElement('button');
  tagChip.type = 'button';
  tagChip.className = 'tag-chip-btn';
  if (!tagMeta) tagChip.classList.add('is-unset');
  tagChip.innerHTML = `${icons.tag(16)}<span>${tagMeta ? tagMeta.label : 'Etiket seç'}</span>`;
  tagChip.addEventListener('click', () => {
    if (openTagPickers.has(category.id)) {
      openTagPickers.delete(category.id);
    } else {
      openTagPickers.add(category.id);
      expandedCategories.add(category.id);
    }
    renderAll();
  });

  const isComplete = catStat.total > 0 && catStat.completed === catStat.total;
  const countEl = document.createElement('span');
  countEl.className = 'category-count tabular';
  if (isComplete) countEl.classList.add('is-complete');
  countEl.textContent = `${catStat.completed}/${catStat.total}`;

  const chevronBtn = document.createElement('button');
  chevronBtn.type = 'button';
  chevronBtn.className = 'chevron-btn';
  chevronBtn.setAttribute('aria-expanded', String(isExpanded));
  chevronBtn.setAttribute('aria-label', 'Kategoriyi aç veya kapat');
  chevronBtn.innerHTML = icons.chevronDown(16);
  chevronBtn.addEventListener('click', () => {
    toggleCategoryExpand(category.id);
  });

  headerWrap.addEventListener('click', (e) => {
    if (e.target.closest('input, button')) return;
    toggleCategoryExpand(category.id);
  });

  header.append(handle, dot, titleInput, tagChip, countEl, chevronBtn);

  const meter = document.createElement('div');
  meter.className = 'category-meter';
  const meterFill = document.createElement('div');
  meterFill.className = 'category-meter-fill';
  const catRatio = catStat.total > 0 ? catStat.completed / catStat.total : 0;
  meterFill.style.transform = `scaleX(${catRatio})`;
  meter.appendChild(meterFill);

  headerWrap.appendChild(header);
  if (typeof category.subtitle === 'string' && category.subtitle.trim().length > 0) {
    const metaEl = document.createElement('p');
    metaEl.className = 'category-meta';
    metaEl.textContent = category.subtitle;
    headerWrap.appendChild(metaEl);
  }
  headerWrap.appendChild(meter);

  const bodyWrap = document.createElement('div');
  bodyWrap.className = 'category-body-wrap';

  const bodyInner = document.createElement('div');
  bodyInner.className = 'category-body-inner';

  const body = document.createElement('div');
  body.className = 'category-body';

  if (showTagPicker) {
    body.appendChild(buildTagPicker(category));
  }

  const itemsList = document.createElement('div');
  itemsList.className = 'items-list';
  for (const item of category.items) {
    itemsList.appendChild(buildItemRow(category, item, tagMeta));
  }
  if (category.items.length > 0) {
    body.appendChild(itemsList);
  }

  const footer = document.createElement('div');
  footer.className = 'category-footer';

  const addItemBtn = document.createElement('button');
  addItemBtn.type = 'button';
  addItemBtn.className = 'add-item-btn';
  const addLabel = tagMeta?.mode === 'exercise' ? 'Egzersiz ekle' : 'Madde ekle';
  addItemBtn.innerHTML = `${icons.plus(16)}<span>${addLabel}</span>`;
  addItemBtn.addEventListener('click', () => {
    const result = addItem(state, category.id);
    commitState(result.state);
    expandedCategories.add(category.id);
    renderAll();
    if (result.itemId) {
      const input = categoriesListEl.querySelector(
        `[data-item-id="${result.itemId}"] .item-name-input`
      );
      input?.focus();
    }
  });

  const deleteCatBtn = document.createElement('button');
  deleteCatBtn.type = 'button';
  deleteCatBtn.className = 'delete-cat-btn';
  deleteCatBtn.innerHTML = `${icons.trash(16)}<span>Sil</span>`;
  deleteCatBtn.addEventListener('click', () => {
    const hasContent =
      category.name.trim().length > 0 || category.items.length > 0;
    const shouldConfirm = state.settings?.confirmDelete ?? true;
    if (
      shouldConfirm &&
      hasContent &&
      !window.confirm(
        `"${category.name.trim() || 'Bu kategori'}" ve içindeki maddeler silinsin mi?`
      )
    ) {
      return;
    }
    expandedCategories.delete(category.id);
    openTagPickers.delete(category.id);
    commitState(deleteCategory(state, category.id));
    renderAll();
  });

  footer.append(addItemBtn, deleteCatBtn);
  body.appendChild(footer);

  bodyInner.appendChild(body);
  bodyWrap.appendChild(bodyInner);
  card.append(headerWrap, bodyWrap);
  return card;
}

function renderCategories(stats) {
  categoriesListEl.innerHTML = '';
  const visibleBlocks = state.categories.filter((b) =>
    isBlockVisibleOnDate(b, selectedDateKey)
  );
  emptyStateEl.classList.toggle('hidden', visibleBlocks.length > 0);

  for (const block of visibleBlocks) {
    if (block.kind === 'note') {
      categoriesListEl.appendChild(buildNoteCard(block));
    } else {
      categoriesListEl.appendChild(buildCategoryCard(block, stats));
    }
  }
}

function toggleCategoryExpand(categoryId) {
  if (expandedCategories.has(categoryId)) {
    expandedCategories.delete(categoryId);
  } else {
    expandedCategories.add(categoryId);
  }
  const card = categoriesListEl.querySelector(
    `[data-category-id="${categoryId}"]`
  );
  if (card) {
    const isExpanded = expandedCategories.has(categoryId);
    card.classList.toggle('is-expanded', isExpanded);
    const chevron = card.querySelector('.chevron-btn');
    chevron?.setAttribute('aria-expanded', String(isExpanded));
  } else {
    renderAll();
  }
}

function renderAll() {
  applySettingsToDom(state.settings);
  renderHeaderMeta();
  renderWeekStrip();
  const stats = renderProgress();
  renderCategories(stats);
}

function selectDate(dateKey, direction = 0) {
  if (dateKey === selectedDateKey) return;
  selectedDateKey = dateKey;
  calendarCursor = parseDateKey(dateKey);
  closeActiveSwipeRow = null;

  const expandMode = state.settings?.initialExpand || 'first';
  if (expandMode !== 'none') {
    const visibleCats = state.categories.filter(
      (b) => b.kind !== 'note' && isBlockVisibleOnDate(b, dateKey)
    );
    const hasExpandedVisible = visibleCats.some((c) => expandedCategories.has(c.id));
    if (!hasExpandedVisible && visibleCats.length > 0) {
      if (expandMode === 'all') {
        for (const c of visibleCats) expandedCategories.add(c.id);
      } else {
        expandedCategories.add(visibleCats[0].id);
      }
    }
  }

  renderAll();

  if (direction !== 0 && !prefersReducedMotion()) {
    const cls = direction > 0 ? 'slide-from-right' : 'slide-from-left';
    categoriesListEl.classList.remove('slide-from-right', 'slide-from-left');
    void categoriesListEl.offsetWidth;
    categoriesListEl.classList.add(cls);
  }
  if (direction !== 0) haptic(6);
}

function setFabMenu(open) {
  fabMenuOpen = open;
  fabMenuEl.classList.toggle('hidden', !open);
  btnFabEl.setAttribute('aria-expanded', String(open));
}

// Item Note dialog logic
function openNoteModal(categoryId, itemId) {
  const cat = state.categories.find((c) => c.id === categoryId);
  const item = cat?.items?.find((it) => it.id === itemId);
  if (!item) return;

  activeNoteTarget = { categoryId, itemId };
  noteDialogSubtitleEl.textContent = item.name.trim() || 'İsimsiz madde';
  noteTextareaEl.value = item.note;
  noteDialogEl.showModal();
  noteTextareaEl.focus();
}

function closeNoteModal() {
  activeNoteTarget = null;
  closeSheet(noteDialogEl);
}

noteFormEl.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!activeNoteTarget) {
    closeNoteModal();
    return;
  }
  commitState(
    updateItem(state, activeNoteTarget.categoryId, activeNoteTarget.itemId, {
      note: noteTextareaEl.value,
    })
  );
  closeNoteModal();
  renderAll();
});

noteTextareaEl.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
    e.preventDefault();
    noteFormEl.requestSubmit();
  }
});

btnNoteCloseEl.addEventListener('click', closeNoteModal);
btnNoteCancelEl.addEventListener('click', closeNoteModal);

// Standalone Note dialog logic
function syncStandaloneNoteScopeUI() {
  const buttons = standaloneNoteScopeEl.querySelectorAll('.seg-btn');
  for (const btn of buttons) {
    const active = btn.dataset.scope === standaloneNoteScope;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
  }
}

function openStandaloneNoteModal(noteId = null) {
  activeStandaloneNoteId = noteId;
  if (noteId) {
    const existing = state.categories.find(
      (b) => b.id === noteId && b.kind === 'note'
    );
    if (!existing) return;
    standaloneNoteDialogTitleEl.textContent = 'Notu düzenle';
    btnStandaloneNoteSubmitEl.textContent = 'Kaydet';
    standaloneNoteTitleEl.value = existing.title;
    standaloneNoteContentEl.value = existing.content;
    standaloneNoteScope = existing.scope === 'daily' ? 'daily' : 'global';
  } else {
    standaloneNoteDialogTitleEl.textContent = 'Yeni not';
    btnStandaloneNoteSubmitEl.textContent = 'Ekle';
    standaloneNoteTitleEl.value = '';
    standaloneNoteContentEl.value = '';
    standaloneNoteScope = 'global';
  }
  syncStandaloneNoteScopeUI();
  standaloneNoteDialogEl.showModal();
  standaloneNoteContentEl.focus();
}

function closeStandaloneNoteModal() {
  activeStandaloneNoteId = null;
  closeSheet(standaloneNoteDialogEl);
}

standaloneNoteScopeEl.addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  standaloneNoteScope = btn.dataset.scope === 'daily' ? 'daily' : 'global';
  syncStandaloneNoteScopeUI();
});

standaloneNoteFormEl.addEventListener('submit', (e) => {
  e.preventDefault();
  const content = standaloneNoteContentEl.value.trim();
  if (!content) {
    standaloneNoteContentEl.focus();
    return;
  }
  const title = standaloneNoteTitleEl.value.trim();
  let targetId = activeStandaloneNoteId;

  if (activeStandaloneNoteId) {
    commitState(
      updateNoteBlock(state, activeStandaloneNoteId, {
        title,
        content,
        scope: standaloneNoteScope,
        dateKey: standaloneNoteScope === 'daily' ? selectedDateKey : null,
      })
    );
  } else {
    const added = addNoteBlock(state, {
      title,
      content,
      scope: standaloneNoteScope,
      dateKey: standaloneNoteScope === 'daily' ? selectedDateKey : null,
    });
    commitState(added.state);
    targetId = added.noteId;
  }

  closeStandaloneNoteModal();
  renderAll();
  if (targetId) {
    const card = categoriesListEl.querySelector(
      `[data-block-id="${targetId}"]`
    );
    card?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
});

standaloneNoteContentEl.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
    e.preventDefault();
    standaloneNoteFormEl.requestSubmit();
  }
});

btnStandaloneNoteCloseEl.addEventListener('click', closeStandaloneNoteModal);
btnStandaloneNoteCancelEl.addEventListener('click', closeStandaloneNoteModal);

// Calendar modal logic
function renderCalendarGrid() {
  const year = calendarCursor.getFullYear();
  const monthIndex = calendarCursor.getMonth();
  calendarTitleEl.textContent = `${MONTHS_TR[monthIndex]} ${year}`;

  const weekStart = state.settings?.weekStart || 'monday';
  const cells = getMonthGrid(year, monthIndex, weekStart);
  calendarGridEl.innerHTML = '';

  for (const cell of cells) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cal-day';
    if (!cell.inMonth) btn.classList.add('is-outside');
    if (cell.dateKey === selectedDateKey) btn.classList.add('is-selected');
    if (cell.dateKey === todayKey) btn.classList.add('is-today');
    if (cell.dateKey === state.startDate) btn.classList.add('is-start');
    if (hasActivityOnDate(state, cell.dateKey)) btn.classList.add('has-activity');
    btn.setAttribute('aria-label', formatTurkishDate(cell.dateKey));

    const num = document.createElement('span');
    num.textContent = String(cell.day);

    const dot = document.createElement('span');
    dot.className = 'cal-day-dot';

    btn.append(num, dot);
    btn.addEventListener('click', () => {
      selectDate(cell.dateKey);
      closeSheet(calendarDialogEl);
    });

    calendarGridEl.appendChild(btn);
  }
}

function openCalendarModal() {
  calendarCursor = parseDateKey(selectedDateKey);
  renderCalendarGrid();
  calendarDialogEl.showModal();
}

btnCalendarEl.addEventListener('click', openCalendarModal);
btnDateTriggerEl.addEventListener('click', openCalendarModal);
btnPrevDayEl.addEventListener('click', () => {
  selectDate(addDays(selectedDateKey, -1), -1);
});
btnNextDayEl.addEventListener('click', () => {
  selectDate(addDays(selectedDateKey, 1), 1);
});

btnCalendarCloseEl.addEventListener('click', () => closeSheet(calendarDialogEl));
btnPrevMonthEl.addEventListener('click', () => {
  calendarCursor = new Date(
    calendarCursor.getFullYear(),
    calendarCursor.getMonth() - 1,
    1
  );
  renderCalendarGrid();
});
btnNextMonthEl.addEventListener('click', () => {
  calendarCursor = new Date(
    calendarCursor.getFullYear(),
    calendarCursor.getMonth() + 1,
    1
  );
  renderCalendarGrid();
});
btnJumpStartEl.addEventListener('click', () => {
  selectDate(state.startDate);
  closeSheet(calendarDialogEl);
});
btnJumpTodayEl.addEventListener('click', () => {
  selectDate(todayKey);
  closeSheet(calendarDialogEl);
});

// Settings modal logic
function setSwitchValue(el, value) {
  el.setAttribute('aria-checked', String(Boolean(value)));
}

function setSegmentedValue(container, value) {
  const buttons = container.querySelectorAll('.seg-btn');
  for (const btn of buttons) {
    const active = btn.dataset.value === String(value);
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
  }
}

function renderSettingsThemesAndAccents() {
  const cfg = state.settings;

  settingsThemesEl.innerHTML = '';
  for (const t of THEMES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'theme-card-btn';
    if (cfg.theme === t.id) btn.classList.add('is-active');

    const swatch = document.createElement('span');
    swatch.className = 'theme-swatch';
    swatch.style.background = t.bg;

    const dot = document.createElement('span');
    dot.className = 'theme-swatch-dot';
    dot.style.background = t.accent;
    swatch.appendChild(dot);

    const label = document.createElement('span');
    label.textContent = t.label;

    btn.append(swatch, label);
    btn.addEventListener('click', () => {
      patchSetting({ theme: t.id });
    });
    settingsThemesEl.appendChild(btn);
  }

  settingsAccentsEl.innerHTML = '';
  for (const a of ACCENTS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'accent-chip';
    if (cfg.accent === a.id) btn.classList.add('is-active');

    const dot = document.createElement('span');
    dot.className = 'accent-dot';
    const activeTheme = THEMES.find((t) => t.id === cfg.theme) || THEMES[0];
    dot.style.background = a.color || activeTheme.accent;

    const label = document.createElement('span');
    label.textContent = a.label;

    btn.append(dot, label);
    btn.addEventListener('click', () => {
      patchSetting({ accent: a.id });
    });
    settingsAccentsEl.appendChild(btn);
  }
}

function syncSettingsUI() {
  const cfg = state.settings;
  renderSettingsThemesAndAccents();
  setSwitchValue(setAmbientGlowEl, cfg.ambientGlow);
  setSegmentedValue(setRadiusEl, cfg.radius);
  setSegmentedValue(setDensityEl, cfg.density);
  setSegmentedValue(setFontSizeEl, cfg.fontSize);

  setSwitchValue(setShowScoreEl, cfg.showScore);
  setSwitchValue(setShowPillsEl, cfg.showCategoryPills);
  setSwitchValue(setShowWeekEl, cfg.showWeekStrip);
  setSwitchValue(setShowMetersEl, cfg.showCardMeters);
  setSegmentedValue(setNotePreviewEl, cfg.notePreviewLines);

  setSegmentedValue(setInitialExpandEl, cfg.initialExpand);
  setSegmentedValue(setWeekStartEl, cfg.weekStart);
  setDefaultSetsEl.value = String(cfg.defaultSportSets);
  setDefaultRepsEl.value = String(cfg.defaultSportReps);
  setDefaultMinutesEl.value = String(cfg.defaultFocusMinutes);
  setSwitchValue(setDragEnabledEl, cfg.dragEnabled);
  setSwitchValue(setConfirmDeleteEl, cfg.confirmDelete);
  setSwitchValue(setReducedMotionEl, cfg.reducedMotion);
  setSwitchValue(setReminderEnabledEl, cfg.reminderEnabled);
  setSegmentedValue(setReminderModeEl, cfg.reminderMode);
  reminderTimeRowEl.classList.toggle('hidden', cfg.reminderMode === 'workout');
  reminderScheduleSummaryEl.classList.toggle('hidden', cfg.reminderMode !== 'workout');
  if (cfg.reminderMode === 'workout') {
    const todaySessions = getScheduledSessionsForDate(state, todayKey);
    const todayTimes = todaySessions.map((s) => s.startTime).join(', ');
    reminderScheduleSummaryEl.textContent = todayTimes
      ? `Bugün: ${todayTimes} · Program: 10:00, 11:00 (Paz), 13:30 (Çar), 17:30`
      : 'Program saatleri: 10:00, 11:00 (Paz), 13:30 (Çar), 17:30';
  }
  downloadIcsLabelEl.textContent =
    cfg.reminderMode === 'workout'
      ? 'Antrenman takvimi (.ics)'
      : 'iPhone Takvim (.ics)';
  setReminderTimeEl.value = cfg.reminderTime;

  setStartDateEl.value = state.startDate;
}

function patchSetting(patch) {
  commitState(updateSettings(state, patch));
  syncSettingsUI();
  renderAll();
}

function switchSettingsTab(tabName) {
  activeSettingsTab = tabName;
  const tabs = settingsDialogEl.querySelectorAll('.settings-tab');
  for (const tab of tabs) {
    const active = tab.dataset.tab === tabName;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
  }
  const panels = settingsDialogEl.querySelectorAll('.settings-panel');
  for (const panel of panels) {
    panel.classList.toggle('hidden', panel.dataset.panel !== tabName);
  }
}

function bindSwitch(el, key) {
  el.addEventListener('click', () => {
    patchSetting({ [key]: !state.settings[key] });
  });
}

function bindSegmented(el, key) {
  el.addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (!btn || !btn.dataset.value) return;
    patchSetting({ [key]: btn.dataset.value });
  });
}

function initSettingsEvents() {
  const tabs = settingsDialogEl.querySelectorAll('.settings-tab');
  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      switchSettingsTab(tab.dataset.tab);
    });
  }

  bindSwitch(setAmbientGlowEl, 'ambientGlow');
  bindSegmented(setRadiusEl, 'radius');
  bindSegmented(setDensityEl, 'density');
  bindSegmented(setFontSizeEl, 'fontSize');

  bindSwitch(setShowScoreEl, 'showScore');
  bindSwitch(setShowPillsEl, 'showCategoryPills');
  bindSwitch(setShowWeekEl, 'showWeekStrip');
  bindSwitch(setShowMetersEl, 'showCardMeters');
  bindSegmented(setNotePreviewEl, 'notePreviewLines');

  bindSegmented(setInitialExpandEl, 'initialExpand');
  bindSegmented(setWeekStartEl, 'weekStart');
  bindSwitch(setDragEnabledEl, 'dragEnabled');
  bindSwitch(setConfirmDeleteEl, 'confirmDelete');
  bindSwitch(setReducedMotionEl, 'reducedMotion');
  bindSegmented(setReminderModeEl, 'reminderMode');

  setReminderEnabledEl.addEventListener('click', async () => {
    const nextEnabled = !state.settings.reminderEnabled;
    if (!nextEnabled) {
      patchSetting({ reminderEnabled: false });
      reminderStatusEl.textContent = 'Günlük hatırlatma kapatıldı';
      return;
    }

    if (!('Notification' in window)) {
      patchSetting({ reminderEnabled: true });
      reminderStatusEl.textContent =
        'Bu tarayıcıda bildirim yok — iPhone Takvim (.ics) kullanabilirsin';
      return;
    }

    let perm = Notification.permission;
    if (perm === 'default') {
      try {
        perm = await Notification.requestPermission();
      } catch {
        perm = Notification.permission;
      }
    }

    if (perm === 'granted') {
      patchSetting({ reminderEnabled: true });
      reminderStatusEl.textContent =
        'Bildirim izni aktif — saat geldiğinde uyarılacak';
    } else {
      patchSetting({ reminderEnabled: false });
      reminderStatusEl.textContent =
        'iPhone bildirimleri için Ana Ekrana Ekle yap veya .ics alarm ekle';
    }
  });

  setReminderTimeEl.addEventListener('change', (e) => {
    if (!e.target.value) return;
    patchSetting({ reminderTime: e.target.value });
    reminderStatusEl.textContent = `Saat ${e.target.value} olarak ayarlandı`;
  });

  btnTestNotificationEl.addEventListener('click', async () => {
    let title = 'dailydoings';
    let body = 'Günlük rutinlerini kontrol etme zamanı';
    if (state.settings?.reminderMode === 'workout') {
      const todaySessions = getScheduledSessionsForDate(state, todayKey);
      const nextSessions =
        todaySessions.length > 0
          ? todaySessions
          : getScheduledSessionsForDate(state, addDays(todayKey, 1));
      const preview = nextSessions[0];
      if (preview) {
        title = `${preview.startTime} · ${preview.title}`;
        body = `${preview.totalItems} hareket (${preview.durationMinutes} dk): ${preview.itemNames.slice(0, 4).join(', ')}`;
      }
    }
    const ok = await sendAppNotification(title, body, 'dailydoings-test');
    reminderStatusEl.textContent = ok
      ? 'Test bildirimi gönderildi'
      : 'Bildirim izni yok — iPhone için Ana Ekrana Ekle veya .ics kullan';
  });

  btnDownloadIcsEl.addEventListener('click', () => {
    const isWorkout = state.settings?.reminderMode === 'workout';
    let icsContent;
    let fileName;
    let statusMsg;

    if (isWorkout) {
      const result = buildWorkoutScheduleIcs(state, {
        url: 'https://abb248.github.io/dailydoings/',
        fallbackTime: state.settings.reminderTime,
        fallbackStartDateKey: todayKey,
      });
      icsContent = result.ics;
      fileName = 'dailydoings-antrenman-alarmlari.ics';
      statusMsg = `${result.eventCount} antrenman alarmı indirildi — açıp Hepsini Ekle de`;
    } else {
      icsContent = buildReminderIcs({
        time: state.settings.reminderTime,
        url: 'https://abb248.github.io/dailydoings/',
        startDateKey: todayKey,
      });
      fileName = 'dailydoings-hatirlatici.ics';
      statusMsg = 'Takvim dosyası indirildi — açıp Ekle diyerek günlük alarm kur';
    }

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
    reminderStatusEl.textContent = statusMsg;
  });

  setDefaultSetsEl.addEventListener('input', (e) => {
    patchSetting({ defaultSportSets: e.target.value });
  });
  setDefaultRepsEl.addEventListener('input', (e) => {
    patchSetting({ defaultSportReps: e.target.value });
  });
  setDefaultMinutesEl.addEventListener('input', (e) => {
    patchSetting({ defaultFocusMinutes: e.target.value });
  });

  setStartDateEl.addEventListener('change', (e) => {
    if (!e.target.value) return;
    commitState(setStartDate(state, e.target.value));
    renderHeaderMeta();
  });

  btnResetSettingsEl.addEventListener('click', () => {
    if (!window.confirm('Tüm görünüm ve davranış ayarları varsayılana döndürülsün mü?')) {
      return;
    }
    commitState(resetSettings(state));
    syncSettingsUI();
    renderAll();
    backupStatusEl.textContent = 'Ayarlar varsayılana sıfırlandı';
  });
}

async function sendAppNotification(title, body, tag = 'dailydoings-daily') {
  if (!('Notification' in window)) return false;
  let perm = Notification.permission;
  if (perm === 'default') {
    try {
      perm = await Notification.requestPermission();
    } catch {
      return false;
    }
  }
  if (perm !== 'granted') return false;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: './icons/icon-192.png',
          badge: './icons/icon-192.png',
          tag,
        });
        return true;
      }
    }
    new Notification(title, { body, icon: './icons/icon-192.png' });
    return true;
  } catch {
    return false;
  }
}

async function checkDailyReminder() {
  const now = new Date();
  if (state.settings?.reminderMode === 'workout') {
    const dueList = getDueWorkoutReminders(state, now);
    if (dueList.length === 0) return;

    const newlySent = [];
    for (const due of dueList) {
      const sent = await sendAppNotification(
        due.title,
        due.body,
        `dailydoings-${due.key}`
      );
      if (sent) newlySent.push(due.key);
    }

    if (newlySent.length > 0) {
      const existing = Array.isArray(state.settings.sentReminderKeys)
        ? state.settings.sentReminderKeys
        : [];
      commitState(
        updateSettings(state, {
          sentReminderKeys: [...existing, ...newlySent],
        })
      );
    }
    return;
  }

  if (!shouldTriggerReminder(state, now)) return;
  const stats = getDayStats(state, toDateKey(now));
  const remaining = stats.total - stats.completed;
  const sent = await sendAppNotification(
    'dailydoings',
    `Bugün ${remaining} tamamlanmamış madde kaldı`
  );
  if (sent) {
    commitState(updateSettings(state, { lastReminderDate: toDateKey(now) }));
  }
}

btnBackupEl.addEventListener('click', () => {
  backupStatusEl.textContent = '';
  reminderStatusEl.textContent = '';
  switchSettingsTab(activeSettingsTab);
  syncSettingsUI();
  settingsDialogEl.showModal();
});
btnSettingsCloseEl.addEventListener('click', () => closeSheet(settingsDialogEl));

btnExportJsonEl.addEventListener('click', () => {
  const blob = new Blob([exportStateJson(state)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `dailydoings-yedek-${todayKey}.json`;
  link.click();
  URL.revokeObjectURL(url);
  backupStatusEl.textContent = 'Yedek indirildi';
});

inputImportJsonEl.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const imported = importStateJson(text, todayKey);
    commitState(imported);
    expandedCategories.clear();
    for (const id of computeInitialExpanded(state)) {
      expandedCategories.add(id);
    }
    openTagPickers.clear();
    syncSettingsUI();
    renderAll();
    backupStatusEl.textContent = 'Yedek geri yüklendi';
  } catch (err) {
    backupStatusEl.textContent = err.message || 'Yedek yüklenemedi';
  } finally {
    inputImportJsonEl.value = '';
  }
});

// Header navigation & FAB events
btnTodayEl.addEventListener('click', () => selectDate(todayKey));
btnPrevWeekEl.addEventListener('click', () => {
  selectDate(addDays(selectedDateKey, -7));
});
btnNextWeekEl.addEventListener('click', () => {
  selectDate(addDays(selectedDateKey, 7));
});

btnFabEl.addEventListener('click', (e) => {
  e.stopPropagation();
  setFabMenu(!fabMenuOpen);
});

function getTagHint(tagId) {
  if (tagId === 'spor') return 'Set × tekrar ile takip edilir (3 × 5)';
  if (tagId === 'beslenme') return 'Günlük sayaç (− 0 +) ile takip edilir';
  if (tagId === 'odak') return 'Süre (dk) ile takip edilir';
  return 'Sade yapıldı / yapılmadı tiki ile takip edilir';
}

function syncCategoryModalForTag() {
  const tagMeta = getTagMeta(modalSelectedTag);
  const buttons = catTagOptionsEl.querySelectorAll('.tag-option-btn');
  for (const btn of buttons) {
    const isActive = btn.dataset.tagId === modalSelectedTag;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-checked', String(isActive));
  }

  catTagHintEl.textContent = getTagHint(modalSelectedTag);
  catFirstItemLabelEl.textContent =
    modalSelectedTag === 'spor'
      ? 'İlk egzersiz (opsiyonel)'
      : 'İlk madde (opsiyonel)';
  catFirstItemNameEl.placeholder =
    tagMeta?.defaultItemPlaceholder || 'Madde adı';

  catSportFieldsEl.classList.toggle('hidden', modalSelectedTag !== 'spor');
  catFocusFieldsEl.classList.toggle('hidden', modalSelectedTag !== 'odak');
}

function openCategoryModal() {
  const cfg = state.settings;
  modalSelectedTag = 'genel';
  catNameInputEl.value = '';
  catFirstItemNameEl.value = '';
  catFirstSetsEl.value = String(cfg.defaultSportSets);
  catFirstRepsEl.value = String(cfg.defaultSportReps);
  catFirstMinutesEl.value = String(cfg.defaultFocusMinutes);
  catFirstNoteEl.value = '';

  catTagOptionsEl.innerHTML = '';
  for (const tag of TAGS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tag-option-btn';
    btn.dataset.tagId = tag.id;
    btn.setAttribute('role', 'radio');

    const dot = document.createElement('span');
    dot.className = 'tag-dot';
    dot.style.background = tag.dot;

    const label = document.createElement('span');
    label.textContent = tag.label;

    btn.append(dot, label);
    btn.addEventListener('click', () => {
      modalSelectedTag = tag.id;
      syncCategoryModalForTag();
    });
    catTagOptionsEl.appendChild(btn);
  }

  syncCategoryModalForTag();
  categoryDialogEl.showModal();
  catNameInputEl.focus();
}

function closeCategoryModal() {
  closeSheet(categoryDialogEl);
}

categoryFormEl.addEventListener('submit', (e) => {
  e.preventDefault();
  const cleanName = catNameInputEl.value.trim();
  if (!cleanName) {
    catNameInputEl.focus();
    return;
  }

  const result = createCategoryWithOptions(state, {
    name: cleanName,
    tag: modalSelectedTag,
    firstItem: {
      name: catFirstItemNameEl.value,
      note: catFirstNoteEl.value,
      sets: catFirstSetsEl.value,
      reps: catFirstRepsEl.value,
      minutes: catFirstMinutesEl.value,
    },
  });

  commitState(result.state);
  expandedCategories.add(result.categoryId);
  closeCategoryModal();
  renderAll();

  const card = categoriesListEl.querySelector(
    `[data-block-id="${result.categoryId}"]`
  );
  card?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

btnCategoryCloseEl.addEventListener('click', closeCategoryModal);
btnCategoryCancelEl.addEventListener('click', closeCategoryModal);

btnAddCategoryEl.addEventListener('click', () => {
  setFabMenu(false);
  openCategoryModal();
});

btnAddNoteBlockEl.addEventListener('click', () => {
  setFabMenu(false);
  openStandaloneNoteModal(null);
});

document.addEventListener('click', (e) => {
  if (!fabMenuOpen) return;
  if (!e.target.closest('.fab-layer')) {
    setFabMenu(false);
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && fabMenuOpen) {
    setFabMenu(false);
  }
});

// Backdrop click & pull-down sheet dismiss for native dialogs
for (const dialog of [
  noteDialogEl,
  categoryDialogEl,
  standaloneNoteDialogEl,
  calendarDialogEl,
  settingsDialogEl,
]) {
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) {
      closeSheet(dialog);
    }
  });
  attachSheetDismiss(dialog, {
    onClose: () => closeSheet(dialog),
  });
}

// Horizontal swipe anywhere on app canvas switches previous/next day
attachHorizontalDaySwipe(appShellEl, {
  onPrevDay: () => selectDate(addDays(selectedDateKey, -1), -1),
  onNextDay: () => selectDate(addDays(selectedDateKey, 1), 1),
  isBlocked: (target) =>
    Boolean(
      document.querySelector('dialog[open]') ||
        target.closest(
          '.drag-handle, .category-pills, .item-swipe-shell, input, textarea, button'
        )
    ),
});

// Keep "today" accurate if app stays open past midnight on phone
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  const freshToday = toDateKey();
  if (freshToday !== todayKey) {
    const wasViewingToday = selectedDateKey === todayKey;
    todayKey = freshToday;
    if (wasViewingToday) selectedDateKey = freshToday;
    renderAll();
  }
  checkDailyReminder();
});

// Attach smooth 60fps FLIP drag-and-drop for categories and standalone notes
attachVerticalDragReorder(categoriesListEl, {
  handleSelector: '.drag-handle',
  itemSelector: '.block-card',
  getItemId: (el) => el.dataset.blockId,
  isEnabled: () => Boolean(state.settings?.dragEnabled),
  onReorder: (orderedIds) => {
    commitState(reorderBlocks(state, orderedIds));
    renderCategoryPills(getDayStats(state, selectedDateKey));
  },
});

// Register offline service worker when served via HTTP/HTTPS
if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

initStaticIcons();
initSettingsEvents();
renderAll();
checkDailyReminder();
window.setInterval(checkDailyReminder, 60000);
