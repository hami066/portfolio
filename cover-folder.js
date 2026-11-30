// Hinged flap, draggable cards, and direct navigation from the portfolio folder.
(() => {
  'use strict';

  const folder = document.querySelector('.cover-folder');
  const trigger = folder?.querySelector('.cover-folder__trigger');
  const cards = folder?.querySelector('.cover-folder__cards');
  if (!trigger || !cards) return;
  folder.dataset.hintEnabled = '';

  let drag = null;
  let ignoreClick = null;
  const isOpen = () => folder.hasAttribute('data-open');

  function openFolder(open) {
    if (!open) finishDrag();
    if (open) {
      for (const image of cards.querySelectorAll("img[data-src]")) {
        image.src = image.dataset.src;
        delete image.dataset.src;
      }
    }
    folder.toggleAttribute('data-open', open);
    trigger.setAttribute('aria-expanded', String(open));
    cards.inert = !open;
  }

  function finishDrag() {
    if (!drag) return;
    const { card, link, id, moved } = drag;
    drag = null;
    if (moved) ignoreClick = { link, until: performance.now() + 400 };
    card.removeAttribute('data-dragging');
    card.style.removeProperty('--drift-x');
    card.style.removeProperty('--drift-y');
    if (link.hasPointerCapture(id)) link.releasePointerCapture(id);
  }

  function cardLink(event) {
    return event.target instanceof Element ? event.target.closest('a[href]') : null;
  }

  trigger.addEventListener('click', () => openFolder(!isOpen()));

  cards.addEventListener('click', event => {
    const link = cardLink(event);
    if (link && event.detail > 0 && ignoreClick?.link === link && performance.now() < ignoreClick.until) {
      event.preventDefault();
    }
    ignoreClick = null;
  });
  cards.addEventListener('dragstart', event => event.preventDefault());

  cards.addEventListener('pointerdown', event => {
    const link = cardLink(event);
    if (!link || drag || !isOpen() || event.button !== 0 || !event.isPrimary ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    ignoreClick = null;
    const card = link.closest('li');
    drag = {
      link, card, id: event.pointerId,
      x: event.clientX, y: event.clientY,
      rect: card.getBoundingClientRect(),
      moved: false
    };
    link.setPointerCapture(event.pointerId);
  });

  cards.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const x = event.clientX - drag.x;
    const y = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(x, y) < 6) return;
    const area = folder.getBoundingClientRect();
    const cover = folder.closest('.cover').getBoundingClientRect();
    const clamp = (n, min, max) => Math.min(Math.max(n, min), max);
    drag.moved = true;
    drag.card.dataset.dragging = '';
    drag.card.style.setProperty('--drift-x', clamp(x, Math.min(0, area.left - drag.rect.left), Math.max(0, area.right - drag.rect.right)) + 'px');
    drag.card.style.setProperty('--drift-y', clamp(y, Math.min(0, cover.top + cover.height * .19 - drag.rect.top), Math.max(0, area.bottom - drag.rect.bottom)) + 'px');
  });

  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    cards.addEventListener(name, event => {
      if (drag?.id === event.pointerId) finishDrag();
    });
  }

  document.addEventListener('pointerdown', event => {
    if (isOpen() && !folder.contains(event.target)) openFolder(false);
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !isOpen()) return;
    const hadFocus = folder.contains(document.activeElement);
    openFolder(false);
    if (hadFocus) trigger.focus({ preventScroll: true });
  });

  window.addEventListener('hashchange', () => openFolder(false));
  window.addEventListener('pagehide', () => openFolder(false));
})();
