// FadeContent's reveal and exit are applied to each complete scrolling chapter.
(() => {
  'use strict';

  const stack = document.querySelector('.portfolio-stack');
  if (!stack) return;

  const chapters = [...stack.querySelectorAll(':scope > .portfolio-stack__cover, :scope > .portfolio-screen')];
  const cover = stack.querySelector('.portfolio-stack__cover');
  const about = document.getElementById('about');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;

  function update() {
    frame = 0;
    const viewport = document.documentElement.clientHeight;
    const bounds = chapters.map(chapter => chapter.getBoundingClientRect());

    chapters.forEach((chapter, index) => {
      const { top, bottom, height } = bounds[index];
      if (chapter === cover || chapter === about) {
        chapter.toggleAttribute('data-covered', bottom <= 0);
      }
      const visible = Math.max(0, Math.min(bottom, viewport) - Math.max(top, 0));
      const ratio = visible / Math.max(1, Math.min(viewport, height));
      const progress = Math.min(1, Math.max(0, (ratio - .035) / .91));
      const opacity = 1 - (1 - progress) ** 2;

      if (motion.matches || opacity === 1) {
        chapter.style.removeProperty('--chapter-opacity');
        chapter.style.removeProperty('--chapter-filter');
        return;
      }
      chapter.style.setProperty('--chapter-opacity', opacity.toFixed(3));
      if (opacity > 0 && opacity < .995) {
        chapter.style.setProperty('--chapter-filter', 'blur(' + ((1 - opacity) * 4).toFixed(2) + 'px)');
      } else {
        chapter.style.removeProperty('--chapter-filter');
      }
    });
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('pageshow', schedule);
  motion.addEventListener('change', schedule);
  update();
})();
