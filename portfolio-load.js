(() => {
  'use strict';

  const cover = document.querySelector('.cover');
  const art = cover.querySelector('.cover-art');

  const loading = cover.querySelector('.cover-loading');
  const status = loading.querySelector('.cover-loading__status');
  const estimate = loading.querySelector('.cover-loading__estimate');
  const retry = loading.querySelector('.cover-loading__retry');
  const shading = cover.querySelector('.cover-shading[data-src]');
  const estimateEnds = performance.now() + 5000;

  function updateEstimate() {
    const seconds = Math.ceil((estimateEnds - performance.now()) / 1000);
    estimate.textContent = seconds > 0 ? '预计还有 ' + seconds + ' 秒' : '请稍候';
  }

  updateEstimate();
  const countdown = setInterval(updateEstimate, 200);

  function showCoverError() {
    clearInterval(countdown);
    loading.dataset.failed = '';
    status.textContent = '封面暂未加载成功';
    estimate.textContent = '';
    retry.hidden = false;
  }

  function finishCoverLoading() {
    if (!art.naturalWidth) {
      showCoverError();
      return;
    }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      clearInterval(countdown);
      loading.hidden = true;
      delete cover.dataset.coverPending;
      if (shading) shading.src = shading.dataset.src;
    }));
  }

  retry.addEventListener('click', () => location.reload());
  if (art.complete) finishCoverLoading();
  else {
    art.addEventListener('load', finishCoverLoading, { once: true });
    art.addEventListener('error', showCoverError, { once: true });
  }

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const loaded = new Map();
  const root = new URL('.', document.currentScript.src);

  function loadScript(path) {
    if (!loaded.has(path)) {
      const promise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = new URL(path, root);
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
      });
      loaded.set(path, promise);
    }
    return loaded.get(path);
  }

  const idle = callback => {
    if ('requestIdleCallback' in window) requestIdleCallback(callback, { timeout: 1400 });
    else setTimeout(callback, 100);
  };

  const sections = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting || entry.intersectionRatio === 0) continue;
      const section = entry.target;
      sections.unobserve(section);
      for (const image of section.querySelectorAll('img[data-src]')) {
        if (image.dataset.srcset) image.srcset = image.dataset.srcset;
        image.src = image.dataset.src;
        delete image.dataset.src;
        delete image.dataset.srcset;
      }
      if (section.id === 'about') {
        idle(() => loadScript('about-gradient-ascii.js?v=2').catch(() => {}));
      } else {
        idle(() => {
          for (const path of ['project-shape-waves.js?v=3', 'project-pixel-cards.js?v=2', 'project-holo-cards.js?v=4']) {
            loadScript(path).catch(() => {});
          }
        });
      }
    }
  }, { rootMargin: '0px 0px -32px 0px' });
  document.querySelectorAll('.portfolio-screen').forEach(section => sections.observe(section));

  const visibleCover = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || entry.intersectionRatio < 0.08) return;
    visibleCover.disconnect();
    art.decode().catch(() => {}).then(() => requestAnimationFrame(() => {
      idle(() => {
        loadScript('cover-neon-logo.js?v=1').catch(() => {}).then(() => loadScript('cover-techtext.js?v=7')).catch(() => {});
        loadScript('cover-neon-glyphs.js?v=10').catch(() => {});
        if (!motion.matches) {
          loadScript('cover-halftone.js?v=5').catch(() => {});
          loadScript('vendor/matter-0.20.0.min.js').then(() => loadScript('cover-falling-text.js?v=2')).catch(() => {});
        }
      });
    }));
  }, { threshold: 0.08 });
  visibleCover.observe(cover);
})();
