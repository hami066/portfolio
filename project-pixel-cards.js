// React Bits PixelCard behavior adapted for the three project posters.
(() => {
  'use strict';

  const cards = [...document.querySelectorAll('.project-card')];
  if (!cards.length) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.max(0, Math.min(1, value));
  const fade = value => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };

  const instances = new Map();
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      instances.get(entry.target).visibility(entry.isIntersecting, entry.intersectionRatio);
    }
  }, { threshold: [0, .4] });
  const sizeObserver = new ResizeObserver(entries => {
    for (const entry of entries) instances.get(entry.target.closest('.project-card')).resize();
  });

  cards.forEach((card, index) => {
    const art = card.querySelector('.project-card__art');
    const canvas = art.querySelector('canvas');
    const context = canvas.getContext('2d');
    if (!context) return;

    const style = getComputedStyle(card);
    const colors = ['--card-pixel', '--card-pixel-bright'].map(name => style.getPropertyValue(name).trim());
    const pointer = { x: 0, y: 0 };
    const origin = { x: 0, y: 0 };
    let width = 0;
    let height = 0;
    let pixels = [];
    let raf = 0;
    let last = 0;
    let visible = false;
    let pointerInside = false;
    let focused = false;
    let active = false;
    let changedAt = 0;
    let introPlayed = false;
    let activateAt = Infinity;
    let releaseAt = 0;
    let pulse;

    function resize() {
      if (!art.clientWidth || !art.clientHeight) return;
      width = art.clientWidth;
      height = art.clientHeight;
      const dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      const gap = 8;
      const radius = Math.min(width, height) * .43;
      pixels = [];
      for (let y = gap / 2; y < height; y += gap) {
        for (let x = gap / 2; x < width; x += gap) {
          const edge = Math.min(x, y, width - x, height - y);
          pixels.push({
            x, y, size: .85 + Math.random() * 1.7, phase: Math.random() * Math.PI * 2,
            tint: Math.random() < .28 ? 1 : 0, jitter: Math.random() * 64,
            weight: 1 - .69 * fade(edge / radius), presence: 0,
          });
        }
      }
      request();
    }

    function request() {
      if (visible && !motion.matches && !document.hidden && !raf) {
        raf = requestAnimationFrame(draw);
      }
    }

    function locate(event) {
      const box = art.getBoundingClientRect();
      pointer.x = Math.max(0, Math.min(width, event.clientX - box.left));
      pointer.y = Math.max(0, Math.min(height, event.clientY - box.top));
    }

    function stop() {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      active = false;
      pulse = undefined;
      pixels.forEach(pixel => { pixel.presence = 0; });
      context.clearRect(0, 0, width, height);
      card.removeAttribute('data-pixel-active');
    }

    function draw(now) {
      raf = 0;
      if (!visible || motion.matches || document.hidden) {
        stop();
        return;
      }
      if (now >= activateAt) {
        activateAt = Infinity;
        releaseAt = Math.max(releaseAt, now + 690);
        origin.x = width / 2;
        origin.y = height / 2;
      }

      const next = pointerInside || focused || now < releaseAt;
      if (active !== next) {
        active = next;
        changedAt = now;
        card.toggleAttribute('data-pixel-active', active);
      }
      const dt = last ? Math.min(45, now - last) : 16;
      last = now;
      const elapsed = now - changedAt;
      const diagonal = Math.hypot(width, height) || 1;
      const pulseProgress = pulse ? (now - pulse.at) / 560 : 1;
      if (pulseProgress >= 1) pulse = undefined;

      context.clearRect(0, 0, width, height);
      let any = false;
      for (const pixel of pixels) {
        const distance = Math.hypot(pixel.x - origin.x, pixel.y - origin.y) / diagonal;
        const delay = active ? distance * 350 + pixel.jitter : (1 - distance) * 124;
        if (elapsed >= delay) {
          pixel.presence = clamp(pixel.presence + (active ? dt / 165 : -dt / 145));
        }
        const reveal = fade(pixel.presence);
        if (reveal === 0 && !pulse) continue;
        const spotlight = pointerInside
          ? 1 - fade(Math.hypot(pixel.x - pointer.x, pixel.y - pointer.y) / Math.max(65, height * .57))
          : 0;
        const ring = pulse
          ? Math.exp(-(((Math.hypot(pixel.x - pulse.x, pixel.y - pulse.y) - pulseProgress * diagonal) / 23) ** 2)) * (1 - pulseProgress)
          : 0;
        const shimmer = .78 + .22 * Math.sin(now / 120 + pixel.phase);
        const opacity = clamp(reveal * (.32 + .43 * spotlight) * pixel.weight * shimmer + ring * .4);
        if (opacity < .01) continue;
        any = true;
        const size = pixel.size * Math.max(reveal, ring) * (1 + spotlight * .42 + ring * .65);
        context.globalAlpha = opacity;
        context.fillStyle = colors[pixel.tint];
        context.fillRect(pixel.x - size / 2, pixel.y - size / 2, size, size);
      }
      context.globalAlpha = 1;
      if (active || any || pulse || activateAt !== Infinity || elapsed < 285) request();
      else last = 0;
    }

    card.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      locate(event);
      pointerInside = true;
      Object.assign(origin, pointer);
      request();
    });
    card.addEventListener('pointermove', event => {
      if (event.pointerType !== 'touch') locate(event);
    }, { passive: true });
    card.addEventListener('pointerleave', () => {
      pointerInside = false;
      request();
    });
    card.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.target.closest('a')) return;
      locate(event);
      Object.assign(origin, pointer);
      pulse = { ...pointer, at: performance.now() };
      if (event.pointerType === 'touch') releaseAt = performance.now() + 670;
      request();
    }, { passive: true });
    card.addEventListener('focusin', () => {
      focused = true;
      origin.x = width / 2;
      origin.y = height / 2;
      request();
    });
    card.addEventListener('focusout', () => {
      focused = false;
      request();
    });
    instances.set(card, {
      resize,
      visibility(inView, ratio) {
        visible = inView;
        if (!inView) {
          activateAt = Infinity;
          releaseAt = 0;
          stop();
          return;
        }
        if (ratio >= .4 && !introPlayed && !motion.matches) {
          introPlayed = true;
          activateAt = performance.now() + 125 + index * 95;
        }
        request();
      },
      refresh() {
        if (motion.matches || document.hidden) stop();
        else request();
      },
    });
    resize();
    sizeObserver.observe(art);
    visibility.observe(card);
  });

  const refresh = () => instances.forEach(instance => instance.refresh());
  document.addEventListener('visibilitychange', refresh);
  motion.addEventListener('change', refresh);
})();