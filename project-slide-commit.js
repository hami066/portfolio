// SlideCommit's moving capsule, cancellation and end-of-track confirmation.
(() => {
  'use strict';

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const progressDuration = 720;
  const confirmationDuration = 180;
  let openingLink = null;

  function nativeClick(event) {
    return event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
  }

  for (const link of document.querySelectorAll('.slide-commit')) {
    const card = link.closest('.project-card');
    const thumb = link.querySelector('.slide-commit__handle');
    const capsule = link.querySelector('.slide-commit__capsule');
    const travel = () => Math.max(1, link.clientWidth - 2 * capsule.offsetLeft - thumb.offsetWidth);
    let grip = null;
    let suppressClick = false;
    let navigation = 0;
    let progress = null;

    function paint(position) {
      link.style.setProperty('--slide-x', position + 'px');
      link.style.setProperty('--slide-label-opacity', clamp(1 - position / (travel() * .61), 0, 1));
    }

    function confirm() {
      paint(travel());
      link.style.setProperty('--slide-label-opacity', '1');
      link.dataset.committed = '';
      link.removeAttribute('aria-busy');
      navigation = window.setTimeout(() => location.assign(link.href), confirmationDuration);
    }

    function commit(position = 0) {
      if (openingLink) return;
      openingLink = link;
      link.dataset.committing = '';
      link.setAttribute('aria-busy', 'true');
      card.dataset.slideDragging = '';

      const limit = travel();
      if (reduceMotion.matches || position >= limit - 3) {
        confirm();
        return;
      }

      const thumbWidth = thumb.offsetWidth;
      progress = capsule.animate([
        { inlineSize: thumbWidth + position + 'px' },
        { inlineSize: thumbWidth + limit + 'px' },
      ], { duration: progressDuration, fill: 'forwards' });
      progress.onfinish = () => {
        confirm();
        progress.cancel();
        progress = null;
      };
    }

    function release(event, allowCommit) {
      if (!grip || grip.pointerId !== event.pointerId) return;
      const { pointerId, moved, position, limit } = grip;
      grip = null;
      link.removeAttribute('data-dragging');
      card.removeAttribute('data-slide-dragging');
      if (link.hasPointerCapture(pointerId)) link.releasePointerCapture(pointerId);

      suppressClick = moved || !allowCommit;
      if (allowCommit && moved && position >= limit - 3) {
        commit(position);
        return;
      }
      paint(0);
    }

    function move(event) {
      if (!grip || grip.pointerId !== event.pointerId) return;
      const delta = event.clientX - grip.startX;
      const dy = event.clientY - grip.startY;
      if (!grip.moved && Math.max(Math.abs(delta), Math.abs(dy)) < 5) return;
      grip.moved = true;
      grip.position = clamp(grip.startPosition + delta / grip.scale, 0, grip.limit);
      paint(grip.position);
    }

    link.addEventListener('pointerdown', event => {
      if (grip || openingLink || !event.isPrimary || nativeClick(event)) return;
      suppressClick = false;
      const projected = link.getBoundingClientRect().width;
      const limit = travel();
      const position = clamp(capsule.offsetWidth - thumb.offsetWidth, 0, limit);
      grip = {
        pointerId: event.pointerId, startX: event.clientX, startY: event.clientY,
        scale: projected / link.offsetWidth || 1, limit, position, startPosition: position, moved: false,
      };
      link.dataset.dragging = '';
      card.dataset.slideDragging = '';
      paint(position);
      link.setPointerCapture(event.pointerId);
    });
    link.addEventListener('pointermove', move, { passive: true });
    link.addEventListener('pointerup', event => {
      move(event);
      release(event, true);
    });
    link.addEventListener('pointercancel', event => release(event, false));
    link.addEventListener('lostpointercapture', event => release(event, false));
    link.addEventListener('dragstart', event => event.preventDefault());
    link.addEventListener('click', event => {
      if (event.defaultPrevented || nativeClick(event)) return;
      event.preventDefault();
      const wasDrag = event.detail > 0 && suppressClick;
      suppressClick = false;
      if (!wasDrag) commit();
    });
    link.addEventListener('keydown', event => {
      if (event.key === 'Escape' && grip) {
        event.preventDefault();
        release(grip, false);
      }
    });

    window.addEventListener('pageshow', event => {
      if (!event.persisted) return;
      window.clearTimeout(navigation);
      navigation = 0;
      progress?.cancel();
      progress = null;
      if (openingLink === link) openingLink = null;
      grip = null;
      suppressClick = false;
      link.removeAttribute('aria-busy');
      link.removeAttribute('data-committing');
      link.removeAttribute('data-committed');
      link.removeAttribute('data-dragging');
      card.removeAttribute('data-slide-dragging');
      paint(0);
    });
  }
})();