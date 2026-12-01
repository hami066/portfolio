const titles=['菜鸟 · 数字人服务官','Prism AI · 视觉设计工坊','蚂蚁庄园 · 视觉生产 Agent','部分过往作品','本地部署 · LoRA 训练','Vibe Coding','关于霁野'];
const requested=Number(new URLSearchParams(location.search).get('id'));const id=Number.isInteger(requested)&&requested>=1&&requested<=7?requested:1;
const sizes = [[1300,17953],[1080,17603],[1920,24564],[1920,7116],[1920,5025],[1920,9369],[2315,1016]];
const workbenchCases = [
  { slug: 'guoran', splitY: 15051 },
  { slug: 'prism', splitY: 12628 },
  { slug: 'chick', splitY: 15855 },
];
const workbench = workbenchCases[id - 1];
const documentWidth = [2600, 2160, 2880][id - 1];
const highResolutionWidth = id === 1 ? undefined : documentWidth;
const [imageWidth, imageHeight] = sizes[id - 1];
const firstHeight = workbench?.splitY ?? imageHeight;
const updatedProjectImages = { 1: '7-20261130', 4: '10-20261130', 5: '11-revised', 6: '12-spaced' };
const projectImage = updatedProjectImages[id] ?? String(id + 6);
const detailCover = [
  { file: 'more-work-partial-detail.webp', width: 1575, height: 998, trim: 0 },
  { file: 'more-work-lora-detail.webp', width: 1920, height: 717, trim: 662, tone: 'lora' },
  { file: 'more-work-vibe-detail.webp', width: 1920, height: 806, trim: 0, tone: 'vibe' },
][id - 4];
const projectTiles = {"8-before":[[1400,"project-8-before-part-1.webp"],[1400,"project-8-before-part-2.webp"],[1400,"project-8-before-part-3.webp"],[1400,"project-8-before-part-4.webp"],[1400,"project-8-before-part-5.webp"],[1400,"project-8-before-part-6.webp"],[1400,"project-8-before-part-7.webp"],[1400,"project-8-before-part-8.webp"],[1400,"project-8-before-part-9.webp"],[28,"project-8-before-part-10.webp"]],"8-after":[[1400,"project-8-after-part-1.webp"],[1400,"project-8-after-part-2.webp"],[1400,"project-8-after-part-3.webp"],[775,"project-8-after-part-4.webp"]],"9-before":[[1400,"project-9-before-part-1.webp"],[1400,"project-9-before-part-2.webp"],[1400,"project-9-before-part-3.webp"],[1400,"project-9-before-part-4.webp"],[1400,"project-9-before-part-5.webp"],[1400,"project-9-before-part-6.webp"],[1400,"project-9-before-part-7.webp"],[1400,"project-9-before-part-8.webp"],[1400,"project-9-before-part-9.webp"],[1400,"project-9-before-part-10.webp"],[1400,"project-9-before-part-11.webp"],[455,"project-9-before-part-12.webp"]],"9-after":[[1400,"project-9-after-part-1.webp"],[1400,"project-9-after-part-2.webp"],[1400,"project-9-after-part-3.webp"],[1400,"project-9-after-part-4.webp"],[1400,"project-9-after-part-5.webp"],[1400,"project-9-after-part-6.webp"],[309,"project-9-after-part-7.webp"]],"11-revised":[[1400,"project-11-revised-part-1-20261201.webp"],[1286,"project-11-revised-part-2-20261201.webp"],[1429,"project-11-revised-part-3.webp"],[910,"project-11-part-4.webp"]],"13":[[1016,"project-13.webp"]],"7-20261130-before":[[1400,"project-7-20261130-before-part-1.webp"],[1400,"project-7-20261130-before-part-2.webp"],[1400,"project-7-20261130-before-part-3.webp"],[1400,"project-7-20261130-before-part-4.webp"],[1400,"project-7-20261130-before-part-5.webp"],[1400,"project-7-20261130-before-part-6.webp"],[1400,"project-7-20261130-before-part-7.webp"],[1400,"project-7-20261130-before-part-8.webp"],[1400,"project-7-20261130-before-part-9.webp"],[1400,"project-7-20261130-before-part-10-20261201.webp"],[1051,"project-7-20261130-before-part-11.webp"]],"7-20261130-after":[[1400,"project-7-20261130-after-part-1.webp"],[1400,"project-7-20261130-after-part-2.webp"],[102,"project-7-20261130-after-part-3.webp"]],"10-20261130":[[1400,"project-10-20261130-part-1.webp"],[1400,"project-10-20261130-part-2.webp"],[1400,"project-10-20261130-part-3.webp"],[1400,"project-10-20261130-part-4.webp"],[1400,"project-10-20261130-part-5.webp"],[116,"project-10-20261130-part-6.webp"]],"12-spaced":[[1400,"project-12-spaced-part-1.webp"],[1400,"project-12-spaced-part-2.webp"],[1400,"project-12-spaced-part-3.webp"],[1400,"project-12-spaced-part-4.webp"],[1400,"project-12-spaced-part-5.webp"],[1400,"project-12-spaced-part-6.webp"],[969,"project-12-spaced-part-7.webp"]]};
const documentBody = document.querySelector('#document');
if (documentWidth) documentBody.style.maxWidth = documentWidth + 'px';
const firstImage = document.querySelector('#long-image');
const firstOverlay = document.querySelector('#video-hotspots');
const firstSegment = document.createElement('div');
firstSegment.className = 'project-segment';
firstSegment.append(firstImage, firstOverlay);

