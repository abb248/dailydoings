import { icons } from './icons.js';
import {
  DAYS_SHORT_TR,
  MONTHS_TR,
  TAGS,
  addDays,
  addItem,
  adjustItemCount,
  createCategoryWithOptions,
  deleteCategory,
  deleteItem,
  diffDays,
  exportStateJson,
  formatShortTurkishDate,
  formatTurkishDate,
  getDayStats,
  getItemLog,
  getMonthGrid,
  getTagMeta,
  getWeekDates,
  hasActivityOnDate,
  importStateJson,
  loadState,
  parseDateKey,
  saveState,
  setCategoryTag,
  toDateKey,
  toggleItemDone,
  updateCategoryName,
  updateItem,
} from './store.js';

let todayKey = toDateKey();
let selectedDateKey = todayKey;
let state = loadState(window.localStorage, todayKey);

// UI-only state
const expandedCategories = new Set(
  state.categories.length > 0 ? [state.categories[0].id] : []
);
const openTagPickers = new Set();
let fabMenuOpen = false;
let calendarCursor = parseDateKey(selectedDateKey);
let activeNoteTarget = null; // { categoryId, itemId }
let modalSelectedTag = 'genel';

// DOM refs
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

// Note dialog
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

// Backup dialog
const backupDialogEl = document.getElementById('backup-dialog');
const btnBackupCloseEl = document.getElementById('btn-backup-close');
const btnExportJsonEl = document.getElementById('btn-export-json');
const exportIconEl = document.getElementById('export-icon');
const importIconEl = document.getElementById('import-icon');
const inputImportJsonEl = document.getElementById('input-import-json');
const backupStatusEl = document.getElementById('backup-status');

function initStaticIcons() {
  btnPrevDayEl.innerHTML = icons.chevronLeft(16);
  btnNextDayEl.innerHTML = icons.chevronRight(16);
  todayBtnIconEl.innerHTML = icons.ring(16);
  calendarBtnIconEl.innerHTML = icons.calendar(16);
  btnBackupEl.innerHTML = icons.settings(16);
  btnPrevWeekEl.innerHTML = icons.chevronLeft(16);
  btnNextWeekEl.innerHTML = icons.chevronRight(16);
  addCategoryIconEl.innerHTML = icons.folderPlus(17);
  btnFabEl.innerHTML = icons.plus(22);

  btnNoteCloseEl.innerHTML = icons.x(16);
  btnCategoryCloseEl.innerHTML = icons.x(16);
  btnPrevMonthEl.innerHTML = icons.chevronLeft(16);
  btnNextMonthEl.innerHTML = icons.chevronRight(16);
  btnCalendarCloseEl.innerHTML = icons.x(16);
  btnBackupCloseEl.innerHTML = icons.x(16);
  exportIconEl.innerHTML = icons.download(16);
  importIconEl.innerHTML = icons.upload(16);

  calendarWeekdaysEl.innerHTML = DAYS_SHORT_TR.map(
    (day) => `<span>${day}</span>`
  ).join('');
}

function commitState(nextState) {
  state = nextState;
  saveState(window.localStorage, state);
}

