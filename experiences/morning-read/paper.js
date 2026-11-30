
'use strict';

const paperFibres = new Image();
paperFibres.src = 'paper-texture-fast.webp';

function paperTexture(note) {
  const texture = document.createElement('canvas');
  texture.width = note.offsetWidth;
  texture.height = note.offsetHeight;
  const context = texture.getContext('2d');
  const {width, height} = texture;
  context.fillStyle = '#fdf7e6';
  context.fillRect(0, 0, width, height);
  if (paperFibres.complete && paperFibres.naturalWidth) {
    context.globalAlpha = .48;
    context.drawImage(paperFibres,0,0,width,height);
    context.globalAlpha = 1;
  }
  context.strokeStyle = '#c5b595';
  context.strokeRect(.5, .5, width - 1, height - 1);
  let y = 42;
  for (const element of note.querySelectorAll('h1, h2, blockquote, p')) {
    const type = getComputedStyle(element);
    const size = Number.parseFloat(type.fontSize);
    const leading = Number.parseFloat(type.lineHeight) || size * 1.5;
    context.font = type.fontWeight + ' ' + size + 'px ' + type.fontFamily;
    context.fillStyle = type.color;
    let line = '';
    for (const char of element.textContent.trim()) {
      if (context.measureText(line + char).width > width - 48) {
        context.fillText(line, 24, y);
        y += leading;
        line = '';
      }
      if (y > height - 42) break;
      line += char;
    }
    if (y > height - 42) break;
    context.fillText(line, 24, y);
    y += leading + 10;
  }
  return texture;
}

function makePaperMesh(width, height) {
  const columns = 12;
  const rows = 12;
  const vertices = [];
  const triangles = [];
  const indexAt = (x,y) => y * (columns + 1) + x;
  for (let y = 0; y <= rows; y++) {
    for (let x = 0; x <= columns; x++) {
      const u = x / columns;
      const v = y / rows;
      const jitter = x && x < columns && y && y < rows ? 1 : 0;
      const fromX = (u + jitter * .022 * Math.sin(7 * x + 2 * y)) * width;
      const fromY = (v + jitter * .022 * Math.cos(4 * x + 5 * y)) * height;
      const angle = (u - .5) * 4.3 + .7 * Math.sin(v * 10);
      const radius = 23 + 8 * Math.sin(14 * u + 7 * v) + 6 * Math.cos(20 * v);
      vertices.push({
        u:fromX, v:fromY,
        dx:Math.sin(angle) * radius + (u - .5) * 16,
        dy:(v - .5) * 51 + 6 * Math.sin(u * 13 + v * 14),
        dz:Math.cos(angle) * radius * .65 + 8 * Math.sin(u * 29 + v * 31),
        crease:Math.sin(18 * u + 13 * v) * Math.cos(8 * u - 22 * v)
      });
    }
  }
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const a = indexAt(x,y), b = indexAt(x+1,y), c = indexAt(x,y+1), d = indexAt(x+1,y+1);
      if ((x+y) % 2) triangles.push([a,b,c],[b,d,c]);
      else triangles.push([a,b,d],[a,d,c]);
    }
  }
  return {vertices,triangles};
}