let primaryImage = firstImage;
let primaryReady = false;
const lookAhead = 1500;
const pendingImages = new Map();
const overviewImages = new Map();
const updatedOverviewFiles = {"7-20261130-before": "project-7-20261130-before-scroll-preview-20261201.webp", "11-revised": "project-11-revised-scroll-preview-20261201.webp"};
const pendingUpgrades = new Map();
let upgradeTimer;
let activeUpgrade;

function loadOverviewImages() {
  for (const [image, filename] of Array.from(overviewImages).reverse()) {
    const bounds = image.closest('.project-segment').getBoundingClientRect();
    if (!primaryReady && bounds.top < innerHeight && bounds.bottom > 0) image.fetchPriority = 'high';
    image.src = 'assets/' + filename;
  }
  overviewImages.clear();
}

function schedulePreview(image) {
  const filename = pendingImages.get(image);
  if (!filename) return;
  pendingImages.delete(image);
  previewObserver.unobserve(image);
  image.src = 'assets/' + filename;
}

const previewObserver = new IntersectionObserver(entries => {
  const bounds = primaryImage.getBoundingClientRect();
  if (!primaryReady && bounds.bottom > 0 && bounds.top < innerHeight) return;
  loadOverviewImages();
  for (const entry of entries) {
    if (entry.isIntersecting) schedulePreview(entry.target);
  }
}, { rootMargin: lookAhead + 'px 0px' });

function primaryLoaded() {
  if (primaryReady) return;
  primaryReady = true;
  for (const image of pendingImages.keys()) {
    const bounds = image.getBoundingClientRect();
    if (bounds.bottom >= -lookAhead && bounds.top <= innerHeight + lookAhead) schedulePreview(image);
  }
  loadOverviewImages();
}

function visibleTile(image) {
  const bounds = image.getBoundingClientRect();
  return bounds.bottom > 70 && bounds.top < innerHeight;
}

function scheduleUpgrade() {
  if (activeUpgrade && !visibleTile(activeUpgrade.image)) {
    activeUpgrade.sharp.removeAttribute('src');
    activeUpgrade = null;
  }
  clearTimeout(upgradeTimer);
  upgradeTimer = setTimeout(upgradeVisibleTile, 650);
}

async function upgradeVisibleTile() {
  if (activeUpgrade) return;
  const image = Array.from(pendingUpgrades.keys()).find(visibleTile);
  if (!image) return;
  const sharp = new Image();
  sharp.fetchPriority = 'low';
  const job = { image, sharp };
  activeUpgrade = job;
  for (const filename of pendingUpgrades.get(image)) {
    if (image.currentSrc.endsWith('/' + filename)) break;
    sharp.src = 'assets/' + filename;
    try {
      await sharp.decode();
    } catch {
      if (activeUpgrade !== job) return;
      continue;
    }
    if (activeUpgrade !== job) return;
    sharp.id = image.id;
    sharp.className = image.className;
    sharp.width = Number(image.getAttribute('width'));
    sharp.height = Number(image.getAttribute('height'));
    sharp.alt = image.alt;
    sharp.decoding = 'async';
    sharp.style.aspectRatio = image.style.aspectRatio;
    image.replaceWith(sharp);
    break;
  }
  pendingUpgrades.delete(image);
  activeUpgrade = null;
  scheduleUpgrade();
}

