'use strict';

// The page stays in the DOM. Only the bent paper and its shadow are painted.
const paperCurl = (() => {
  const texture = new Image();
  texture.src = 'paper-texture-fast.webp';

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const dot = (a, b) => a.x * b.x + a.y * b.y;
  const between = (a, b, t) => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t
  });

  function clip(points, distance) {
    const result = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      const da = distance(a);
      const db = distance(b);
      if (da >= 0) result.push(a);
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
        result.push(between(a, b, da / (da - db)));
      }
    }
    return result;
  }

  // Insert vertices where each edge crosses the cylinder so its outline bends too.
  function wrap(points, distance, normal, radius) {
    const result = [];
    const halfTurn = Math.PI * radius;
    const step = halfTurn / 20;
    function project(point, d) {
      const projected = d >= halfTurn ? halfTurn - d : radius * Math.sin(d / radius);
      return {
        x: point.x + normal.x * (projected - d),
        y: point.y + normal.y * (projected - d)
      };
    }
    for (let i = 0; i < points.length; i++) {
      const start = points[i];
      const end = points[(i + 1) % points.length];
      const from = distance(start);
      const to = distance(end);
      result.push(project(start, from));
      const stops = [];
      for (let d = step; d < halfTurn; d += step) {
        const t = (d - from) / (to - from);
        if (t > 0 && t < 1) stops.push(t);
      }
      if (from > to) stops.reverse();
      for (const t of stops) {
        result.push(project(between(start, end, t), from + (to - from) * t));
      }
    }
    return result;
  }

  function create(face, parent, edge, grabY = .79) {
    const width = face.offsetWidth;
    const height = face.offsetHeight;
    const sign = edge === 'right' ? 1 : -1;
    const anchor = { x: sign === 1 ? width : 0, y: clamp(grabY, .03, .97) * height };
    const rect = [{x:0,y:0},{x:width,y:0},{x:width,y:height},{x:0,y:height}];
    const scale = Math.min(2, Math.max(1, devicePixelRatio));
    const canvas = document.createElement('canvas');
    canvas.className = 'curl-ink';
    canvas.setAttribute('aria-hidden','true');
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    const box = face.getBoundingClientRect();
    const container = parent.getBoundingClientRect();
    const zoom = box.width / width || 1;
    canvas.style.left = (box.left - container.left) / zoom + 'px';
    canvas.style.top = (box.top - container.top) / zoom + 'px';
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    parent.append(canvas);
    face.classList.add('is-curling');
    const limit = width * 2 + 100;
    let position = { x:0, y:0 };
    let frame = 0;

    function trace(points) {
      ctx.beginPath();
      points.forEach(({x,y},i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
      ctx.closePath();
    }

    function paint(x, y) {
      position = { x:clamp(x,0,limit), y:clamp(y,-height*.52,height*.52) };
      const pull = position.x;
      if (ctx) ctx.clearRect(0,0,width,height);
      if (pull < .5) {
        face.style.clipPath = '';
        return;
      }
      // Limit vertical travel just enough that a near-vertical pull still takes the edge with it.
      const across = clamp(position.y, -pull * 2.8, pull * 2.8);
      const length = Math.hypot(pull, across);
      const normal = { x:sign * pull / length, y:-across / length };
      const radius = Math.min(width * .093, 39, length / (Math.PI + 2));
      const reach = (length + Math.PI * radius) / 2;
      const crease = { x:anchor.x - normal.x * reach, y:anchor.y - normal.y * reach };
      const distance = point => dot(point, normal) - dot(crease, normal);
      const flat = clip(rect, point => -distance(point));
      face.style.clipPath = flat.length > 2
        ? 'polygon(' + flat.map(({x,y}) => x.toFixed(2) + 'px ' + y.toFixed(2) + 'px').join(',') + ')'
        : 'inset(50%)';
      if (!ctx) return;

      const shade = (from, to, stops) => {
        const gradient = ctx.createLinearGradient(crease.x + normal.x * from,
          crease.y + normal.y * from, crease.x + normal.x * to, crease.y + normal.y * to);
        for (const [stop, color] of stops) gradient.addColorStop(stop,color);
        return gradient;
      };
      const area = [-1,-1,width+2,height+2];
      const exposed = clip(rect, distance);
      if (exposed.length > 2) {
        ctx.save();
        trace(exposed);
        ctx.clip();
        ctx.fillStyle = shade(0, radius * 2.5, [
          [0,'#382d20a8'],[.37,'#57453455'],[1,'#57453400']
        ]);
        ctx.fillRect(...area);
        ctx.restore();
      }

      const turn = radius * Math.PI;
      const fold = wrap(clip(exposed, point => distance(point) - turn / 2), distance, normal, radius);
      const tip = wrap(clip(exposed, point => turn / 2 - distance(point)), distance, normal, radius);

      if (tip.length > 2) {
        trace(tip);
        ctx.fillStyle = shade(0,radius,[[0,'#f1e8d4'],[.55,'#e7d8bb'],[1,'#ba9f78']]);
        ctx.fill();
      }
      if (fold.length < 3) return;
      ctx.save();
      trace(fold);
      ctx.shadowColor = '#43301e65';
      ctx.shadowBlur = 17 * scale;
      ctx.shadowOffsetY = 5 * scale;
      ctx.fillStyle = '#eadbbc';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.clip();
      if (texture.naturalWidth) {
        ctx.globalAlpha = .86;
        ctx.drawImage(texture, 0, 0, width, height);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = shade(-radius*2.2, radius, [
        [0,'#fffaeb0a'],[.38,'#fffbec53'],[.68,'#ac865132'],
        [.84,'#fffbeeab'],[.96,'#fff8e5d9'],[1,'#7c60376e']
      ]);
      ctx.fillRect(...area);
      ctx.restore();

      trace(fold);
      ctx.strokeStyle = '#8f724353';
      ctx.lineWidth = .65;
      ctx.stroke();
    }

    function travel(open, duration, done, staged = false) {
      cancelAnimationFrame(frame);
      const start = position;
      const target = open ? 0 : limit;
      const began = performance.now();
      function step(now) {
        const t = clamp((now - began) / duration,0,1);
        const ease = staged ? t*t*(3 - 2*t) : 1 - (1 - t)**3;
        const x = start.x + (target - start.x) * ease;
        const lift = staged ? -Math.min(height*.17, x*.58, (limit-x)*.40) * Math.sin(t*Math.PI) : 0;
        paint(x,start.y * (1 - ease) + lift);
        if (t < 1) frame = requestAnimationFrame(step);
        else done();
      }
      frame = requestAnimationFrame(step);
    }

    return {
      edge, width, limit, paint, travel,
      remove() {
        cancelAnimationFrame(frame);
        canvas.remove();
        face.classList.remove('is-curling');
        face.style.clipPath = '';
      }
    };
  }

  return { create };
})();