function paintPaperFace(context, texture, from, to, fold) {
  const [a,b,c] = from;
  const [p,q,r] = to;
  const bu = b.u - a.u, bv = b.v - a.v;
  const cu = c.u - a.u, cv = c.v - a.v;
  const det = bu * cv - bv * cu;
  const ax = ((q.x-p.x) * cv - (r.x-p.x) * bv) / det;
  const cx = ((r.x-p.x) * bu - (q.x-p.x) * cu) / det;
  const ay = ((q.y-p.y) * cv - (r.y-p.y) * bv) / det;
  const cy = ((r.y-p.y) * bu - (q.y-p.y) * cu) / det;
  const nx = (q.y-p.y) * (r.z-p.z) - (q.z-p.z) * (r.y-p.y);
  const ny = (q.z-p.z) * (r.x-p.x) - (q.x-p.x) * (r.z-p.z);
  const nz = (q.x-p.x) * (r.y-p.y) - (q.y-p.y) * (r.x-p.x);
  const light = (nx * -.6 - ny * .45 + nz * .7) / (Math.hypot(nx,ny,nz) || 1);
  context.save();
  context.beginPath();
  context.moveTo(p.x,p.y);
  context.lineTo(q.x,q.y);
  context.lineTo(r.x,r.y);
  context.closePath();
  context.clip();
  if (nz >= 0) {
    context.transform(ax,ay,cx,cy,p.x-ax*a.u-cx*a.v,p.y-ay*a.u-cy*a.v);
    context.drawImage(texture,0,0);
    context.resetTransform();
  } else {
    context.fillStyle = '#f3e8ce';
    context.fill();
  }
  context.fillStyle = 'rgba(65,48,26,' + (Math.max(0,.76-light) * .25 * fold) + ')';
  context.fill();
  context.restore();
}

function animatePaperCrumple(host, note) {
  const contextCanvas = document.createElement('canvas');
  const context = contextCanvas.getContext('2d');
  if (!context) return Promise.resolve();
  const texture = paperTexture(note);
  const {width,height} = texture;
  const parent = host.getBoundingClientRect();
  const rect = note.getBoundingClientRect();
  const zoom = parent.width / host.offsetWidth;
  const centerX = (rect.left - parent.left + rect.width / 2) / zoom;
  const centerY = (rect.top - parent.top + rect.height / 2) / zoom;
  const {vertices,triangles} = makePaperMesh(width,height);
  contextCanvas.width = host.offsetWidth;
  contextCanvas.height = host.offsetHeight;
  contextCanvas.className = 'paper-canvas';
  contextCanvas.setAttribute('aria-hidden','true');
  host.append(contextCanvas);
  note.style.visibility = 'hidden';
  note.inert = true;
  const started = performance.now();
  const foldDuration = 970;
  const holdDuration = 295;
  const tossDuration = 1010;
  return new Promise(resolve => {
    function render(now) {
      const elapsed = now-started;
      const fold = Math.min(1,elapsed / foldDuration);
      const gather = fold * fold * (3 - 2 * fold);
      const tossTime = Math.max(0,Math.min(1,(elapsed - foldDuration - holdDuration) / tossDuration));
      const flight = tossTime * tossTime * (3 - 2 * tossTime);
      const turn = flight * 3.6;
      const cos = Math.cos(turn), sin = Math.sin(turn);
      const ballX = centerX + flight * (host.offsetWidth-centerX+90);
      const ballY = centerY - Math.sin(flight*Math.PI) * 88 + flight * 111;
      const points = vertices.map(vertex => {
        const bump = Math.sin(fold*Math.PI) * 43 * vertex.crease;
        const x = (vertex.u-width/2) * (1-gather) + vertex.dx * gather;
        const y = (vertex.v-height/2) * (1-gather) + vertex.dy * gather;
        const z = vertex.dz * gather + bump;
        const perspective = 375 / (375-z);
        return {x:ballX+(x*cos-y*sin)*perspective, y:ballY+(x*sin+y*cos)*perspective, z};
      });
      context.clearRect(0,0,contextCanvas.width,contextCanvas.height);
      const ordered = triangles.map(indices => {
        const projected = indices.map(i => points[i]);
        return {indices,projected,depth:projected.reduce((depth,p) => depth+p.z,0)};
      }).sort((a,b) => a.depth-b.depth);
      for (const {indices,projected} of ordered) {
        paintPaperFace(context,texture,indices.map(i => vertices[i]),projected,gather);
      }
      if (tossTime === 1 || !contextCanvas.isConnected) {
        contextCanvas.remove();
        resolve();
      } else requestAnimationFrame(render);
    }
    requestAnimationFrame(render);
  });
}