function formatDayCounter(startKey, targetKey) {
  const offset = diffDays(startKey, targetKey);
  if (offset >= 0) return `${offset + 1}. Gün`;
  return `Kuruluş öncesi (${offset})`;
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
  const weekDates = getWeekDates(selectedDateKey);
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
    label.textContent = DAYS_SHORT_TR[idx];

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

function renderProgress() {
  const stats = getDayStats(state, selectedDateKey);
  const score = stats.total > 0 ? Math.round(stats.ratio * 100) : 0;

  scoreValueEl.textContent = String(score);
  scoreArcEl.style.strokeDashoffset = String(
    SCORE_ARC_LENGTH * (1 - stats.ratio)
  );
  scoreTrendEl.classList.toggle('is-muted', score === 0);
  progressReadoutEl.textContent =
    stats.total > 0
      ? `${stats.completed} / ${stats.total} tamamlandı`
      : 'Kategori ekleyerek başla';

  renderCategoryPills(stats);
  return stats;
}

function renderCategoryPills(stats) {
  categoryPillsEl.innerHTML = '';
  for (const category of state.categories) {
    const tagMeta = getTagMeta(category.tag);
    const catStat = stats.byCategory[category.id] || { total: 0, completed: 0 };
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
    label.textContent = category.name.trim() || tagMeta?.label || 'Kategori';

    btn.append(badge, label);
    btn.addEventListener('click', () => {
      expandedCategories.add(category.id);
      renderAll();
      const card = categoriesListEl.querySelector(
        `[data-category-id="${category.id}"]`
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

  const row = document.createElement('div');
  row.className = 'item-row';
  if (log.done) row.classList.add('is-done');
  row.dataset.itemId = item.id;

  const mainRow = document.createElement('div');
  mainRow.className = 'item-main';

  // Check toggle
  const checkBtn = document.createElement('button');
  checkBtn.type = 'button';
  checkBtn.className = 'check-btn';
  checkBtn.setAttribute('aria-pressed', String(log.done));
  checkBtn.setAttribute(
    'aria-label',
    `${item.name || 'Madde'} tamamlandı olarak işaretle`
  );
  checkBtn.innerHTML = icons.check(14);
  checkBtn.addEventListener('click', () => {
    commitState(toggleItemDone(state, selectedDateKey, item.id));
    renderAll();
  });

  // Inline item name input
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

  // Description popup button
  const noteBtn = document.createElement('button');
  noteBtn.type = 'button';
  noteBtn.className = 'note-btn';
  if (item.note.trim().length > 0) noteBtn.classList.add('has-note');
  noteBtn.setAttribute('aria-label', 'Açıklamayı aç');
  noteBtn.title = item.note.trim() ? item.note : 'Açıklama ekle';
  noteBtn.innerHTML = icons.note(15);
  noteBtn.addEventListener('click', () => {
    openNoteModal(category.id, item.id);
  });

  mainRow.append(checkBtn, nameInput, noteBtn);

  if (mode === 'exercise') {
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
    minusBtn.innerHTML = icons.minus(14);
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
    plusBtn.innerHTML = icons.plus(14);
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
  delBtn.innerHTML = icons.x(14);
  delBtn.addEventListener('click', () => {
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

  return row;
}

function renderCategories(stats) {
  categoriesListEl.innerHTML = '';
  const hasCategories = state.categories.length > 0;
  emptyStateEl.classList.toggle('hidden', hasCategories);

  for (const category of state.categories) {
    const tagMeta = getTagMeta(category.tag);
    const isExpanded = expandedCategories.has(category.id);
    const showTagPicker =
      category.tag === null || openTagPickers.has(category.id);
    const catStat = stats.byCategory[category.id] || { total: 0, completed: 0 };

    const card = document.createElement('article');
    card.className = 'category-card';
    if (isExpanded) card.classList.add('is-expanded');
    card.dataset.categoryId = category.id;

    // Header + meter bar
    const headerWrap = document.createElement('div');
    headerWrap.className = 'category-header-wrap';

    const header = document.createElement('div');
    header.className = 'category-header';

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
    });

    const tagChip = document.createElement('button');
    tagChip.type = 'button';
    tagChip.className = 'tag-chip-btn';
    if (!tagMeta) tagChip.classList.add('is-unset');
    tagChip.innerHTML = `${icons.tag(12)}<span>${tagMeta ? tagMeta.label : 'Etiket seç'}</span>`;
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

    header.append(dot, titleInput, tagChip, countEl, chevronBtn);

    const meter = document.createElement('div');
    meter.className = 'category-meter';
    const meterFill = document.createElement('div');
    meterFill.className = 'category-meter-fill';
    const catPct =
      catStat.total > 0
        ? Math.round((catStat.completed / catStat.total) * 100)
        : 0;
    meterFill.style.width = `${catPct}%`;
    meter.appendChild(meterFill);

    headerWrap.append(header, meter);

    // Accordion body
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

    // Category footer
    const footer = document.createElement('div');
    footer.className = 'category-footer';

    const addItemBtn = document.createElement('button');
    addItemBtn.type = 'button';
    addItemBtn.className = 'add-item-btn';
    const addLabel = tagMeta?.mode === 'exercise' ? 'Egzersiz ekle' : 'Madde ekle';
    addItemBtn.innerHTML = `${icons.plus(15)}<span>${addLabel}</span>`;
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
    deleteCatBtn.innerHTML = `${icons.trash(14)}<span>Sil</span>`;
    deleteCatBtn.addEventListener('click', () => {
      const hasContent =
        category.name.trim().length > 0 || category.items.length > 0;
      if (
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
    categoriesListEl.appendChild(card);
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
  renderHeaderMeta();
  renderWeekStrip();
  const stats = renderProgress();
  renderCategories(stats);
}

function selectDate(dateKey) {
  selectedDateKey = dateKey;
  calendarCursor = parseDateKey(dateKey);
  renderAll();
}

function setFabMenu(open) {
  fabMenuOpen = open;
  fabMenuEl.classList.toggle('hidden', !open);
  btnFabEl.setAttribute('aria-expanded', String(open));
}

// Note dialog logic
function openNoteModal(categoryId, itemId) {
  const cat = state.categories.find((c) => c.id === categoryId);
  const item = cat?.items.find((it) => it.id === itemId);
  if (!item) return;

  activeNoteTarget = { categoryId, itemId };
  noteDialogSubtitleEl.textContent = item.name.trim() || 'İsimsiz madde';
  noteTextareaEl.value = item.note;
  noteDialogEl.showModal();
  noteTextareaEl.focus();
}

function closeNoteModal() {
  activeNoteTarget = null;
  if (noteDialogEl.open) noteDialogEl.close();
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

// Calendar modal logic
function renderCalendarGrid() {
  const year = calendarCursor.getFullYear();
  const monthIndex = calendarCursor.getMonth();
  calendarTitleEl.textContent = `${MONTHS_TR[monthIndex]} ${year}`;

  const cells = getMonthGrid(year, monthIndex);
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
      calendarDialogEl.close();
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
  selectDate(addDays(selectedDateKey, -1));
});
btnNextDayEl.addEventListener('click', () => {
  selectDate(addDays(selectedDateKey, 1));
});

btnCalendarCloseEl.addEventListener('click', () => calendarDialogEl.close());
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
  calendarDialogEl.close();
});
btnJumpTodayEl.addEventListener('click', () => {
  selectDate(todayKey);
  calendarDialogEl.close();
});

// Backup modal logic
btnBackupEl.addEventListener('click', () => {
  backupStatusEl.textContent = '';
  backupDialogEl.showModal();
});
btnBackupCloseEl.addEventListener('click', () => backupDialogEl.close());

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
  backupStatusEl.textContent = 'Yedek dosyası indirildi.';
});

inputImportJsonEl.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const imported = importStateJson(text, todayKey);
    commitState(imported);
    expandedCategories.clear();
    if (state.categories[0]) expandedCategories.add(state.categories[0].id);
    openTagPickers.clear();
    renderAll();
    backupStatusEl.textContent = 'Yedek başarıyla geri yüklendi.';
  } catch (err) {
    backupStatusEl.textContent = err.message || 'Yedek yüklenemedi.';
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
  if (tagId === 'spor') return 'Set × tekrar ile takip edilir (örn. 3 × 5).';
  if (tagId === 'beslenme') return 'Günlük sayaç (− 0 +) ile takip edilir.';
  if (tagId === 'odak') return 'Süre (dk) ile takip edilir.';
  return 'Sade yapıldı / yapılmadı tiki ile takip edilir.';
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
  modalSelectedTag = 'genel';
  catNameInputEl.value = '';
  catFirstItemNameEl.value = '';
  catFirstSetsEl.value = '3';
  catFirstRepsEl.value = '5';
  catFirstMinutesEl.value = '30';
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
  if (categoryDialogEl.open) categoryDialogEl.close();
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
    `[data-category-id="${result.categoryId}"]`
  );
  card?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

btnCategoryCloseEl.addEventListener('click', closeCategoryModal);
btnCategoryCancelEl.addEventListener('click', closeCategoryModal);

btnAddCategoryEl.addEventListener('click', () => {
  setFabMenu(false);
  openCategoryModal();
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

// Backdrop click closes native dialogs
for (const dialog of [
  noteDialogEl,
  categoryDialogEl,
  calendarDialogEl,
  backupDialogEl,
]) {
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) {
      dialog.close();
    }
  });
}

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
});

// Register offline service worker when served via HTTP/HTTPS
if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

initStaticIcons();
renderAll();
