/**
 * Native iOS touch gestures:
 * 1. Bottom-sheet pull-down to dismiss
 * 2. Horizontal swipe to switch days
 * 3. Item row swipe-left to reveal delete action
 */

export function attachSheetDismiss(dialogEl, { onClose }) {
  const card = dialogEl.querySelector('.modal-card');
  if (!card) return;

  let startY = 0;
  let startX = 0;
  let startTime = 0;
  let currentDy = 0;
  let tracking = false;
  let decided = false;

  function canStartDrag(target) {
    if (target.closest('input, textarea, select, button')) {
      return Boolean(target.closest('.sheet-grabber'));
    }
    const scrollBox = card.querySelector('.settings-body');
    if (scrollBox && scrollBox.contains(target) && scrollBox.scrollTop > 2) {
      return false;
    }
    return true;
  }

  card.addEventListener(
    'touchstart',
    (e) => {
      if (!dialogEl.open || e.touches.length !== 1) return;
      if (!canStartDrag(e.target)) return;
      const touch = e.touches[0];
      startY = touch.clientY;
      startX = touch.clientX;
      startTime = performance.now();
      currentDy = 0;
      tracking = true;
      decided = false;
    },
    { passive: true }
  );

  card.addEventListener(
    'touchmove',
    (e) => {
      if (!tracking || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dy = touch.clientY - startY;
      const dx = touch.clientX - startX;

      if (!decided) {
        if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
        if (Math.abs(dx) > Math.abs(dy) || dy < 0) {
          tracking = false;
          return;
        }
        decided = true;
        card.style.transition = 'none';
      }

      if (dy > 0) {
        e.preventDefault();
        currentDy = dy;
        card.style.transform = `translate3d(0, ${dy}px, 0)`;
      } else {
        currentDy = dy * 0.2;
        card.style.transform = `translate3d(0, ${currentDy}px, 0)`;
      }
    },
    { passive: false }
  );

  function finishDrag() {
    if (!tracking) return;
    tracking = false;
    if (!decided) return;

    const elapsed = Math.max(1, performance.now() - startTime);
    const velocity = currentDy / elapsed;
    const shouldClose = currentDy > 96 || velocity > 0.45;

    if (shouldClose) {
      card.style.transition = '';
      card.style.transform = '';
      onClose();
    } else {
      card.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';
      card.style.transform = 'translate3d(0, 0, 0)';
      card.addEventListener(
        'transitionend',
        () => {
          card.style.transition = '';
          card.style.transform = '';
        },
        { once: true }
      );
    }
  }

  card.addEventListener('touchend', finishDrag, { passive: true });
  card.addEventListener('touchcancel', finishDrag, { passive: true });
}

export function attachHorizontalDaySwipe(
  targetEl,
  { onPrevDay, onNextDay, isBlocked }
) {
  let startX = 0;
  let startY = 0;
  let tracking = false;

  targetEl.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      if (typeof isBlocked === 'function' && isBlocked(e.target)) return;
      const touch = e.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      tracking = true;
    },
    { passive: true }
  );

  targetEl.addEventListener(
    'touchend',
    (e) => {
      if (!tracking || e.changedTouches.length !== 1) return;
      tracking = false;
      const touch = e.changedTouches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;

      if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.6) {
        if (dx > 0) {
          onPrevDay();
        } else {
          onNextDay();
        }
      }
    },
    { passive: true }
  );

  targetEl.addEventListener(
    'touchcancel',
    () => {
      tracking = false;
    },
    { passive: true }
  );
}

export function attachItemSwipeDelete(
  shellEl,
  contentEl,
  { onOpen, onClose }
) {
  let startX = 0;
  let startY = 0;
  let startOffset = 0;
  let currentOffset = 0;
  let tracking = false;
  let horizontalLock = false;
  let isOpen = false;

  function setOffset(x, animate) {
    currentOffset = x;
    contentEl.style.transition = animate ? '' : 'none';
    contentEl.style.transform = x === 0 ? '' : `translate3d(${x}px, 0, 0)`;
  }

  function close() {
    if (!isOpen && currentOffset === 0) return;
    isOpen = false;
    setOffset(0, true);
    onClose?.();
  }

  shellEl.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      if (e.target.closest('input, textarea')) return;
      const touch = e.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      startOffset = isOpen ? -72 : 0;
      currentOffset = startOffset;
      tracking = true;
      horizontalLock = false;
    },
    { passive: true }
  );

  shellEl.addEventListener(
    'touchmove',
    (e) => {
      if (!tracking || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;

      if (!horizontalLock) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) >= Math.abs(dx) * 0.85) {
          tracking = false;
          return;
        }
        horizontalLock = true;
      }

      e.preventDefault();
      const raw = startOffset + dx;
      const clamped = Math.max(-76, Math.min(0, raw));
      setOffset(clamped, false);
    },
    { passive: false }
  );

  function finishSwipe() {
    if (!tracking) return;
    tracking = false;
    if (!horizontalLock) return;

    if (currentOffset <= -40) {
      isOpen = true;
      setOffset(-72, true);
      onOpen?.(close);
    } else {
      close();
    }
  }

  shellEl.addEventListener('touchend', finishSwipe, { passive: true });
  shellEl.addEventListener('touchcancel', finishSwipe, { passive: true });

  return { close };
}
