const titles=['菜鸟 · 数字人服务官','Prism AI · 视觉设计工坊','蚂蚁庄园 · 视觉生产 Agent','过往 / 作品精选','本地部署 · LoRA 训练','Vibe Coding','关于霁野'];
const requested=Number(new URLSearchParams(location.search).get('id'));const id=Number.isInteger(requested)&&requested>=1&&requested<=7?requested:1;
const sizes = [[1300,16771],[1080,17603],[1920,24564],[1920,4730],[1920,5110],[1920,4583],[2315,1016]];
const workbenchCases = [
  { slug: 'guoran', splitY: 13887, name: '果然 · 数字人生产工作台', description: '进入工作台，查看数字人任务如何从自然语言需求流转到交付结果。' },
  { slug: 'prism', splitY: 12628, name: 'PRISM · 电商视觉工坊', description: '打开工坊界面，浏览商品视觉从需求整理到制作、审核与交付的流程。' },
  { slug: 'chick', splitY: 15855, name: '庄园小鸡 AI 创作台', description: '在原工作台里切换小鸡换装和 KV 美宣图，查看流程与示例成品。' },
];
const workbench = workbenchCases[id - 1];
const [imageWidth, imageHeight] = sizes[id - 1];
const firstHeight = workbench?.splitY ?? imageHeight;
const projectImage = String(id + 6);
const projectTiles = {"7-before":[[1400,"project-7-before-part-1.webp"],[1400,"project-7-before-part-2.webp"],[1400,"project-7-before-part-3.webp"],[1400,"project-7-before-part-4.webp"],[1400,"project-7-before-part-5.webp"],[1400,"project-7-before-part-6.webp"],[1400,"project-7-before-part-7.webp"],[1400,"project-7-before-part-8.webp"],[1400,"project-7-before-part-9.webp"],[1287,"project-7-before-part-10.webp"]],"7-after":[[1400,"project-7-after-part-1.webp"],[1400,"project-7-after-part-2.webp"],[84,"project-7-after-part-3.webp"]],"8-before":[[1400,"project-8-before-part-1.webp"],[1400,"project-8-before-part-2.webp"],[1400,"project-8-before-part-3.webp"],[1400,"project-8-before-part-4.webp"],[1400,"project-8-before-part-5.webp"],[1400,"project-8-before-part-6.webp"],[1400,"project-8-before-part-7.webp"],[1400,"project-8-before-part-8.webp"],[1400,"project-8-before-part-9.webp"],[28,"project-8-before-part-10.webp"]],"8-after":[[1400,"project-8-after-part-1.webp"],[1400,"project-8-after-part-2.webp"],[1400,"project-8-after-part-3.webp"],[775,"project-8-after-part-4.webp"]],"9-before":[[1400,"project-9-before-part-1.webp"],[1400,"project-9-before-part-2.webp"],[1400,"project-9-before-part-3.webp"],[1400,"project-9-before-part-4.webp"],[1400,"project-9-before-part-5.webp"],[1400,"project-9-before-part-6.webp"],[1400,"project-9-before-part-7.webp"],[1400,"project-9-before-part-8.webp"],[1400,"project-9-before-part-9.webp"],[1400,"project-9-before-part-10.webp"],[1400,"project-9-before-part-11.webp"],[455,"project-9-before-part-12.webp"]],"9-after":[[1400,"project-9-after-part-1.webp"],[1400,"project-9-after-part-2.webp"],[1400,"project-9-after-part-3.webp"],[1400,"project-9-after-part-4.webp"],[1400,"project-9-after-part-5.webp"],[1400,"project-9-after-part-6.webp"],[309,"project-9-after-part-7.webp"]],"10":[[1400,"project-10-part-1.webp"],[1400,"project-10-part-2.webp"],[1400,"project-10-part-3.webp"],[530,"project-10-part-4.webp"]],"11":[[1400,"project-11-part-1.webp"],[1400,"project-11-part-2.webp"],[1400,"project-11-part-3.webp"],[910,"project-11-part-4.webp"]],"12":[[1400,"project-12-part-1.webp"],[1400,"project-12-part-2.webp"],[1400,"project-12-part-3.webp"],[383,"project-12-part-4.webp"]],"13":[[1016,"project-13.webp"]]};
const documentBody = document.querySelector('#document');
const firstImage = document.querySelector('#long-image');
const firstOverlay = document.querySelector('#video-hotspots');
const firstSegment = document.createElement('div');
firstSegment.className = 'project-segment';
firstSegment.append(firstImage, firstOverlay);
documentBody.append(firstSegment);

const waitingForLossless = new WeakMap();
const losslessObserver = new IntersectionObserver((entries, observer) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const image = entry.target;
    observer.unobserve(image);
    const filename = waitingForLossless.get(image);
    const original = new Image();
    original.decoding = 'async';
    original.fetchPriority = 'low';
    original.src = `assets/${filename}`;
    original.decode().then(() => {
      if (image.isConnected) image.src = original.src;
    }).catch(() => {});
  }
}, { rootMargin: '240px 0px' });