window.addEventListener('scroll', scheduleUpgrade, { passive: true });
window.addEventListener('resize', scheduleUpgrade);

const firstMobile = {
  1: 'project-7-20261130-before-part-1-first-mobile.webp',
  2: 'project-8-before-part-1-first-mobile.webp',
  3: 'project-9-before-part-1-first-mobile.webp',
};
function appendProjectImages(segment, key, height, alt, immediateImage) {
  const rows = projectTiles[key] ?? [[height, 'project-' + key + '.webp']];
  if (rows.length > 1) {
    const overview = document.createElement('div');
    overview.className = 'project-segment__overview';
    overview.setAttribute('aria-hidden', 'true');
    const thumbnail = document.createElement('img');
    thumbnail.alt = '';
    thumbnail.decoding = 'async';
    thumbnail.fetchPriority = 'auto';
    overview.append(thumbnail);
    segment.append(overview);
    overviewImages.set(thumbnail, updatedOverviewFiles[key] ?? 'project-' + key + '-scroll-preview.webp');
  }

  rows.forEach(([rowHeight, filename], index) => {
    const image = index === 0 && immediateImage ? immediateImage : document.createElement('img');
    const critical = image === primaryImage;
    image.width = imageWidth;
    image.height = rowHeight;
    image.style.aspectRatio = imageWidth + ' / ' + rowHeight;
    image.alt = rows.length === 1 ? alt : alt + '（第 ' + (index + 1) + ' 段）';
    image.dataset.tilePending = '';
    image.decoding = 'async';
    image.fetchPriority = critical ? 'high' : 'auto';

    const preview = critical && innerWidth <= 680 && firstMobile[id] ? firstMobile[id] : filename;
    const native = filename.replace('.webp', '-lossless.webp');
    const high = filename.replace('.webp', '-hd.webp');
    const fallback = preview === filename ? [native] : [filename, native];
    image.addEventListener('load', () => {
      delete image.dataset.tilePending;
      if (critical) primaryLoaded();
      pendingUpgrades.set(image, highResolutionWidth && innerWidth >= 1280 ? [high, native] : [native]);
      scheduleUpgrade();
    }, { once: true });
    image.addEventListener('error', () => {
      const retry = fallback.shift();
      if (retry) image.src = 'assets/' + retry;
      else if (critical) primaryLoaded();
    });
    segment.append(image);
    if (critical) {
      image.src = 'assets/' + preview;
    } else {
      pendingImages.set(image, preview);
      previewObserver.observe(image);
    }
  });
}

if (detailCover) {
  const cover = document.createElement('div');
  cover.className = 'project-detail-cover';
  const image = document.createElement('img');
  primaryImage = image;
  image.width = detailCover.width;
  image.height = detailCover.height;
  image.alt = titles[id - 1] + '封面';
  image.fetchPriority = 'high';
  image.addEventListener('load', primaryLoaded, { once: true });
  image.addEventListener('error', primaryLoaded, { once: true });
  cover.append(image);
  if (detailCover.tone) {
    cover.dataset.posterTone = detailCover.tone;
    const light = image.cloneNode();
    light.className = 'project-card__portrait-light';
    light.alt = '';
    light.setAttribute('aria-hidden', 'true');
    light.fetchPriority = 'low';
    image.addEventListener('load', () => {
      light.src = image.currentSrc;
      cover.append(light);
    }, { once: true });
  }
  image.src = 'assets/' + detailCover.file;
  if (detailCover.trim) {
    firstSegment.classList.add('project-segment--trimmed');
    firstSegment.style.setProperty('--detail-header-crop', detailCover.trim / imageWidth * 100 + '%');
  }
  documentBody.append(cover);
}
if (id === 6) {
  documentBody.append(document.querySelector('#experience-template').content.cloneNode(true));
  document.querySelector('#project-experiences').hidden = false;
}
documentBody.append(firstSegment);

document.title = `${titles[id - 1]} · 霁野`;
document.querySelector('#project-name').textContent = titles[id - 1];
appendProjectImages(firstSegment, `${projectImage}${workbench ? '-before' : ''}`, firstHeight, `${titles[id - 1]}作品介绍${workbench ? '上半部分' : ''}`, firstImage);

let secondSegment;
if (workbench) {
  const href = `workbenches/${workbench.slug}/index.html`;
  const topLink = document.querySelector('#project-workbench');
  topLink.href = href;
  topLink.hidden = false;

  secondSegment = document.createElement('div');
  secondSegment.className = 'project-segment';
  appendProjectImages(secondSegment, `${projectImage}-after`, imageHeight - firstHeight, `${titles[id - 1]}作品介绍下半部分`);
  documentBody.append(secondSegment);
}

