// HoloCard's pointer-to-tilt and damped spring behavior for the existing poster surfaces.
(() => {
  'use strict';

  const cards = [...document.querySelectorAll('.project-card')];
  if (!cards.length) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.max(0, Math.min(1, value));
  const controls = [
    { neutral: 0, stiffness: 150, damping: 20 },
    { neutral: 0, stiffness: 150, damping: 20 },
    { neutral: .5, stiffness: 220, damping: 29 },
    { neutral: .5, stiffness: 220, damping: 29 },
    { neutral: 0, stiffness: 240, damping: 27 },
  ];

  cards.forEach(card => {
    const face = card.querySelector('.project-card__surface');
    const values = controls.map(({ neutral }) => ({ current: neutral, target: neutral, velocity: 0 }));
    let frame = 0;
    let last = 0;
    let touchId = null;

    function writePose() {
      const [pitch, roll, lightX, lightY, lift] = values.map(value => value.current);
      face.style.setProperty('--holo-pitch', pitch.toFixed(2) + 'deg');
      face.style.setProperty('--holo-roll', roll.toFixed(2) + 'deg');
      face.style.setProperty('--holo-x', (lightX * 100).toFixed(1) + '%');
      face.style.setProperty('--holo-y', (lightY * 100).toFixed(1) + '%');
      face.style.setProperty('--holo-angle', (118 + roll * 4 - pitch * 2).toFixed(1) + 'deg');
      face.style.setProperty('--holo-lift', (-5 * lift).toFixed(2) + 'px');
      face.style.setProperty('--holo-scale', (1 + .025 * lift).toFixed(4));
      face.style.setProperty('--holo-glare', (.36 * clamp(lift)).toFixed(3));

    }

    function clearPose() {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      touchId = null;
      values.forEach((value, index) => {
        value.current = value.target = controls[index].neutral;
        value.velocity = 0;
      });
      card.removeAttribute('data-holo-active');
      face.style.removeProperty('--edge-opacity');
      writePose();
    }

    function tick(now) {
      frame = 0;
      const dt = Math.min(1 / 30, Math.max(1 / 240, (now - last) / 1000));
      last = now;
      const steps = Math.ceil(dt * 240);
      const step = dt / steps;
      let moving = false;
      values.forEach((value, index) => {
        const { stiffness, damping } = controls[index];
        for (let i = 0; i < steps; i++) {
          value.velocity += ((value.target - value.current) * stiffness - value.velocity * damping) * step;
          value.current += value.velocity * step;
        }
        const epsilon = index < 2 ? .016 : .001;
        if (Math.abs(value.target - value.current) > epsilon || Math.abs(value.velocity) > epsilon * 8) {
          moving = true;
        } else {
          value.current = value.target;
          value.velocity = 0;
        }
      });

      writePose();
      if (moving) frame = requestAnimationFrame(tick);
      else if (values[4].target === 0) card.removeAttribute('data-holo-active');
    }

    function wake() {
      if (motion.matches || document.hidden || frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }

    function aim(event) {
      if (motion.matches || card.hasAttribute('data-slide-dragging') ||
          (event.pointerType === 'touch' && event.pointerId !== touchId)) return;
      // Read the stationary grid slot to keep pointer coordinates stable as the surface tilts.
      const box = card.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const x = clamp((event.clientX - box.left) / box.width);
      const y = clamp((event.clientY - box.top) / box.height);
      const tilt = event.pointerType === 'touch' ? 6 : 11;
      const target = [(0.5 - y) * 2 * tilt, (x - 0.5) * 2 * tilt, x, y, 1];
      values.forEach((value, index) => { value.target = target[index]; });
      // BorderGlow reacts directly to the pointer while the heavier card follows on a spring.
      const dx = x - .5;
      const dy = y - .5;
      const edge = Math.max(Math.abs(dx), Math.abs(dy)) * 2;
      const proximity = clamp((edge - .53) / .44);
      const direction = Math.atan2(dy * box.height, dx * box.width) * 180 / Math.PI + 90;
      face.style.setProperty('--edge-direction', direction.toFixed(1) + 'deg');
      face.style.setProperty('--edge-opacity', (.92 * proximity * proximity).toFixed(3));
      card.dataset.holoActive = '';
      wake();
    }

    function release() {
      touchId = null;
      face.style.removeProperty('--edge-opacity');
      values.forEach((value, index) => { value.target = controls[index].neutral; });
      wake();
    }

    card.addEventListener('pointerenter', aim, { passive: true });
    card.addEventListener('pointermove', aim, { passive: true });
    card.addEventListener('pointerleave', release, { passive: true });
    card.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'touch' || !event.isPrimary || event.target.closest('a')) return;
      touchId = event.pointerId;
      aim(event);
    }, { passive: true });
    card.addEventListener('pointerup', event => {
      if (event.pointerId === touchId) release();
    }, { passive: true });
    card.addEventListener('pointercancel', release, { passive: true });
    motion.addEventListener('change', clearPose);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearPose();
    });
  });
})();