function appendProjectImages(segment, key, height, alt, immediateImage) {
  const rows = projectTiles[key] ?? [[height, `project-${key}.webp`]];
  rows.forEach(([rowHeight, filename], index) => {
    const isFirst = index === 0 && immediateImage;
    const image = isFirst || document.createElement('img');
    image.width = imageWidth;
    image.height = rowHeight;
    image.alt = rows.length === 1 ? alt : `${alt}（第 ${index + 1} 段）`;
    image.loading = isFirst ? 'eager' : 'lazy';
    image.decoding = 'async';
    segment.append(image);
    if (rows.length > 1) {
      image.addEventListener('error', () => {
        if (segment.dataset.imageFallback) return;
        segment.dataset.imageFallback = 'true';
        const fallback = document.createElement('img');
        fallback.width = imageWidth;
        fallback.height = height;
        fallback.alt = alt;
        fallback.decoding = 'async';
        segment.querySelectorAll(':scope > img').forEach(tile => tile.remove());
        segment.append(fallback);
        fallback.src = `assets/project-${key}.webp`;
      }, { once: true });
    }
    image.src = `assets/${filename}`;
    waitingForLossless.set(image, filename.replace('.webp', '-lossless.webp'));
    losslessObserver.observe(image);

  });
}

document.title = `${titles[id - 1]} · 霁野`;
document.querySelector('#project-name').textContent = titles[id - 1];
appendProjectImages(firstSegment, `${projectImage}${workbench ? '-before' : ''}`, firstHeight, `${titles[id - 1]}作品介绍${workbench ? '上半部分' : ''}`, firstImage);

let secondSegment;
if (workbench) {
  const href = `workbenches/${workbench.slug}/index.html`;
  const topLink = document.querySelector('#project-workbench');
  topLink.href = href;
  topLink.hidden = false;

  const section = document.querySelector('#workbench-section-template').content.cloneNode(true);
  section.querySelector('h2').textContent = workbench.name;
  section.querySelector('.workbench-description').textContent = workbench.description;
  section.querySelector('.workbench-case-link').href = href;
  documentBody.append(section);

  secondSegment = document.createElement('div');
  secondSegment.className = 'project-segment';
  appendProjectImages(secondSegment, `${projectImage}-after`, imageHeight - firstHeight, `${titles[id - 1]}作品介绍下半部分`);
  documentBody.append(secondSegment);
}

if (id === 7) document.body.classList.add('about');
const nextProject = document.querySelector('#next-project');
nextProject.href = `project.html?id=${id === 7 ? 1 : id + 1}`;
nextProject.textContent = id === 7 ? '探索第一个作品 ↗' : '下一个作品 ↗';
// Coordinates refer to the original, unscaled PNG. The overlay scales with it.
const clips=id===1?[
{n:1,title:'动态海报 01',box:[74, 4406, 307, 537]},
{n:2,title:'动态海报 02',box:[391, 4405, 307, 537]},
{n:3,title:'动态海报 03',box:[709, 4405, 307, 537]},
{n:4,title:'动作迁移 01',box:[56, 11427, 212, 257]},
{n:5,title:'动作迁移 02',box:[530, 11427, 456, 257]},
{n:7,title:'TTS + 香薰口播',box:[56, 12959, 212, 263]},
{n:6,title:'TTS + 精油口播',box:[760, 12959, 224, 263]}
]:id===2?[{n:8,title:'TVC 汽车广告',box:[119, 16002, 848, 491]}]:[];
const dialog=document.querySelector('#player'),video=dialog.querySelector('video');let lastTrigger;
for (const clip of clips) {
  const [x, y, width, height] = clip.box;
  const inFirstSegment = y < firstHeight;
  const segmentHeight = inFirstSegment ? firstHeight : imageHeight - firstHeight;
  const localY = inFirstSegment ? y : y - firstHeight;
  const button = document.createElement('button');
  button.className = 'video-link';
  button.setAttribute('aria-label', `播放${clip.title}`);
  button.style.cssText = `left:${x / imageWidth * 100}%;top:${localY / segmentHeight * 100}%;width:${width / imageWidth * 100}%;height:${height / segmentHeight * 100}%`;
  button.innerHTML = '<span class="play-circle">▶</span><span class="play-arrow"><b>↗</b> 点击观看</span>';
  button.onclick = () => {
    lastTrigger = button;
    document.querySelector('#video-title').textContent = clip.title;
    document.querySelector('#video-error').hidden = true;
    video.src = `assets/video-${clip.n}.mp4`;
    video.poster = `assets/poster-${clip.n}.jpg`;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    video.play().catch(() => {});
  };
  (inFirstSegment ? firstOverlay : secondSegment).append(button);
}
video.addEventListener('error',()=>document.querySelector('#video-error').hidden=false);
function close(){dialog.close()}document.querySelector('#close-player').onclick=close;dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});dialog.addEventListener('close',()=>{video.pause();video.removeAttribute('src');video.load();document.body.style.overflow='';lastTrigger?.focus({preventScroll:true})});
document.querySelector('#fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{document.querySelector('#fullscreen').textContent='请使用浏览器全屏功能'}};