if (id === 7) document.body.classList.add('about');
const nextProject = document.querySelector('#next-project');
nextProject.href = `project.html?id=${id === 7 ? 1 : id + 1}`;
nextProject.querySelector('.detail-label').textContent = id === 7 ? '探索第一个作品' : '下一个作品';
// Coordinates refer to the original, unscaled PNG. The overlay scales with it.
const clips=id===1?[
{n:1,title:'动态海报 01',box:[74, 4406, 307, 537]},
{n:2,title:'动态海报 02',box:[391, 4405, 307, 537]},
{n:3,title:'动态海报 03',box:[709, 4405, 307, 537]},
{n:4,title:'动作迁移 01',box:[56, 11427, 212, 257]},
{n:5,title:'动作迁移 02',box:[530, 11427, 456, 257]},
{n:7,title:'TTS + 香薰口播',box:[56, 12959, 212, 263]},
{n:6,title:'TTS + 精油口播',box:[760, 12959, 224, 263]},
{title:'《她从镜中走来》AI 短剧',box:[66, 13409, 748, 421],
 videoFile:'video-short-drama.mp4',posterFile:'poster-short-drama-20261201.webp',label:'播放短剧'}
]:id===2?[{n:8,title:'TVC 汽车广告',box:[119, 16002, 848, 491]}]:[];
const dialog = document.querySelector('#player');
const video = dialog.querySelector('video');
const videoLoading = dialog.querySelector('#video-loading');
const videoError = dialog.querySelector('#video-error');
let lastTrigger;
for (const clip of clips) {
  const [x, y, width, height] = clip.box;
  const inFirstSegment = y < firstHeight;
  const segmentHeight = inFirstSegment ? firstHeight : imageHeight - firstHeight;
  const localY = inFirstSegment ? y : y - firstHeight;
  const button = document.createElement('button');
  button.className = 'video-link';
  button.setAttribute('aria-label', `播放${clip.title}`);
  button.style.cssText = `left:${x / imageWidth * 100}%;top:${localY / segmentHeight * 100}%;width:${width / imageWidth * 100}%;height:${height / segmentHeight * 100}%`;
  button.innerHTML = '<span class="play-circle" aria-hidden="true">▶</span><span class="play-arrow"><b aria-hidden="true">↗</b><span></span></span>';
  button.querySelector('.play-arrow span').textContent = clip.label ?? '点击观看';
  if (clip.label) button.classList.add('video-link--feature');
  button.onclick = () => {
    lastTrigger = button;
    document.querySelector('#video-title').textContent = clip.title;
    videoError.hidden = true;
    videoLoading.hidden = false;
    video.poster = `assets/${clip.posterFile ?? `poster-${clip.n}.jpg`}`;
    video.src = `assets/${clip.videoFile ?? `video-${clip.n}.mp4`}`;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    video.play().catch(() => {
      // Media failures have their own error event. Browser autoplay restrictions
      // still leave the native play control available.
      if (dialog.open && !video.error) videoLoading.hidden = true;
    });
  };
  (inFirstSegment ? firstOverlay : secondSegment).append(button);
}
function showVideoReady() {
  videoLoading.hidden = true;
}
for (const event of ['loadeddata', 'canplay', 'playing', 'ended']) {
  video.addEventListener(event, showVideoReady);
}
video.addEventListener('waiting', () => {
  if (dialog.open && videoError.hidden && !video.paused && !video.ended) {
    videoLoading.hidden = false;
  }
});
video.addEventListener('pause', () => {
  if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) showVideoReady();
});
video.addEventListener('error', () => {
  if (!dialog.open) return;
  showVideoReady();
  videoError.hidden = false;
});
document.querySelector('#close-player').onclick = () => dialog.close();
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  showVideoReady();
  videoError.hidden = true;
  video.pause();
  video.removeAttribute('src');
  video.load();
  document.body.style.overflow = '';
  lastTrigger?.focus({preventScroll: true});
});
document.querySelector('#fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{const button = document.querySelector('#fullscreen');
  const message = '请使用浏览器全屏功能';
  button.querySelector('.detail-label').textContent = message;
  button.title = message;
  button.setAttribute('aria-label', message);}};

