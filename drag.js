/**
 * 60fps Pointer Events + FLIP vertical drag-and-drop reordering.
 * Keeps touch scrolling normal everywhere except the explicit drag handle.
 */
export function attachVerticalDragReorder(
  containerEl,
  { handleSelector, itemSelector, getItemId, onReorder, isEnabled }
) {
  let active = null;

  function prefersReduced() {
    return (
      document.documentElement.dataset.motion === 'reduced' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function getOrderedIds() {
    return Array.from(containerEl.children)
      .map((el) => getItemId(el))
      .filter(Boolean);
  }

  function animateFlip(siblings, beforeTops) {
    if (prefersReduced()) return;
    for (const el of siblings) {
      const before = beforeTops.get(el);
      if (before === undefined) continue;
      const after = el.getBoundingClientRect().top;
      const delta = before - after;
      if (Math.abs(delta) < 1) continue;

      el.style.transition = 'none';
      el.style.transform = `translate3d(0, ${delta}px, 0)`;
      el.getBoundingClientRect(); // force reflow
      el.style.transition = 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)';
      el.style.transform = '';
      el.addEventListener(
        'transitionend',
        () => {
          el.style.transition = '';
        },
        { once: true }
      );
    }
  }

  function cleanup() {
    if (!active) return;
    const { draggedEl, handleEl, pointerId, initialOrder } = active;
    draggedEl.style.transform = '';
    draggedEl.classList.remove('is-dragging');
    containerEl.classList.remove('is-sorting');
    try {
      if (handleEl.hasPointerCapture(pointerId)) {
        handleEl.releasePointerCapture(pointerId);
      }
    } catch {
      // Ignore release errors when pointer already ended.
    }
    active = null;

    const finalOrder = getOrderedIds();
    const changed =
      finalOrder.length === initialOrder.length &&
      finalOrder.some((id, idx) => id !== initialOrder[idx]);
    if (changed) {
      onReorder(finalOrder);
    }
  }

  containerEl.addEventListener('pointerdown', (e) => {
    if (active) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (typeof isEnabled === 'function' && !isEnabled()) return;

    const handleEl = e.target.closest(handleSelector);
    if (!handleEl || !containerEl.contains(handleEl)) return;

    const draggedEl = handleEl.closest(itemSelector);
    if (!draggedEl || draggedEl.parentElement !== containerEl) return;

    e.preventDefault();
    try {
      handleEl.setPointerCapture(e.pointerId);
    } catch {
      // Continue even if synthetic event doesn't support pointer capture.
    }

    active = {
      draggedEl,
      handleEl,
      pointerId: e.pointerId,
      originY: e.clientY,
      initialOrder: getOrderedIds(),
    };

    draggedEl.classList.add('is-dragging');
    containerEl.classList.add('is-sorting');
  });

  containerEl.addEventListener('pointermove', (e) => {
    if (!active || e.pointerId !== active.pointerId) return;
    e.preventDefault();

    const { draggedEl } = active;
    let dy = e.clientY - active.originY;
    draggedEl.style.transform = `translate3d(0, ${dy}px, 0) scale(1.015)`;

    const draggedRect = draggedEl.getBoundingClientRect();
    const draggedMid = draggedRect.top + draggedRect.height / 2;

    const siblings = Array.from(containerEl.children).filter(
      (el) => el !== draggedEl && el.matches(itemSelector)
    );

    let swapTarget = null;
    let insertAfter = false;

    for (const sib of siblings) {
      const sibRect = sib.getBoundingClientRect();
      const sibMid = sibRect.top + sibRect.height / 2;
      const draggedIdx = Array.prototype.indexOf.call(containerEl.children, draggedEl);
      const sibIdx = Array.prototype.indexOf.call(containerEl.children, sib);

      if (sibIdx < draggedIdx && draggedMid < sibMid) {
        swapTarget = sib;
        insertAfter = false;
        break;
      }
      if (sibIdx > draggedIdx && draggedMid > sibMid) {
        swapTarget = sib;
        insertAfter = true;
      }
    }

    if (swapTarget) {
      const beforeTops = new Map();
      for (const sib of siblings) {
        beforeTops.set(sib, sib.getBoundingClientRect().top);
      }
      const beforeDraggedTop = draggedEl.getBoundingClientRect().top;

      if (insertAfter) {
        swapTarget.after(draggedEl);
      } else {
        containerEl.insertBefore(draggedEl, swapTarget);
      }

      const afterDraggedTop = draggedEl.getBoundingClientRect().top;
      const shift = afterDraggedTop - beforeDraggedTop;
      active.originY += shift;
      dy = e.clientY - active.originY;
      draggedEl.style.transform = `translate3d(0, ${dy}px, 0) scale(1.015)`;

      animateFlip(siblings, beforeTops);
    }

    if (e.clientY < 80) {
      window.scrollBy(0, -8);
    } else if (e.clientY > window.innerHeight - 80) {
      window.scrollBy(0, 8);
    }
  });

  containerEl.addEventListener('pointerup', (e) => {
    if (active && e.pointerId === active.pointerId) cleanup();
  });
  containerEl.addEventListener('pointercancel', (e) => {
    if (active && e.pointerId === active.pointerId) cleanup();
  });
}
