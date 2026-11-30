// FallingText physics adapted from the React Bits source supplied for this cover.
(() => {
  'use strict';

  const Matter = window.Matter;
  const container = document.querySelector('.falling-text');
  const cover = container?.closest('.cover');
  const block = container?.querySelector('.falling-text__text');
  const button = container?.querySelector('.falling-text__trigger');
  if (!Matter || !cover || !block || !button) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const settings = {
    gravity: 1,
    bounciness: 0.25,
    scatter: 0.55,
    stagger: 0.038,
    order: 'random',
    draggable: true,
    mouseConstraintStiffness: 0.26,
    cursorPush: 0.5,
    restoreDelay: 2,
  };

const STEP = 1000 / 120;
const WALL = 400;
const FLOOR_INSET = 12;
const SPRING =
  'linear(0, 0.0603, 0.2033, 0.3821, 0.5633, 0.7258, 0.8584, 0.9574, 1.0242, 1.0634, 1.0809, 1.0828, 1.0747, 1.0613, 1.046, 1.0313, 1.0186, 1.0085, 1.0012, 0.9965, 0.994, 0.9931, 0.9933, 0.9941, 0.9953, 0.9966, 0.9978, 0.9988, 1)';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const springEase = () =>
  typeof CSS !== 'undefined' && CSS.supports?.('transition-timing-function', 'linear(0, 1)')
    ? SPRING
    : 'cubic-bezier(0.34, 1.4, 0.64, 1)';

    let phase = 'idle';
    let engine = null;
    let pieces = [];
    let walls = [];
    let drag = null;
    let raf = 0;
    let last = 0;
    let clock = 0;
    let accumulator = 0;
    let quietSince = null;
    let inside = false;
    let lastBounciness = null;
    const pointer = { x: 0, y: 0, vx: 0, vy: 0, time: 0 };

    const local = event => {
      const box = container.getBoundingClientRect();
      return { x: event.clientX - box.left - container.clientLeft, y: event.clientY - box.top - container.clientTop };
    };

    const placeWalls = () => {
      if (!engine) return;
      const width = container.clientWidth;
      const height = container.clientHeight;
      const [floor, left, right, ceiling] = walls;
      Matter.Body.setPosition(floor, { x: width / 2, y: height - FLOOR_INSET + WALL / 2 });
      Matter.Body.setPosition(left, { x: -WALL / 2, y: height / 2 });
      Matter.Body.setPosition(right, { x: width + WALL / 2, y: height / 2 });
      Matter.Body.setPosition(ceiling, { x: width / 2, y: -WALL / 2 });
      pieces.forEach(piece => Matter.Sleeping.set(piece.body, false));
    };

    const draw = alpha => {
      for (const piece of pieces) {
        const { body } = piece;
        const x = piece.px + (body.position.x - piece.px) * alpha;
        const y = piece.py + (body.position.y - piece.py) * alpha;
        const angle = piece.pa + (body.angle - piece.pa) * alpha;
        if (Math.abs(x - piece.dx) < 0.01 && Math.abs(y - piece.dy) < 0.01 && Math.abs(angle - piece.da) < 0.0001)
          continue;
        piece.dx = x;
        piece.dy = y;
        piece.da = angle;
        piece.element.style.transform = `translate3d(${(x - piece.w / 2).toFixed(2)}px, ${(y - piece.h / 2).toFixed(2)}px, 0) rotate(${angle.toFixed(4)}rad)`;
      }
    };

    const release = piece => {
      const s = settings;
      piece.released = true;
      Matter.Body.setStatic(piece.body, false);
      Matter.Sleeping.set(piece.body, false);
      const kick = clamp(s.scatter, 0, 1) * (piece.knocked ? 0.4 : 1);
      Matter.Body.setVelocity(piece.body, { x: (Math.random() - 0.5) * 6 * kick, y: -Math.random() * 2.5 * kick });
      Matter.Body.setAngularVelocity(piece.body, (Math.random() - 0.5) * 0.12 * kick);
    };

    const frame = now => {
      raf = 0;
      if (!engine || document.hidden) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      clock += dt;
      const s = settings;
      engine.gravity.y = clamp(s.gravity, -3, 4) * 1.4;
      const bounce = clamp(s.bounciness, 0, 1);
      if (bounce !== lastBounciness) {
        lastBounciness = bounce;
        pieces.forEach(piece => {
          piece.body.restitution = bounce;
        });
      }
      for (const piece of pieces) if (!piece.released && (clock >= piece.at || piece.knocked)) release(piece);
      accumulator += dt * 1000;
      while (accumulator >= STEP) {
        for (const piece of pieces) {
          piece.px = piece.body.position.x;
          piece.py = piece.body.position.y;
          piece.pa = piece.body.angle;
        }
        Matter.Engine.update(engine, STEP);
        accumulator -= STEP;
      }
      draw(accumulator / STEP);
      const settled = pieces.every(piece => piece.released && (piece.body.isSleeping || piece.body.speed < 0.05));
      if (!inside && !drag && (settled || clock > 4.4)) {
        quietSince ??= now;
        if (now - quietSince > s.restoreDelay * 1000) {
          restore();
          return;
        }
      } else quietSince = null;
      if (!settled || !inside || drag) raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (!raf && engine && !document.hidden) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    const fall = () => {
      if (phase !== 'idle' || motion.matches) return;
      const elements = [...block.querySelectorAll('[data-piece]')];
      if (!elements.length) return;
      const s = settings;
      const box = container.getBoundingClientRect();
      const originX = box.left + container.clientLeft;
      const originY = box.top + container.clientTop;
      const rects = elements.map(element => {
        const rect = element.getBoundingClientRect();
        return { x: rect.left - originX, y: rect.top - originY, w: rect.width, h: rect.height };
      });
      block.style.minHeight = `${block.offsetHeight}px`;
      const world = Matter.Engine.create({ enableSleeping: true, positionIterations: 10, velocityIterations: 8 });
      world.gravity.y = clamp(s.gravity, -3, 4) * 1.4;
      walls = [
        Matter.Bodies.rectangle(0, 0, 10000, WALL, { isStatic: true, friction: 0.8 }),
        Matter.Bodies.rectangle(0, 0, WALL, 10000, { isStatic: true, friction: 0.3 }),
        Matter.Bodies.rectangle(0, 0, WALL, 10000, { isStatic: true, friction: 0.3 }),
        Matter.Bodies.rectangle(0, 0, 10000, WALL, { isStatic: true, friction: 0.3 })
      ];
      const count = rects.length;
      const center = rects.reduce((sum, rect) => sum + rect.x + rect.w / 2, 0) / count;
      const span = Math.max(1, ...rects.map(rect => Math.abs(rect.x + rect.w / 2 - center)));
      const shuffled = rects.map((_, index) => index).sort(() => Math.random() - 0.5);
      pieces = elements.map((element, index) => {
        const rect = rects[index];
        const radius = Math.max(0, Math.min(4, rect.w / 2 - 1, rect.h / 2 - 1));
        const body = Matter.Bodies.rectangle(
          rect.x + rect.w / 2,
          rect.y + rect.h / 2,
          Math.max(2, rect.w - 1),
          Math.max(2, rect.h - 1),
          {
            chamfer: radius > 0.5 ? { radius } : undefined,
            restitution: clamp(s.bounciness, 0, 1),
            friction: 0.4,
            frictionStatic: 0.8,
            frictionAir: 0.012,
            density: 0.0015,
            slop: 0.02
          }
        );
        Matter.Body.setStatic(body, true);
        const rank =
          s.order === 'random'
            ? shuffled.indexOf(index)
            : s.order === 'center'
              ? (Math.abs(rect.x + rect.w / 2 - center) / span) * (count - 1)
              : index;
        element.style.position = 'absolute';
        element.style.left = '0';
        element.style.top = '0';
        element.style.width = `${rect.w}px`;
        element.style.height = `${rect.h}px`;
        element.style.margin = '0';
        element.style.transform = `translate3d(${rect.x}px, ${rect.y}px, 0)`;
        return {
          element,
          body,
          w: rect.w,
          h: rect.h,
          x0: rect.x,
          y0: rect.y,
          px: body.position.x,
          py: body.position.y,
          pa: 0,
          dx: body.position.x,
          dy: body.position.y,
          da: 0,
          at: s.order === 'together' ? 0 : rank * Math.max(0, s.stagger),
          released: false
        };
      });
      Matter.Composite.add(world.world, [...walls, ...pieces.map(piece => piece.body)]);
      const byBody = new Map(pieces.map(piece => [piece.body, piece]));
      Matter.Events.on(world, 'collisionStart', event => {
        const down = Math.sign(world.gravity.y) || 1;
        for (const pair of event.pairs) {
          const a = byBody.get(pair.bodyA);
          const b = byBody.get(pair.bodyB);
          if (!a || !b || a.released === b.released) continue;
          const [moving, still] = a.released ? [a, b] : [b, a];
          if ((still.body.position.y - moving.body.position.y) * down > still.h * 0.25) still.knocked = true;
        }
      });
      engine = world;
      placeWalls();
      phase = 'falling';
      container.dataset.phase = 'falling';
      clock = 0;
      accumulator = 0;
      quietSince = null;
      lastBounciness = clamp(s.bounciness, 0, 1);
      wake();
    };

    const restore = () => {
      if (phase !== 'falling') return;
      phase = 'restoring';
      container.dataset.phase = 'restoring';
      if (drag && engine) {
        Matter.Composite.remove(engine.world, drag.constraint);
        drag = null;
      }
      cancelAnimationFrame(raf);
      raf = 0;
      const easing = springEase();
      const order = [...pieces].sort((a, b) => a.body.position.y - b.body.position.y);
      const animations = order.map((piece, index) => {
        const angle = Math.atan2(Math.sin(piece.body.angle), Math.cos(piece.body.angle));
        const from = `translate3d(${(piece.body.position.x - piece.w / 2).toFixed(2)}px, ${(piece.body.position.y - piece.h / 2).toFixed(2)}px, 0) rotate(${angle.toFixed(4)}rad)`;
        const to = `translate3d(${piece.x0}px, ${piece.y0}px, 0) rotate(0rad)`;
        piece.element.style.transform = to;
        return piece.element.animate([{ transform: from }, { transform: to }], {
          duration: 760,
          delay: Math.min(index * 14, 360),
          easing,
          fill: 'backwards'
        });
      });
      Promise.all(animations.map(animation => animation.finished.catch(() => null))).then(() => {
        if (phase !== 'restoring') return;
        reset();
      });
    };

    const reset = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (engine) {
        Matter.Composite.clear(engine.world, false);
        Matter.Engine.clear(engine);
      }
      engine = null;
      for (const piece of pieces) {
        piece.element.getAnimations().forEach(animation => animation.cancel());
        piece.element.style.position = '';
        piece.element.style.left = '';
        piece.element.style.top = '';
        piece.element.style.width = '';
        piece.element.style.height = '';
        piece.element.style.margin = '';
        piece.element.style.transform = '';
      }
      pieces = [];
      walls = [];
      if (drag && container.hasPointerCapture(drag.id)) container.releasePointerCapture(drag.id);
      drag = null;
      pointer.time = 0;
      block.style.minHeight = '';
      phase = 'idle';
      delete container.dataset.phase;
      delete container.dataset.dragging;
    };

    const onDown = event => {
      const s = settings;
      if (!engine || phase !== 'falling' || !s.draggable || (event.pointerType === 'mouse' && event.button !== 0))
        return;
      const point = local(event);
      const bodies = pieces.filter(piece => piece.released).map(piece => piece.body);
      const hit = Matter.Query.point(bodies, point)[0];
      if (!hit) return;
      event.preventDefault();
      container.setPointerCapture?.(event.pointerId);
      Matter.Sleeping.set(hit, false);
      const constraint = Matter.Constraint.create({
        pointA: point,
        bodyB: hit,
        pointB: { x: point.x - hit.position.x, y: point.y - hit.position.y },
        stiffness: clamp(s.mouseConstraintStiffness, 0.01, 1),
        damping: 0.08,
        length: 0
      });
      Matter.Composite.add(engine.world, constraint);
      drag = { constraint, id: event.pointerId };
      container.dataset.dragging = '';
      wake();
    };

    const onMove = event => {
      const point = local(event);
      const now = performance.now();
      const dt = Math.max(1, now - pointer.time);
      if (pointer.time && dt < 120) {
        const blend = Math.min(1, dt / 40);
        pointer.vx += ((point.x - pointer.x) / dt - pointer.vx) * blend;
        pointer.vy += ((point.y - pointer.y) / dt - pointer.vy) * blend;
      } else {
        pointer.vx = 0;
        pointer.vy = 0;
      }
      pointer.x = point.x;
      pointer.y = point.y;
      pointer.time = now;
      const wasInside = inside;
      inside = event.pointerType === 'mouse' && point.x >= 0 && point.x <= container.clientWidth
        && point.y >= 0 && point.y <= container.clientHeight;
      if (wasInside && !inside) wake();
      if (phase !== 'falling') return;
      if (drag && event.pointerId === drag.id) {
        drag.constraint.pointA = {
          x: clamp(point.x, 0, container.clientWidth),
          y: clamp(point.y, 0, container.clientHeight - FLOOR_INSET),
        };
        wake();
        return;
      }
      const s = settings;
      const push = clamp(s.cursorPush, 0, 2);
      const speed = Math.hypot(pointer.vx, pointer.vy);
      if (!inside || !push || speed < 0.35) return;
      let touched = false;
      for (const piece of pieces) {
        if (!piece.released) continue;
        const { body } = piece;
        const reach = Math.max(piece.w, piece.h) / 2 + 18;
        const distance = Math.hypot(body.position.x - point.x, body.position.y - point.y);
        if (distance > reach) continue;
        if (now - (piece.pushed || 0) < 60) continue;
        piece.pushed = now;
        const falloff = 1 - (distance / reach) ** 2;
        const kick = Math.min(20, speed * push * falloff * 16);
        Matter.Sleeping.set(body, false);
        Matter.Body.setVelocity(body, {
          x: body.velocity.x + (pointer.vx / speed) * kick,
          y: body.velocity.y + (pointer.vy / speed) * kick - kick * 0.7
        });
        Matter.Body.setAngularVelocity(body, body.angularVelocity + (Math.random() - 0.5) * 0.06 * push);
        touched = true;
      }
      if (touched) wake();
    };

    const onUp = event => {
      if (!drag || event.pointerId !== drag.id) return;
      if (engine) Matter.Composite.remove(engine.world, drag.constraint);
      drag = null;
      delete container.dataset.dragging;
      wake();
    };


    const activateOnHover = event => {
      if (event.pointerType !== 'mouse' || !matchMedia('(hover: hover)').matches) return;
      inside = true;
      fall();
    };
    const leave = () => {
      inside = false;
      wake();
    };
    const syncMotion = () => {
      if (motion.matches) reset();
      button.hidden = motion.matches;
    };
    const resize = new ResizeObserver(() => {
      // Re-measure layout on the next interaction after switching screen sizes.
      if (phase !== 'idle') reset();
    });
    resize.observe(container);
    button.addEventListener('pointerenter', activateOnHover);
    button.addEventListener('click', fall);
    container.addEventListener('pointerdown', onDown);
    container.addEventListener('pointerup', onUp);
    container.addEventListener('pointercancel', onUp);
    container.addEventListener('lostpointercapture', onUp);
    cover.addEventListener('pointermove', onMove, { passive: true });
    cover.addEventListener('pointerleave', leave);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) reset();
    });
    window.addEventListener('pagehide', reset);
    motion.addEventListener('change', syncMotion);
    syncMotion();
})();