// Positions are measured from the top of each source PNG, before layout scaling.
const chaptersByProject = {
  6: [
    ['A', 'WordVault 双语提示词库节点', 30],
    ['B', 'Layered PSD 海报分层与交付节点', 1792],
    ['C', '截图溯源', 2822],
    ['D', '叠叠大陆', 4167],
    ['E', '朝读 · 每日一签', 6993],
  ],
  1: [
    ['01', '项目背景与定位', 845],
    ['02', '果然 · 数字人角色资产总览', 1745],
    ['2.1', '认识果然', 2015],
    ['2.2', '果然的标准形象', 2605],
    ['03', '五类生产工作流', 5015],
    ['3.1', 'Moss + SeedVR2 真实感写真', 5350],
    ['3.2', 'Qwen 2.1 多部件换装工作流', 6665],
    ['3.3', 'Qwen 2.1 动作裂变工作流', 8590],
    ['3.4', 'Wan Animate 动作迁移工作流', 9960],
    ['3.5', 'TTS2 数字人语音克隆与口播工作流', 11700],
    ['04', '《她从镜中走来》AI 短剧', 13255],
    ['05', '果然 · 数字人生产工作台', 14439],
    ['5.1', '工作台生产页全景', 15064],
    ['5.2', '从技术流程到使用体验', 15904],
    ['06', '项目复盘与思考', 16766],
  ],
  2: [
    ['01', '项目背景与定位', 1250],
    ['02', '项目方案框架总览', 1950],
    ['03', 'LoRA 训练与测试', 3050],
    ['3.1', '数据集与功能分类', 3220],
    ['3.2', '微调模型训练与效果对照', 4310],
    ['04', '八大制作能力与工作流搭建', 5990],
    ['4.1', '八大制作能力', 6175],
    ['4.2', '工作流制作案例', 6585],
    ['05', 'PRISM · 电商视觉工作坊', 11600],
    ['5.1', '工坊能力框架结构', 11745],
    ['5.2', '工坊能力界面全景', 12545],
    ['5.3', '完整案例：三色耳机产品', 14280],
    ['06', '项目成果与复盘', 16540],
  ],
  3: [
    ['01', '项目背景与痛点', 1340],
    ['02', '项目方案逻辑框架总览', 3930],
    ['03', '数据集构建与 LoRA 训练准备', 4960],
    ['04', '角色与风格 LoRA 训练', 7135],
    ['05', 'ComfyUI 一键化生产工作流', 10620],
    ['06', '庄园小鸡 IP 工作台独立前端产品化', 14025],
    ['07', '五大专家 Skill 能力封装', 18005],
    ['08', '关键问题与失败修复复盘', 20370],
    ['09', '成品展示', 21615],
  ],
};

function setupChapterDirectory(chapters) {
  if (!chapters) return;
  const menu = document.querySelector('#project-chapters');
  const trigger = menu.querySelector('summary');
  const list = menu.querySelector('ol');
  menu.hidden = false;

  for (const [number, title, sourceY] of chapters) {
    const fragment = `chapter-${number.replace('.', '-')}`;
    const isFirst = sourceY < firstHeight;
    const segment = isFirst ? firstSegment : secondSegment;
    const relativeY = isFirst ? sourceY : sourceY - firstHeight;
    const height = isFirst ? firstHeight : imageHeight - firstHeight;
    const anchor = document.createElement('span');
    anchor.id = fragment;
    anchor.className = 'chapter-anchor';
    anchor.style.top = `${relativeY / height * 100}%`;
    segment.append(anchor);

    const item = document.createElement('li');
    if (number.includes('.')) item.className = 'chapter-subsection';
    const link = document.createElement('a');
    link.href = `#${fragment}`;
    const label = document.createElement('span');
    label.className = 'chapter-number';
    label.textContent = number;
    const name = document.createElement('span');
    name.textContent = title;
    link.append(label, name);
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      menu.open = false;
      trigger.focus({ preventScroll: true });
    });
    item.append(link);
    list.append(item);
  }

  function markCurrent() {
    for (const link of list.querySelectorAll('a')) {
      if (location.hash === link.hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  markCurrent();
  window.addEventListener('hashchange', markCurrent);
  const initialTarget = document.getElementById(location.hash.slice(1));
  if (initialTarget?.classList.contains('chapter-anchor')) {
    requestAnimationFrame(() => initialTarget.scrollIntoView());
  }
  document.addEventListener('click', event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      trigger.focus();
    }
  });
}
setupChapterDirectory(chaptersByProject[id]);
