// Duotone screen and reverse reveal adapted from the supplied React Bits HalftoneReveal.
(() => {
  'use strict';

  const cover = document.querySelector('.cover');
  const art = cover?.querySelector('.cover-art');
  const canvas = cover?.querySelector('.cover-halftone');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!art || !canvas) return;

  const vertex = `#version 300 es
    void main() {
      vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
    }`;

  const trailShader = `#version 300 es
    precision highp float;
    uniform sampler2D previous;
    uniform vec2 bufferSize, viewSize, fromPoint, toPoint;
    uniform float radius, strength, fade;
    out vec4 result;
    void main() {
      vec2 uv = gl_FragCoord.xy / bufferSize;
      vec2 p = vec2(uv.x, 1.0 - uv.y) * viewSize;
      vec2 segment = toPoint - fromPoint;
      float along = clamp(dot(p - fromPoint, segment) / max(dot(segment, segment), 0.0001), 0.0, 1.0);
      float d = length(p - fromPoint - along * segment);
      float brush = 1.0 - smoothstep(radius * 0.25, radius, d);
      float trail = max(texture(previous, uv).r - fade, 0.0);
      result = vec4(max(trail, brush * strength), 0.0, 0.0, 1.0);
    }`;

  const viewShader = `#version 300 es
    precision highp float;
    uniform sampler2D photo, silhouette, trail;
    uniform vec2 bufferSize, viewSize;
    uniform vec4 imageFrame, bursts[4];
    uniform float radius, texels;
    out vec4 result;

    const float CELL = 7.0;
    const float ANGLE = radians(23.0);
    const vec2 DRIFT = vec2(1.8375, -1.1025);
    const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
    const vec3 PAPER = vec3(18.0, 15.0, 23.0) / 255.0;
    const vec3 INK = vec3(249.0, 1.0, 255.0) / 255.0;
    const vec3 ACCENT = vec3(0.0, 218.0, 255.0) / 255.0;

    mat2 rotate(float a) {
      return mat2(cos(a), -sin(a), sin(a), cos(a));
    }

    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
                 mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
    }

    float reach(float t) {
      return t < 0.785 ? sqrt(t / 3.14159) : mix(0.5, 0.72, (t - 0.785) / 0.215);
    }

    float coverage(vec2 p, float angle, vec2 shift) {
      vec2 cell = floor(rotate(angle) * (p + shift) / CELL) + 0.5;
      vec2 uv = (rotate(-angle) * cell * CELL - shift - imageFrame.xy) / imageFrame.zw;
      vec3 color = textureLod(photo, uv, log2(max(CELL * texels, 1.0))).rgb;
      vec3 grade = clamp((color - 0.5) * 1.6 + 0.16, 0.0, 1.0);
      float paperShade = dot(pow(PAPER, vec3(1.5)), LUMA);
      float inkShade = dot(pow(INK, vec3(1.5)), LUMA);
      float shade = dot(pow(grade, vec3(1.5)), LUMA);
      return (0.05 + clamp((shade - paperShade) / (inkShade - paperShade), 0.0, 1.0) * 0.89)
        * texture(silhouette, uv).r;
    }

    float screenDot(vec2 p, float angle, float tone, float seed, float aa) {
      float d = length(fract(rotate(angle) * p / CELL) - 0.5);
      d += (noise(p * 0.42 + seed * 17.0) - 0.5) * 0.135;
      float r = reach(tone);
      return (1.0 - smoothstep(r - aa, r + aa, d)) * clamp(r / (aa * 2.0), 0.0, 1.0);
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / bufferSize;
      vec2 p = vec2(uv.x, 1.0 - uv.y) * viewSize;
      float person = texture(silhouette, (p - imageFrame.xy) / imageFrame.zw).r;
      float printed = texture(trail, uv).r;
      for (int i = 0; i < 4; i++) {
        vec4 b = bursts[i];
        float offset = distance(p, b.xy) - b.z;
        float width = radius * 0.9 * (offset > 0.0 ? 0.35 : 1.0);
        printed = max(printed, clamp(1.0 - abs(offset) / width, 0.0, 1.0) * b.w);
      }
      if (person < 0.004 || printed < 0.004) {
        result = vec4(0.0);
        return;
      }

      // In reverse mode the printed dots give way to the underlying original photo.
      float shown = 1.0 - printed;
      shown = shown * shown * (3.0 - 2.0 * shown);
      float aa = 0.75 * max(viewSize.x / bufferSize.x, viewSize.y / bufferSize.y) / CELL;
      float d = length(fract(rotate(ANGLE) * p / CELL) - 0.5);
      float reveal = reach(1.0) * 1.08 * shown;
      float original = (1.0 - smoothstep(reveal - aa, reveal + aa, d)) * clamp(reveal / (aa * 2.0), 0.0, 1.0);
      float second = ANGLE + radians(30.0);
      float a = screenDot(p, ANGLE, pow(coverage(p, ANGLE, vec2(0.0)), 1.9), 0.0, aa);
      float b = screenDot(p + DRIFT, second, clamp(coverage(p, second, DRIFT) * 1.3, 0.0, 1.0) * 0.8, 1.0, aa);
      result = vec4(min(PAPER + INK * a + ACCENT * b, 1.0), person * (1.0 - original) * smoothstep(0.0, 0.18, printed));
    }`;

  const mask = new Image();
  mask.decoding = 'async';
  let stop;
  let leftPage = false;

  async function start() {
    if (motion.matches || stop || leftPage) return;
    try {
      await Promise.all([art.decode(), mask.decode()]);
      if (!motion.matches && !stop && !leftPage) {
        stop = mount();
        canvas.hidden = !stop;
      }
    } catch {
      // The photo itself is also the fallback if this optional effect is unavailable.
    }
  }

  function mount() {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false, antialias: false, depth: false });
    if (!gl || gl.isContextLost()) return;

    function makePass(fragment, names) {
      const stages = [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].map(([kind, source]) => {
        const shader = gl.createShader(kind);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        return shader;
      });
      const program = gl.createProgram();
      stages.forEach(shader => gl.attachShader(program, shader));
      gl.linkProgram(program);
      stages.forEach(shader => gl.deleteShader(shader));
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.warn('Cover halftone shader unavailable:', gl.getProgramInfoLog(program));
        gl.deleteProgram(program);
        return null;
      }
      return { program, uniforms: Object.fromEntries(names.map(name => [name, gl.getUniformLocation(program, name)])) };
    }

    const trailPass = makePass(trailShader, ['previous', 'bufferSize', 'viewSize', 'fromPoint', 'toPoint', 'radius', 'strength', 'fade']);
    const viewPass = makePass(viewShader, ['photo', 'silhouette', 'trail', 'bufferSize', 'viewSize', 'imageFrame', 'bursts[0]', 'radius', 'texels']);
    if (!trailPass || !viewPass) {
      for (const pass of [trailPass, viewPass]) if (pass) gl.deleteProgram(pass.program);
      return;
    }

    function makeTexture() {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return texture;
    }

    function upload(image, mipmap = false) {
      const texture = makeTexture();
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      if (mipmap) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      }
      return texture;
    }

    function createTrail() {
      const texture = makeTexture();
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, trailWidth, trailHeight, 0, gl.RED, gl.UNSIGNED_BYTE, null);
      const framebuffer = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      return { texture, framebuffer };
    }

    const photo = upload(art, true);
    const silhouette = upload(mask);
    const hitMap = document.createElement('canvas');
    hitMap.width = 600;
    hitMap.height = 338;
    const hitContext = hitMap.getContext('2d');
    hitContext.drawImage(mask, 0, 0, hitMap.width, hitMap.height);
    const maskPixels = hitContext.getImageData(0, 0, hitMap.width, hitMap.height).data;
    const pointers = new AbortController();
    const point = { x: 0, y: 0, inside: false, movedAt: 0 };
    const brush = { x: 0, y: 0, strength: 0 };
    const bursts = [];
    const burstData = new Float32Array(16);
    let width, height, radius, imageFrame, trailWidth, trailHeight, previous, next;
    let frameId = 0;
    let lastTime = 0;
    let lastMark = 0;
    const linger = 3.8;

    function deleteTrails() {
      for (const target of [previous, next]) {
        if (!target) continue;
        gl.deleteFramebuffer(target.framebuffer);
        gl.deleteTexture(target.texture);
      }
    }

    function resize() {
      width = Math.max(1, cover.clientWidth);
      height = Math.max(1, cover.clientHeight);
      const scale = Math.max(width / art.naturalWidth, height / art.naturalHeight);
      const artWidth = art.naturalWidth * scale;
      const artHeight = art.naturalHeight * scale;
      const [x, y] = getComputedStyle(art).objectPosition.split(' ').map(Number.parseFloat);
      imageFrame = [(width - artWidth) * x / 100, (height - artHeight) * y / 100, artWidth, artHeight];
      radius = Math.min(125, Math.max(64, width * 0.22));
      const dpr = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1_900_000 / (width * height)));
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      trailWidth = Math.max(2, Math.round(canvas.width / 2));
      trailHeight = Math.max(2, Math.round(canvas.height / 2));
      deleteTrails();
      gl.activeTexture(gl.TEXTURE0);
      previous = createTrail();
      next = createTrail();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      bursts.length = 0;
      point.inside = false;
      brush.strength = 0;
      lastMark = 0;
    }

    function bind(texture, unit, uniform) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(uniform, unit);
    }

    function frame(now) {
      frameId = 0;
      const dt = lastTime ? Math.max(0, (now - lastTime) / 1000) : 1 / 60;
      lastTime = now;
      const fromX = brush.x;
      const fromY = brush.y;
      const follow = 1 - Math.exp(-dt / 0.035);
      brush.x += (point.x - brush.x) * follow;
      brush.y += (point.y - brush.y) * follow;
      brush.strength += ((point.inside ? 1 : 0) - brush.strength) * (1 - Math.exp(-dt / 0.105));
      if (brush.strength > 0.008) lastMark = now;

      const u = trailPass.uniforms;
      gl.bindFramebuffer(gl.FRAMEBUFFER, next.framebuffer);
      gl.viewport(0, 0, trailWidth, trailHeight);
      gl.useProgram(trailPass.program);
      bind(previous.texture, 0, u.previous);
      gl.uniform2f(u.bufferSize, trailWidth, trailHeight);
      gl.uniform2f(u.viewSize, width, height);
      gl.uniform2f(u.fromPoint, fromX, fromY);
      gl.uniform2f(u.toPoint, brush.x, brush.y);
      gl.uniform1f(u.radius, radius * (0.45 + 0.55 * brush.strength));
      gl.uniform1f(u.strength, brush.strength > 0.008 ? brush.strength : 0);
      gl.uniform1f(u.fade, Math.max(dt / linger, 0.51 / 255));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      [previous, next] = [next, previous];

      while (bursts.length && now - bursts[0].start > 1300) bursts.shift();
      burstData.fill(0);
      bursts.forEach(({ x, y, start }, i) => {
        const progress = Math.max(0, (now - start) / 1300);
        const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 80;
        burstData.set([x, y, reach * Math.sin(progress * Math.PI / 2), 1 - progress ** 3], i * 4);
      });

      const v = viewPass.uniforms;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(viewPass.program);
      bind(photo, 0, v.photo);
      bind(silhouette, 1, v.silhouette);
      bind(previous.texture, 2, v.trail);
      gl.uniform2f(v.bufferSize, canvas.width, canvas.height);
      gl.uniform2f(v.viewSize, width, height);
      gl.uniform4fv(v.imageFrame, imageFrame);
      gl.uniform4fv(v['bursts[0]'], burstData);
      gl.uniform1f(v.radius, radius);
      gl.uniform1f(v.texels, art.naturalWidth / imageFrame[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      const fadeWindow = linger * 1000 + 250;
      if (point.inside && now - point.movedAt >= fadeWindow && !bursts.length) {
        lastTime = 0;
      } else if (point.inside || bursts.length || now - lastMark < fadeWindow) wake();
      else {
        gl.clear(gl.COLOR_BUFFER_BIT);
        lastTime = 0;
      }
    }

    function wake() {
      if (!frameId && !document.hidden) frameId = requestAnimationFrame(frame);
    }

    function updatePointer(event) {
      if (event.target instanceof Element &&
          event.target.closest('.falling-text__trigger, .falling-text__piece, .cover-folder')) {
        leave();
        return;
      }
      const rect = cover.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const [left, top, artWidth, artHeight] = imageFrame;
      const px = Math.floor((x - left) / artWidth * hitMap.width);
      const py = Math.floor((y - top) / artHeight * hitMap.height);
      const inside = px >= 0 && px < hitMap.width && py >= 0 && py < hitMap.height &&
        maskPixels[(py * hitMap.width + px) * 4] > 92;
      if (!inside) {
        leave();
        return;
      }
      if (!point.inside) {
        brush.x = x;
        brush.y = y;
      }
      point.x = x;
      point.y = y;
      point.movedAt = performance.now();
      point.inside = true;
      wake();
    }

    function leave() {
      if (!point.inside) return;
      point.inside = false;
      wake();
    }

    function press(event) {
      if (!event.isPrimary || event.button !== 0 || cover.querySelector('.tech-text')?.style.cursor === 'grabbing') return;
      updatePointer(event);
      if (!point.inside) return;
      bursts.push({ x: point.x, y: point.y, start: performance.now() });
      if (bursts.length > 4) bursts.shift();
    }

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(cover);
    const options = { passive: true, signal: pointers.signal };
    cover.addEventListener('pointermove', updatePointer, options);
    cover.addEventListener('pointerdown', press, options);
    cover.addEventListener('pointerleave', leave, options);
    cover.addEventListener('pointercancel', leave, options);
    window.addEventListener('pointerup', event => {
      if (event.pointerType !== 'mouse') leave();
    }, options);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        cancelAnimationFrame(frameId);
        frameId = 0;
        lastTime = 0;
        leave();
      } else {
        resize();
      }
    }, options);
    return () => {
      pointers.abort();
      observer.disconnect();
      cancelAnimationFrame(frameId);
      deleteTrails();
      gl.deleteTexture(photo);
      gl.deleteTexture(silhouette);
      gl.deleteProgram(trailPass.program);
      gl.deleteProgram(viewPass.program);
    };
  }

  function deactivate() {
    stop?.();
    stop = null;
    canvas.hidden = true;
  }

  motion.addEventListener('change', () => motion.matches ? deactivate() : start());
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    deactivate();
  });
  canvas.addEventListener('webglcontextrestored', start);
  window.addEventListener('pagehide', () => {
    leftPage = true;
    deactivate();
  });
  window.addEventListener('pageshow', () => {
    leftPage = false;
    start();
  });
  mask.src = 'assets/cover-portrait-mask.png';
  start();
})();
