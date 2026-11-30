// The shared highlight keeps each rotating title centered as the words change.
(() => {
  'use strict';

  const measure = document.createElement('canvas').getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const interval = 2500;
  const animateOptions = { duration: 430, easing: 'cubic-bezier(.22, 1, .36, 1)' };

  function alignText(item) {
    if (!measure) return;
    const ink = item.querySelector('.about-title__ink');
    const box = ink.getBoundingClientRect();
    const line = item.getBoundingClientRect();
    const baseline = item.querySelector('.about-title__baseline').getBoundingClientRect().top;
    const parts = [...ink.querySelectorAll('.about-title__run')];

    // Mixed scripts share a visual center even when their glyph heights differ.
    let left = Infinity;
    let right = -Infinity;
    for (const run of parts.length ? parts : [ink]) {
      const style = getComputedStyle(run);
      const position = run.getBoundingClientRect().left - box.left;
      measure.font = [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].join(' ');
      measure.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
      const glyphs = measure.measureText(run.textContent);
      left = Math.min(left, position - glyphs.actualBoundingBoxLeft);
      right = Math.max(right, position + glyphs.actualBoundingBoxRight);
      const inkCenter = baseline + (glyphs.actualBoundingBoxDescent - glyphs.actualBoundingBoxAscent) / 2;
      const blockOffset = line.top + line.height / 2 - inkCenter;
      run.style.setProperty(run === ink ? '--ink-y' : '--run-y', blockOffset + 'px');
    }
    ink.style.setProperty('--ink-x', (box.width - left - right) / 2 + 'px');
  }

  for (const title of document.querySelectorAll('.portfolio-highlight-title')) {
    const section = title.closest('.portfolio-screen');
    const badge = title.querySelector('.about-title__badge');
    const words = [...badge.querySelectorAll('.about-title__word')];
    const prefix = title.querySelector('.about-title__prefix');
    const items = prefix ? [prefix, ...words] : words;
    let current = 0;
    let visible = false;
    let timer = 0;
    let animations = [];

    function resizeBadge() {
      badge.style.inlineSize = words[current].getBoundingClientRect().width + 'px';
    }

    function alignTitle() {
      resizeBadge();
      items.forEach(alignText);
    }

    function running() {
      return visible && !document.hidden && !motion.matches && !section.hasAttribute('data-covered');
    }

    function schedule() {
      clearTimeout(timer);
      if (running()) timer = window.setTimeout(advance, interval);
    }

    function advance() {
      if (!running()) return;
      animations.forEach(animation => animation.cancel());
      const from = words[current];
      current = (current + 1) % words.length;
      const next = words[current];
      const out = from.animate([
        { visibility: 'visible', transform: 'translateY(0)' },
        { visibility: 'visible', transform: 'translateY(-114%)' }
      ], animateOptions);
      const into = next.animate([
        { transform: 'translateY(106%)' },
        { transform: 'translateY(0)' }
      ], animateOptions);
      from.removeAttribute('data-current');
      next.setAttribute('data-current', '');
      animations = [out, into];
      resizeBadge();
      schedule();
    }

    const sizeObserver = new ResizeObserver(alignTitle);
    items.forEach(item => sizeObserver.observe(item));
    document.fonts?.ready.then(alignTitle);
    alignTitle();
    badge.dataset.ready = '';

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.35;
      schedule();
    }, { threshold: 0.35 });
    visibilityObserver.observe(badge);
    const stackObserver = new MutationObserver(schedule);
    stackObserver.observe(section, { attributes: true, attributeFilter: ['data-covered'] });
    document.addEventListener('visibilitychange', schedule);
    motion.addEventListener('change', () => {
      if (motion.matches) animations.forEach(animation => animation.cancel());
      schedule();
    });
  }
})();
