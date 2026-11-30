// React Bits Neon Logo shader adapted to the existing cover title's letter masks.
(() => {
  'use strict';

  const VERTEX = `#version 300 es
  void main() {
    vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
  }`;

  const FRAGMENT = `#version 300 es
  precision highp float;
  uniform sampler2D uField;
  uniform sampler2D uPalette;
  uniform vec2 uRes;
  uniform vec3 uBase;
  uniform float uGain;
  uniform float uGrow;
  uniform vec3 uHand;
  uniform vec3 uRadii;
  uniform float uCool;
  uniform float uSwell;
  uniform float uLit;
  uniform vec4 uFlare;
  uniform float uFlareWidth;
  uniform float uOpacity;
  out vec4 outColor;

  void main() {
    vec2 frag = gl_FragCoord.xy;
    float f = min(texture(uField, frag / uRes).r * uGain, 1.0) * uGrow;
    vec2 dv = frag - uHand.xy;
    float d2 = dot(dv, dv);
    float on = uHand.z;
    float m = uLit;
    if (on > 0.002) {
      f = min(f * (1.0 + uSwell * on * exp(-d2 / (uRadii.z * uRadii.z))), 1.0);
      float r = sqrt(d2) / uRadii.x;
      float k = r < 0.45 ? mix(1.0, 0.6, r / 0.45) : mix(0.6, 0.0, clamp((r - 0.45) / 0.55, 0.0, 1.0));
      f *= 1.0 - uCool * on * k;
      float t = clamp(1.0 - d2 / (uRadii.y * uRadii.y), 0.0, 1.0);
      m = max(m, on * t * t * (3.0 - 2.0 * t));
    }
    if (uFlare.z > 0.0) {
      float fd = length(frag - uFlare.xy);
      float lead = clamp((uFlare.z - fd) / uFlareWidth + 0.5, 0.0, 1.0);
      float trail = clamp((uFlare.w - fd) / uFlareWidth + 0.5, 0.0, 1.0);
      lead = lead * lead * (3.0 - 2.0 * lead);
      trail = trail * trail * (3.0 - 2.0 * trail);
      m = max(m, lead * (1.0 - trail));
    }
    vec4 heat = texture(uPalette, vec2((f * 255.0 + 0.5) / 256.0, 0.5));
    float grey = clamp((f * 255.0 - 70.0) / 45.0, 0.0, 1.0);
    vec3 rgb = mix(uBase, heat.rgb, m);
    float alpha = mix(grey, heat.a, m) * uOpacity;
    outColor = vec4(rgb * alpha, alpha);
  }`;

  const UNIFORMS = [
    'uField',
    'uPalette',
    'uRes',
    'uBase',
    'uGain',
    'uGrow',
    'uHand',
    'uRadii',
    'uCool',
    'uSwell',
    'uLit',
    'uFlare',
    'uFlareWidth',
    'uOpacity'
  ];

  const compileShader = (gl, type, source) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };

  const startProgram = gl => {
    const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const program = vertex && fragment ? gl.createProgram() : null;
    if (!vertex || !fragment || !program) {
      if (vertex) gl.deleteShader(vertex);
      if (fragment) gl.deleteShader(fragment);
      return null;
    }
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    return { program, vertex, fragment };
  };

  const finishProgram = (gl, job) => {
    const { program, vertex, fragment } = job;
    const linked = gl.getProgramParameter(program, gl.LINK_STATUS);
    if (!linked && !gl.isContextLost()) {
      const broken = [vertex, fragment].filter(shader => !gl.getShaderParameter(shader, gl.COMPILE_STATUS));
      if (broken.length) broken.forEach(shader => console.error(gl.getShaderInfoLog(shader)));
      else console.error(gl.getProgramInfoLog(program));
    }
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!linked) {
      gl.deleteProgram(program);
      return null;
    }
    const uniforms = {};
    for (const name of UNIFORMS) uniforms[name] = gl.getUniformLocation(program, name);
    return { program, uniforms };
  };

  const makeTexture = gl => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    return texture;
  };


  const colors = ['#ffd6f4', '#f48bdf', '#a6f3fa', '#6fd6f7', '#86a9ff', '#7159d4', '#38276c'];
  const calmColor = [1, 0.975, 1];
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

  window.mountCoverNeonLogo = (canvas, host) => {
    const gl = canvas?.getContext('webgl2', {
      alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false
    });
    if (!gl) return null;

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const field = document.createElement('canvas');
    const palette = document.createElement('canvas');
    palette.width = 256;
    palette.height = 1;
    const context = field.getContext('2d');
    const paletteContext = palette.getContext('2d');
    if (!context || !paletteContext) return null;
    const gradient = paletteContext.createLinearGradient(34, 0, 256, 0);
    gradient.addColorStop(0, 'transparent');
    colors.forEach((color, i) => gradient.addColorStop(0.12 + 0.88 * i / (colors.length - 1), color));
    paletteContext.fillStyle = gradient;
    paletteContext.fillRect(34, 0, 222, 1);

    const pointer = { x: 0, y: 0, inside: false };
    const hand = { x: 0, y: 0, power: 0 };
    let resources = null;
    let shape = null;
    let unit = 1;
    let active = false;
    let visible = true;
    let fieldDirty = false;
    let raf = 0;
    let last = 0;
    let time = 0;
    let flare = null;
    let ready = false;
    canvas.style.visibility = 'hidden';

    function initialize() {
      const job = startProgram(gl);
      const surface = job && finishProgram(gl, job);
      if (!surface) return;
      resources = {
        surface,
        vao: gl.createVertexArray(),
        fieldTexture: makeTexture(gl),
        paletteTexture: makeTexture(gl)
      };
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, resources.paletteTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, palette);
      fieldDirty = true;
      wake();
    }

    function setLayout(glyphs, spriteDpr) {
      if (glyphs.length !== 3) return;
      const left = Math.min(...glyphs.map(glyph => glyph.box.x1));
      const top = Math.min(...glyphs.map(glyph => glyph.box.y1));
      const right = Math.max(...glyphs.map(glyph => glyph.box.x2));
      const bottom = Math.max(...glyphs.map(glyph => glyph.box.y2));
      const pad = Math.max(10, (bottom - top) * 0.17);
      shape = { glyphs, spriteDpr, left: left-pad, top: top-pad, width: right-left+2*pad, height: bottom-top+2*pad, pad };
      Object.assign(canvas.style, {
        left: shape.left+'px', top: shape.top+'px', width: shape.width+'px', height: shape.height+'px'
      });
      fieldDirty = true;
      wake();
    }

    function updateField() {
      const { glyphs, spriteDpr, left, top, width, height, pad } = shape;
      canvas.width = Math.max(1, Math.ceil(width));
      canvas.height = Math.max(1, Math.ceil(height));
      field.width = canvas.width;
      field.height = canvas.height;
      const shift = 3 * field.width;
      context.fillStyle = '#000';
      context.fillRect(0, 0, field.width, field.height);
      context.shadowColor = '#fff';
      context.shadowBlur = Math.max(2.5, (height - 2 * pad) * 0.050);
      context.shadowOffsetX = shift;
      for (const { fill } of glyphs) {
        context.drawImage(fill.image, fill.left-left-shift, fill.top-top,
          fill.image.width/spriteDpr, fill.image.height/spriteDpr);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, resources.fieldTexture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, field);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      unit = Math.sqrt((width - 2 * pad) * (height - 2 * pad)) / 139;
      fieldDirty = false;
    }

    function setActive(value) {
      if (active === value) return;
      active = value;
      if (!value) {
        pointer.inside = false;
        hand.power = 0;
        canvas.style.visibility = 'hidden';
        last = 0;
      } else {
        wake();
      }
    }

    function wake() {
      if (!raf && active && resources && shape && visible && !document.hidden) raf = requestAnimationFrame(frame);
    }

    function frame(now) {
      raf = 0;
      if (!active || !resources || !shape || !visible || document.hidden) return;
      const reduced = motion.matches;
      if (!reduced && last && now - last < 28) {
        wake();
        return;
      }
      const dt = last ? Math.min(0.07, (now-last)/1000) : 1/30;
      last = now;
      if (fieldDirty) updateField();

      const w = canvas.width;
      const h = canvas.height;
      const driftX = w * (0.48 + 0.23 * Math.sin(time * 0.71));
      const driftY = h * (0.52 + 0.18 * Math.sin(time * 0.57 + 0.6));
      const strength = reduced ? 0 : pointer.inside ? 1 : 0.56;
      const follow = 1-Math.exp(-dt*9);
      hand.x += ((pointer.inside ? pointer.x : driftX)-hand.x)*follow;
      hand.y += ((pointer.inside ? pointer.y : driftY)-hand.y)*follow;
      hand.power += (strength-hand.power)*follow;
      if (!reduced) time += dt;
      else flare = null;

      const {surface, vao, fieldTexture, paletteTexture} = resources;
      const u = surface.uniforms;
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(surface.program);
      gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fieldTexture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, paletteTexture);
      gl.uniform1i(u.uField, 0);
      gl.uniform1i(u.uPalette, 1);
      gl.uniform2f(u.uRes, w, h);
      gl.uniform3fv(u.uBase, calmColor);
      gl.uniform1f(u.uGain, 1.04);
      gl.uniform1f(u.uGrow, 1);
      gl.uniform3f(u.uHand, hand.x, h-hand.y, reduced ? 0 : hand.power);
      gl.uniform3f(u.uRadii, unit*73, unit*115, unit*40);
      gl.uniform1f(u.uCool, 0.58);
      gl.uniform1f(u.uSwell, 0.075);
      gl.uniform1f(u.uLit, reduced ? 0.10 : 0.115);
      const band = 62 * unit;
      if (flare) {
        const age = time - flare.start;
        const lead = clamp(age/0.86, 0, 1);
        const trail = clamp((age-0.70)/1.24, 0, 1);
        const reach = Math.hypot(Math.max(flare.x,w-flare.x),Math.max(flare.y,h-flare.y)) + band*1.5;
        gl.uniform4f(u.uFlare, flare.x, h-flare.y,
          Math.max(0.001,reach*(1-(1-lead)**2)-band),
          trail > 0 ? reach*trail*trail*(3-2*trail)-band : -1e6);
        if (trail >= 1) flare = null;
      } else {
        gl.uniform4f(u.uFlare, 0, 0, 0, 0);
      }
      gl.uniform1f(u.uFlareWidth, band);
      gl.uniform1f(u.uOpacity, 0.98);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
      canvas.style.visibility = 'visible';
      ready = true;
      if (!reduced) wake();
      else last = 0;
    }

    function onMove(event) {
      if (!active || motion.matches) return;
      const bounds = canvas.getBoundingClientRect();
      pointer.x = event.clientX-bounds.left;
      pointer.y = event.clientY-bounds.top;
      pointer.inside = pointer.x>=0 && pointer.x<=bounds.width && pointer.y>=0 && pointer.y<=bounds.height;
      wake();
    }

    function onClick(event) {
      if (event.button !== 0 || motion.matches) return;
      onMove(event);
      if (!active || !pointer.inside) return;
      flare = { x: pointer.x, y: pointer.y, start: time };
      wake();
    }

    function resetClock() {
      last = 0;
      wake();
    }

    function onContextLost(event) {
      event.preventDefault();
      cancelAnimationFrame(raf);
      raf = 0;
      resources = null;
      ready = false;
      canvas.style.visibility = 'hidden';
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      resetClock();
    });
    observer.observe(host);
    const listeners = new AbortController();
    const options = { signal: listeners.signal, passive: true };
    host.addEventListener('pointermove', onMove, options);
    host.addEventListener('pointerleave', () => { pointer.inside = false; }, options);
    host.addEventListener('click', onClick, options);
    document.addEventListener('visibilitychange', resetClock, options);
    motion.addEventListener('change', resetClock, options);
    canvas.addEventListener('webglcontextlost', onContextLost, { signal: listeners.signal });
    canvas.addEventListener('webglcontextrestored', initialize, options);
    initialize();

    return {
      setLayout,
      setActive,
      get active() { return active && ready; },
      dispose() {
        cancelAnimationFrame(raf);
        observer.disconnect();
        listeners.abort();
        if (!resources || gl.isContextLost()) return;
        gl.deleteVertexArray(resources.vao);
        gl.deleteTexture(resources.fieldTexture);
        gl.deleteTexture(resources.paletteTexture);
        gl.deleteProgram(resources.surface.program);
      }
    };
  };
})();
