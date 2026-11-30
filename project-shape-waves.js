// Shape Waves shaders supplied from React Bits. Uses the native WebGPU API for this static site.
(() => {
'use strict';
const INTRO_BAND = 0.2;
const INTRO_WARP = 0.3;
const INTRO_JITTER = 0.16;
const INTRO_END = 1 + INTRO_WARP + INTRO_JITTER + INTRO_BAND;

const NOISE_WGSL = `
fn mod289v3(x: vec3f) -> vec3f { return x - floor(x * (1.0 / 289.0)) * 289.0; }
fn mod289v4(x: vec4f) -> vec4f { return x - floor(x * (1.0 / 289.0)) * 289.0; }
fn permute(x: vec4f) -> vec4f { return mod289v4(((x * 34.0) + 10.0) * x); }
fn taylorInvSqrt(r: vec4f) -> vec4f { return 1.79284291400159 - 0.85373472095314 * r; }
fn fadeCurve(t: vec3f) -> vec3f { return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }

fn cnoise(P: vec3f) -> f32 {
  var Pi0 = floor(P);
  var Pi1 = Pi0 + vec3f(1.0);
  Pi0 = mod289v3(Pi0);
  Pi1 = mod289v3(Pi1);
  let Pf0 = fract(P);
  let Pf1 = Pf0 - vec3f(1.0);
  let ix = vec4f(Pi0.x, Pi1.x, Pi0.x, Pi1.x);
  let iy = vec4f(Pi0.yy, Pi1.yy);
  let iz0 = Pi0.zzzz;
  let iz1 = Pi1.zzzz;

  let ixy = permute(permute(ix) + iy);
  let ixy0 = permute(ixy + iz0);
  let ixy1 = permute(ixy + iz1);

  var gx0 = ixy0 * (1.0 / 7.0);
  var gy0 = fract(floor(gx0) * (1.0 / 7.0)) - 0.5;
  gx0 = fract(gx0);
  let gz0 = vec4f(0.5) - abs(gx0) - abs(gy0);
  let sz0 = step(gz0, vec4f(0.0));
  gx0 -= sz0 * (step(vec4f(0.0), gx0) - 0.5);
  gy0 -= sz0 * (step(vec4f(0.0), gy0) - 0.5);

  var gx1 = ixy1 * (1.0 / 7.0);
  var gy1 = fract(floor(gx1) * (1.0 / 7.0)) - 0.5;
  gx1 = fract(gx1);
  let gz1 = vec4f(0.5) - abs(gx1) - abs(gy1);
  let sz1 = step(gz1, vec4f(0.0));
  gx1 -= sz1 * (step(vec4f(0.0), gx1) - 0.5);
  gy1 -= sz1 * (step(vec4f(0.0), gy1) - 0.5);

  var g000 = vec3f(gx0.x, gy0.x, gz0.x);
  var g100 = vec3f(gx0.y, gy0.y, gz0.y);
  var g010 = vec3f(gx0.z, gy0.z, gz0.z);
  var g110 = vec3f(gx0.w, gy0.w, gz0.w);
  var g001 = vec3f(gx1.x, gy1.x, gz1.x);
  var g101 = vec3f(gx1.y, gy1.y, gz1.y);
  var g011 = vec3f(gx1.z, gy1.z, gz1.z);
  var g111 = vec3f(gx1.w, gy1.w, gz1.w);

  let norm0 = taylorInvSqrt(vec4f(dot(g000, g000), dot(g010, g010), dot(g100, g100), dot(g110, g110)));
  g000 *= norm0.x;
  g010 *= norm0.y;
  g100 *= norm0.z;
  g110 *= norm0.w;
  let norm1 = taylorInvSqrt(vec4f(dot(g001, g001), dot(g011, g011), dot(g101, g101), dot(g111, g111)));
  g001 *= norm1.x;
  g011 *= norm1.y;
  g101 *= norm1.z;
  g111 *= norm1.w;

  let n000 = dot(g000, Pf0);
  let n100 = dot(g100, vec3f(Pf1.x, Pf0.yz));
  let n010 = dot(g010, vec3f(Pf0.x, Pf1.y, Pf0.z));
  let n110 = dot(g110, vec3f(Pf1.xy, Pf0.z));
  let n001 = dot(g001, vec3f(Pf0.xy, Pf1.z));
  let n101 = dot(g101, vec3f(Pf1.x, Pf0.y, Pf1.z));
  let n011 = dot(g011, vec3f(Pf0.x, Pf1.yz));
  let n111 = dot(g111, Pf1);

  let f = fadeCurve(Pf0);
  let nz = mix(vec4f(n000, n100, n010, n110), vec4f(n001, n101, n011, n111), f.z);
  let ny = mix(nz.xy, nz.zw, f.y);
  return 2.2 * mix(ny.x, ny.y, f.x);
}

fn fbm(p: vec3f) -> f32 {
  var total = 0.0;
  var amplitude = 1.0;
  var weight = 0.0;
  var frequency = 1.0;
  for (var i = 0; i < 2; i++) {
    total += amplitude * cnoise(p * frequency);
    weight += amplitude;
    amplitude *= 0.5;
    frequency *= 2.0;
  }
  return total / weight;
}
`;

const SCENE_SHADER = `
struct Params {
  resolution: vec4f,
  placement: vec4f,
  grid: vec4f,
  field: vec4f,
  motion: vec4f,
  color: vec4f,
  hover: vec4f,
  background: vec4f,
}
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var maskTexture: texture_2d<f32>;
@group(0) @binding(2) var maskSampler: sampler;
@group(0) @binding(3) var<storage, read> charges: array<f32>;

const SEED = vec2f(12.9898, 78.233);
const GLOW_THRESHOLD = 0.6;
${NOISE_WGSL}

fn sdIsoscelesTriangle(point: vec2f, q: vec2f) -> f32 {
  let p = vec2f(abs(point.x), point.y);
  let a = p - q * clamp(dot(p, q) / dot(q, q), 0.0, 1.0);
  let b = p - q * vec2f(clamp(p.x / q.x, 0.0, 1.0), 1.0);
  let s = -sign(q.y);
  let d = min(vec2f(dot(a, a), s * (p.x * q.y - p.y * q.x)), vec2f(dot(b, b), s * (p.y - q.y)));
  return -sqrt(d.x) * sign(d.y);
}

fn shapeDistance(p: vec2f, shape: i32, c: f32) -> f32 {
  if (shape == 0) { return max(abs(p.x), abs(p.y)) - c; }
  if (shape == 1) { return length(p) - c; }
  return sdIsoscelesTriangle(vec2f(p.x, p.y + c), vec2f(c, 2.0 * c));
}

fn hash21(p: vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453);
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let resolution = params.resolution.xy;
  let cellPx = params.grid.x;
  let dotSize = params.grid.y;
  let mode = i32(params.grid.z + 0.5);
  let cols = i32(params.grid.w + 0.5);
  let background = params.background.rgb;
  let toSurface = params.hover.w < 0.5;

  let pixel = uv * resolution;
  let origin = params.placement.xy;
  let rows = i32(params.placement.z + 0.5);
  let cell = floor((pixel - origin) / cellPx);
  if (cell.y < 0.0 || i32(cell.y) >= rows || cell.x < 0.0 || i32(cell.x) >= cols) {
    return vec4f(background, select(0.0, 1.0, toSurface));
  }
  let center = origin + (cell + 0.5) * cellPx;
  let local = (pixel - center) / (cellPx * 0.5);
  let cellUv = center / resolution;

  if (params.motion.z > 0.5 && textureSampleLevel(maskTexture, maskSampler, cellUv, 0.0).r > 0.5) {
    return vec4f(background, select(0.0, 1.0, toSurface));
  }

  var level = 1.0;
  let fade = params.motion.w;
  if (fade > 0.0) {
    let q = abs(uv * 2.0 - 1.0);
    let radius = pow(pow(q.x, 2.5) + pow(q.y, 2.5), 1.0 / 2.5) / pow(2.0, 1.0 / 2.5);
    level = 1.0 - smoothstep(max(0.0, 1.0 - fade * 2.2), 1.0, radius);
  }
  let noise = fbm(vec3f((center + params.motion.xy) / params.field.x + SEED, params.field.w));
  let tone = clamp((noise * 0.5 + 0.5 - params.field.y) * params.field.z + 0.5, 0.0, 1.0);
  let band = i32(min(tone, 0.999999) * 3.0);

  var charge = 0.0;
  let index = i32(cell.y) * cols + i32(cell.x);
  if (index >= 0 && index < i32(arrayLength(&charges))) { charge = charges[index]; }
  let stepped = (band + i32(clamp(charge, 0.0, 0.999) * 3.0)) % 3;

  var shape = 2 - stepped;
  var size = dotSize;
  if (mode != 0) {
    shape = mode - 1;
    size = dotSize * mix(0.45, 1.0, f32(stepped) / 2.0);
  }
  let introProgress = params.placement.w;
  var front = 0.0;
  if (introProgress < ${INTRO_END.toFixed(2)}) {
    let radial = length((center - resolution * 0.5) / (resolution * 0.5)) * 0.70710678;
    let warp = cnoise(vec3f(cellUv * vec2f(3.2, 2.4) + SEED, 4.7)) * ${INTRO_WARP.toFixed(2)};
    let jitter = hash21(cell) * ${INTRO_JITTER.toFixed(2)};
    let spread = radial + warp + jitter + ${INTRO_WARP.toFixed(2)};
    let band = ${INTRO_BAND.toFixed(2)} * (0.6 + 0.8 * hash21(cell + vec2f(17.0, 9.0)));
    let t = clamp((introProgress - spread) / band, 0.0, 1.0);
    if (t <= 0.0) {
      return vec4f(background, select(0.0, 1.0, toSurface));
    }
    let back = t - 1.0;
    size = max(size * (1.0 + 2.70158 * back * back * back + 1.70158 * back * back), 0.02);
    front = 1.0 - smoothstep(0.0, 1.0, abs(introProgress - spread) / band);
  }
  let aa = 2.0 / cellPx;
  let coverage = smoothstep(aa, -aa, shapeDistance(local, shape, size));

  let tint = mix(params.color.rgb, params.hover.rgb, max(smoothstep(0.15, 0.85, charge), front * 0.35));

  let rgb = mix(background, tint, coverage * level);
  if (toSurface) { return vec4f(rgb, 1.0); }
  let luminance = dot(tint * level, vec3f(0.2126, 0.7152, 0.0722));
  let glow = max(0.0, (luminance - GLOW_THRESHOLD) / (1.0 - GLOW_THRESHOLD)) * coverage;
  return vec4f(rgb, glow);
}
`;

const BLUR_SHADER = `
struct Blur { direction: vec4f }
@group(0) @binding(0) var<uniform> blur: Blur;
@group(0) @binding(1) var sourceTexture: texture_2d<f32>;
@group(0) @binding(2) var sourceSampler: sampler;

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let sigma = blur.direction.z;
  let radius = i32(ceil(3.0 * sigma));
  var sum = vec3f(0.0);
  var weight = 0.0;
  for (var i = -radius; i <= radius; i++) {
    let offset = f32(i);
    let w = exp(-(offset * offset) / (2.0 * sigma * sigma));
    let sample = textureSampleLevel(sourceTexture, sourceSampler, uv + offset * blur.direction.xy, 0.0);
    sum += select(sample.rgb, sample.rgb * sample.a, blur.direction.w > 0.5) * w;
    weight += w;
  }
  return vec4f(sum / weight, 1.0);
}
`;

const COMPOSITE_SHADER = `
struct Composite { strength: vec4f }
@group(0) @binding(0) var<uniform> composite: Composite;
@group(0) @binding(1) var sceneTexture: texture_2d<f32>;
@group(0) @binding(2) var glowTexture: texture_2d<f32>;
@group(0) @binding(3) var linearSampler: sampler;

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let scene = textureSampleLevel(sceneTexture, linearSampler, uv, 0.0).rgb;
  let glow = textureSampleLevel(glowTexture, linearSampler, uv, 0.0).rgb;
  return vec4f(scene + glow * composite.strength.x, 1.0);
}
`;

const vertexShader = `
@vertex fn vs_main(@builtin(vertex_index) index: u32) -> VertexOutput {
  let point = vec2f(f32((index << 1u) & 2u), f32(index & 2u));
  var result: VertexOutput;
  result.position = vec4f(point * 2.0 - 1.0, 0.0, 1.0);
  result.uv = vec2f(point.x, 1.0 - point.y);
  return result;
}
struct VertexOutput {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f
};
`;

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const INTERMEDIATE_FORMAT = 'rgba8unorm';
let devicePromise;

function getDevice() {
  return devicePromise ??= (async () => {
    const adapter = await navigator.gpu?.requestAdapter();
    return adapter?.requestDevice();
  })();
}

function drawCutout(root, width, height) {
  const mask = document.createElement('canvas');
  const scale = Math.min(1, 1024 / Math.max(width, height));
  mask.width = Math.max(1, Math.round(width * scale));
  mask.height = Math.max(1, Math.round(height * scale));
  const section = root.closest('section');
  const bounds = section.getBoundingClientRect();
  const title = section.querySelector('h2').getBoundingClientRect();
  const grid = section.querySelector('.project-grid').getBoundingClientRect();
  const portrait = innerWidth <= 760;
  const top = portrait ? Math.max(18, title.top - bounds.top - 154) : title.bottom - bounds.top + 12;
  const bottom = portrait ? title.top - bounds.top - 14 : grid.top - bounds.top - 10;
  const band = Math.max(30, Math.min(bottom - top, bounds.height * .19)) / bounds.height * mask.height;
  const center = ((top + bottom) * 0.5 / bounds.height) * mask.height;
  const context = mask.getContext('2d');
  const text = root.dataset.text;
  let font = band * 1.18;
  const fontFamily = 'Geist, "Geist Sans", system-ui, sans-serif';
  context.font = '500 ' + font + 'px ' + fontFamily;
  const maxWidth = mask.width * .88;
  if (context.measureText(text).width > maxWidth) {
    font *= maxWidth / context.measureText(text).width;
    context.font = '500 ' + font + 'px ' + fontFamily;
  }
  context.fillStyle = '#fff';
  context.textAlign = 'center';
  const ink = context.measureText(text);
  context.fillText(text, (mask.width + ink.actualBoundingBoxLeft - ink.actualBoundingBoxRight) / 2,
    center + (ink.actualBoundingBoxAscent - ink.actualBoundingBoxDescent) / 2);
  return mask;
}

function staticField(root, canvas) {
  const render = () => {
    canvas.width = Math.max(1, root.clientWidth);
    canvas.height = Math.max(1, root.clientHeight);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#003f4d';
    for (let y = 2; y < canvas.height; y += 10) {
      for (let x = 2; x < canvas.width; x += 10) {
        const tone = Math.sin(y * .014 + Math.cos(x * .009)) + Math.cos(x * .013 + y * .012);
        ctx.globalAlpha = .35 + (tone + 2) * .15;
        if (tone > .5) ctx.fillRect(x, y, 6, 6);
        else {
          ctx.beginPath();
          if (tone < -.55) {
            ctx.moveTo(x + 3, y);
            ctx.lineTo(x + 7, y + 7);
            ctx.lineTo(x, y + 7);
          } else ctx.arc(x + 3, y + 3, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(drawCutout(root, canvas.width, canvas.height), 0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'source-over';
    root.dataset.ready = 'static';
  };
  new ResizeObserver(render).observe(root);
  render();
}

async function mount(root) {
  const canvas = root.querySelector('canvas');
  const device = await getDevice();
  if (!device) {
    staticField(root, canvas);
    return;
  }
  const gpu = canvas.getContext('webgpu');
  if (!gpu) {
    staticField(root, canvas);
    return;
  }
  const format = navigator.gpu.getPreferredCanvasFormat();
  gpu.configure({ device, format, alphaMode: 'opaque' });
  const pipeline = (source, targetFormat) => {
    const module = device.createShaderModule({code: vertexShader + source});
    return device.createRenderPipelineAsync({
      layout: 'auto', vertex: {module, entryPoint: 'vs_main'},
      fragment: {module, entryPoint: 'fs_main', targets: [{format: targetFormat}]}
    });
  };
  let scene, blur, composite;
  try {
    [scene, blur, composite] = await Promise.all([
      pipeline(SCENE_SHADER, INTERMEDIATE_FORMAT), pipeline(BLUR_SHADER, INTERMEDIATE_FORMAT), pipeline(COMPOSITE_SHADER, format)
    ]);
  } catch (error) {
    console.warn('Shape Waves render initialization:', error);
    const replacement = canvas.cloneNode();
    canvas.replaceWith(replacement);
    staticField(root, replacement);
    return;
  }

  const write = (buffer, values) => device.queue.writeBuffer(buffer, 0, new Float32Array(values));
  const uniform = size => device.createBuffer({size, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST});
  const params = uniform(128);
  const blurX = uniform(16);
  const blurY = uniform(16);
  const compositeStrength = uniform(16);
  write(compositeStrength, [.7, 0, 0, 0]);
  const linear = device.createSampler({minFilter:'linear',magFilter:'linear'});
  const color = [0, 63/255, 77/255, 1];
  const hoverColor = [0, 218/255, 1, 1];
  const background = [7/255, 10/255, 19/255, 1];
  const storageEntry = (binding, buffer) => ({binding,resource:{buffer}});
  const entry = (binding, resource) => ({binding,resource});
  const makeGroup = (program, entries) => device.createBindGroup({layout:program.getBindGroupLayout(0), entries});
  let bindings;
  let targets = [];
  let chargeBuffer;
  let heights;
  let previous;
  let charges;
  let cell, columns, rows, insetX, insetY, cssWidth, cssHeight;
  let pointer = null;
  let charged = false;
  let visible = root.getBoundingClientRect().bottom > 0 && root.getBoundingClientRect().top < innerHeight;
  let raf = 0;
  let clock = 0;
  let last = 0;
  let backlog = 0;

  function wake() {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(draw);
  }

  function resize() {
    cssWidth = Math.max(1, root.clientWidth);
    cssHeight = Math.max(1, root.clientHeight);
    const dpr = Math.min(devicePixelRatio || 1, 2, 2400 / Math.max(cssWidth, cssHeight));
    canvas.width = Math.max(1, Math.round(cssWidth * dpr));
    canvas.height = Math.max(1, Math.round(cssHeight * dpr));
    const width = canvas.width;
    const height = canvas.height;
    columns = Math.max(1, Math.round(cssWidth / 10));
    cell = width / columns;
    rows = Math.max(1, Math.floor(height / cell));
    insetX = (width - columns * cell) / 2;
    insetY = (height - rows * cell) / 2;
    heights = new Float32Array(columns * rows);
    previous = new Float32Array(heights.length);
    charges = new Float32Array(heights.length);
    charged = false;
    backlog = 0;
    pointer = null;

    for (const texture of targets) texture.destroy();
    chargeBuffer?.destroy();
    chargeBuffer = device.createBuffer({size: charges.byteLength,usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST});
    const texture = (w, h) => device.createTexture({
      size: [w,h], format: INTERMEDIATE_FORMAT,
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_DST
    });
    const mask = drawCutout(root, width, height);
    const maskTex = texture(mask.width,mask.height);
    device.queue.copyExternalImageToTexture({source:mask}, {texture:maskTex}, [mask.width,mask.height]);
    const halfWidth = Math.ceil(width/2);
    const halfHeight = Math.ceil(height/2);
    const main = texture(width,height);
    const glowA = texture(halfWidth,halfHeight);
    const glowB = texture(halfWidth,halfHeight);
    targets = [maskTex, main, glowA, glowB];
    write(blurX,[1/halfWidth, 0, 4, 1]);
    write(blurY,[0, 1/halfHeight, 4, 0]);
    bindings = {
      main, glowA, glowB,
      scene:makeGroup(scene,[storageEntry(0,params),entry(1,maskTex.createView()),entry(2,linear),storageEntry(3,chargeBuffer)]),
      x:makeGroup(blur,[storageEntry(0,blurX),entry(1,main.createView()),entry(2,linear)]),
      y:makeGroup(blur,[storageEntry(0,blurY),entry(1,glowA.createView()),entry(2,linear)]),
      composite:makeGroup(composite,[storageEntry(0,compositeStrength),entry(1,main.createView()),entry(2,glowB.createView()),entry(3,linear)])
    };
    wake();
  }

  function stepRipples() {
    let peak = 0;
    for (let y=0; y<rows; y++) {
      const up = Math.max(0,y-1)*columns;
      const down = Math.min(rows-1,y+1)*columns;
      const row = y*columns;
      for (let x=0; x<columns; x++) {
        const i = row+x;
        const left = row+Math.max(0,x-1);
        const right = row+Math.min(columns-1,x+1);
        const height = heights[i];
        const laplacian = heights[left]+heights[right]+heights[up+x]+heights[down+x]-4*height;
        const next = (height+(height-previous[i])*.94+.42*laplacian)*.972;
        previous[i] = next;
        peak = Math.max(peak,charges[i]=Math.max(0,Math.min(1,next)));
      }
    }
    [previous, heights] = [heights, previous];
    if (peak < .01) {
      heights.fill(0);
      previous.fill(0);
      charges.fill(0);
      charged = false;
    }
  }

  function splash(event) {
    if (!visible || motion.matches || !bindings) return;
    const bounds = root.getBoundingClientRect();
    const x = event.clientX-bounds.left;
    const y = event.clientY-bounds.top;
    if (x<0 || x>=cssWidth || y<0 || y>=cssHeight) {
      pointer = null;
      return;
    }
    const now = performance.now();
    const speed = pointer ? Math.hypot(x-pointer.x,y-pointer.y)*1000/Math.max(8,now-pointer.at) : 0;
    pointer = {x,y,at:now};
    const strength = Math.min(1,.22+speed*.0006)*.4;
    const cx = (x*canvas.width/cssWidth-insetX)/cell-.5;
    const cy = (y*canvas.height/cssHeight-insetY)/cell-.5;
    const sigma = 2;
    const reach = 5;
    for (let row=Math.max(0,Math.floor(cy-reach)); row<=Math.min(rows-1,Math.ceil(cy+reach)); row++) {
      for (let col=Math.max(0,Math.floor(cx-reach)); col<=Math.min(columns-1,Math.ceil(cx+reach)); col++) {
        const bump = strength*Math.exp(-((col-cx)**2+(row-cy)**2)/(2*sigma*sigma));
        const i = row*columns+col;
        heights[i] = Math.min(1.2,heights[i]+bump);
      }
    }
    charged = true;
    wake();
  }

  function draw(now) {
    raf = 0;
    if (!bindings || !visible || document.hidden) {
      last = 0;
      return;
    }
    const reduce = motion.matches;
    const dt = last ? Math.min(.1,(now-last)/1000) : 0;
    last = reduce ? 0 : now;
    if (!reduce) clock += dt;
    if (charged && !reduce) {
      backlog = Math.min(backlog+dt, 4/60);
      while (charged && backlog >= 1/60) {
        backlog -= 1/60;
        stepRipples();
      }
      device.queue.writeBuffer(chargeBuffer,0,charges);
    }
    write(params,[
      canvas.width, canvas.height, 0, 0,
      insetX,insetY,rows,reduce ? INTRO_END : Math.min(INTRO_END,clock/1.6*INTRO_END),
      cell,.75,0,columns,32*cell,.54,2.8,clock*.1,0,0,1,.25,
      ...color,...hoverColor,...background
    ]);
    const encoder = device.createCommandEncoder();
    const pass = (program,group,dst) => {
      const render = encoder.beginRenderPass({colorAttachments:[
        {view:dst.createView(),clearValue:{r:0,g:0,b:0,a:1},loadOp:'clear',storeOp:'store'}
      ]});
      render.setPipeline(program);
      render.setBindGroup(0,group);
      render.draw(3);
      render.end();
    };
    pass(scene,bindings.scene,bindings.main);
    pass(blur,bindings.x,bindings.glowA);
    pass(blur,bindings.y,bindings.glowB);
    pass(composite,bindings.composite,gpu.getCurrentTexture());
    device.queue.submit([encoder.finish()]);
    root.dataset.ready = 'webgpu';
    if (!reduce) wake();
  }

  const intersection = new IntersectionObserver(([state]) => {
    visible = state.intersectionRatio >= .01;
    last = 0;
    if (!visible) pointer = null;
    wake();
  },{threshold:.01});
  intersection.observe(root);
  const observer = new ResizeObserver(resize);
  observer.observe(root);
  const section = root.closest('section');
  observer.observe(section.querySelector('.project-grid'));
  document.fonts.ready.then(resize);
  document.addEventListener('visibilitychange',() => { last = 0; wake(); });
  motion.addEventListener('change',() => {
    if (motion.matches && chargeBuffer) {
      heights.fill(0);
      previous.fill(0);
      charges.fill(0);
      device.queue.writeBuffer(chargeBuffer,0,charges);
      charged = false;
    }
    wake();
  });
  window.addEventListener('pointermove',splash,{passive:true});
  resize();
}

const boot = new IntersectionObserver((entries, observer) => {
  for (const {target,intersectionRatio} of entries) {
    if (intersectionRatio < .01) continue;
    observer.unobserve(target);
    mount(target).catch(error => {
      console.warn('Shape Waves:',error);
      const canvas = target.querySelector('canvas');
      const replacement = canvas.cloneNode();
      canvas.replaceWith(replacement);
      staticField(target,replacement);
    });
  }
},{threshold:.01});
document.querySelectorAll('.project-shape-waves').forEach(section=>boot.observe(section));


})();
