const titles=['菜鸟 · 数字人服务官','Prism AI · 视觉设计工坊','蚂蚁庄园 · 视觉生产 Agent','过往 / 作品精选','本地部署 · LoRA 训练','Vibe Coding','关于霁野'];
const robotSVG=`<svg viewBox="0 0 100 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="metal" x2="1" y2="1"><stop stop-color="#b9c8da"/><stop offset=".45" stop-color="#434353"/><stop offset="1" stop-color="#a2a7bd"/></linearGradient></defs><g stroke="#31303b" stroke-width="3" stroke-linejoin="round"><path d="M30 28 24 12M69 28 76 10" stroke="#c3a26b"/><circle cx="23" cy="10" r="8" fill="#e8b85e"/><circle cx="77" cy="9" r="6" fill="#e8b85e"/><rect x="5" y="45" width="15" height="28" rx="7" fill="url(#metal)"/><rect x="81" y="45" width="14" height="28" rx="7" fill="url(#metal)"/><rect x="15" y="25" width="70" height="65" rx="12" fill="url(#metal)"/><rect x="24" y="36" width="52" height="42" rx="7" fill="#f3d7b3"/><path d="M33 52h10m15 0h10" stroke-width="5" stroke-linecap="round"/><path d="m49 58 3-5 3 5" fill="#34323a" stroke-width="1"/><path d="M45 66q7 7 14 0" fill="none" stroke-width="2"/><rect x="29" y="60" width="11" height="7" rx="3" fill="#ea959b" stroke="none"/><rect x="63" y="60" width="11" height="7" rx="3" fill="#ea959b" stroke="none"/><ellipse cx="31" cy="91" rx="15" ry="17" fill="#d3ab6d" transform="rotate(-15 31 91)"/><ellipse cx="70" cy="91" rx="15" ry="17" fill="#d3ab6d" transform="rotate(15 70 91)"/><path d="m22 93 18-6m21 0 18 6" stroke="#856345"/><path d="m24 30 2 5 5 1-4 3 1 5-4-3-4 2 1-5-4-3 5-1" fill="#fff8df" stroke="none"/></g></svg>`;
document.querySelectorAll('.mini-robot').forEach(el=>el.innerHTML=robotSVG);
const storageKey='lingye-explored-v1';let visited=new Set();
function readProgress(){try{const saved=JSON.parse(localStorage.getItem(storageKey)||'[]');return new Set(Array.isArray(saved)?saved.filter(n=>Number.isInteger(n)&&n>=1&&n<=7):[])}catch{return new Set()}}
visited=readProgress();
const folders=document.querySelector('#folders');const positions=[[8,13.4],[22.1,13.4],[36.2,13.4],[50.3,13.4],[64.4,13.4],[78.5,13.4]];
positions.forEach(([left,width],i)=>{const a=document.createElement('a');a.className='hotspot folder';a.style.cssText=`left:${left}%;width:${width}%`;a.href=`project.html?id=${i+1}`;a.target='_blank';a.rel='noopener';a.dataset.id=i+1;a.setAttribute('aria-label',`打开作品 ${i+1}：${titles[i]}`);a.innerHTML=`<img class="folder-art" src="assets/folder-${i+1}.webp" alt="" draggable="false"><span class="folder-visited" aria-hidden="true">✓</span>`;folders.append(a)});
const nodes=document.querySelector('#nodes');titles.forEach((t,i)=>{const el=document.createElement('span');el.className='node';el.title=t;el.dataset.id=i+1;el.innerHTML='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3 25 14 37 16 28 25 30 37 20 31 10 37 12 25 3 16 15 14Z"/></svg>';nodes.append(el)});
function renderProgress(){document.querySelector('#count').textContent=visited.size;const pct=visited.size/7*100;document.querySelector('#progress-fill').style.width=pct+'%';document.querySelectorAll('[data-id]').forEach(el=>{el.classList.toggle(el.classList.contains('node')?'done':'visited',visited.has(Number(el.dataset.id)))});document.querySelector('.exploration').classList.toggle('complete',visited.size===7);document.querySelector('#progress-label').textContent=visited.size===7?'灵感已集齐！':'灵感收藏册';document.querySelector('#tip').textContent=visited.size===7?'谢谢你，逛完了我的世界 ♥':'每探索一个作品，点亮一枚星章'}
function mark(id){for(const n of readProgress())visited.add(n);visited.add(id);try{localStorage.setItem(storageKey,JSON.stringify([...visited]))}catch{}renderProgress()}
renderProgress();window.addEventListener('storage',e=>{if(e.key===storageKey){visited=readProgress();renderProgress()}});
document.querySelector('#reset').onclick=()=>{visited.clear();try{localStorage.removeItem(storageKey)}catch{}renderProgress()};
const preview=document.querySelector('#preview');const previewImage=document.querySelector('#preview-image');const about=document.querySelector('#about-preview');
const previewArtLink=document.querySelector('#preview-art-link');
let hideTimer;let activePreviewId=7;
function showPreview(id){clearTimeout(hideTimer);activePreviewId=id;
preview.inert=false;
previewArtLink.hidden=id===7;
previewArtLink.href=`project.html?id=${id}`;
previewArtLink.setAttribute('aria-label','打开项目：'+titles[id-1]);
document.querySelector('#preview-link').href=`project.html?id=${id}`;document.querySelector('#preview-link').setAttribute('aria-label','点击探索：'+titles[id-1]);const center=id===7?25:positions[id-1][0]+positions[id-1][1]/2;document.querySelector('#scene').classList.add('previewing');document.querySelector('#scene').style.setProperty('--beam-x',center+'%');document.querySelector('#scene').style.setProperty('--preview-left',Math.max(3,Math.min(65,center-16))+'%');document.querySelector('#preview-title').textContent=titles[id-1];if(id===7){previewImage.style.display='none';about.style.display='block'}else{previewImage.src=`assets/project-${id}.webp`;previewImage.alt=titles[id-1]+'项目预览';previewImage.style.display='block';about.style.display='none'}preview.classList.add('show');preview.setAttribute('aria-hidden','false')}
function hidePreview(){hideTimer=setTimeout(()=>{document.querySelector('#scene').classList.remove('previewing');preview.classList.remove('show');preview.inert=true;preview.setAttribute('aria-hidden','true')},500)}
preview.addEventListener('pointerenter',()=>clearTimeout(hideTimer));preview.addEventListener('pointerleave',hidePreview);preview.addEventListener('focusin',()=>clearTimeout(hideTimer));preview.addEventListener('focusout',hidePreview);for(const link of [document.querySelector('#preview-link'),previewArtLink]){
  link.addEventListener('click',()=>{mark(activePreviewId);hidePreview()});
}
document.querySelectorAll('.hotspot').forEach(el=>{const id=el.id==='robot'?7:Number(el.dataset.id);el.addEventListener('pointerenter',e=>{if(e.pointerType==='touch')return;
  // The route from a folder to its preview can pass over the about button.
  if(id===7 && preview.classList.contains('show') && activePreviewId!==7)return;
  showPreview(id)});el.addEventListener('pointerleave',hidePreview);el.addEventListener('focus',()=>showPreview(id));el.addEventListener('blur',hidePreview);el.addEventListener('click',()=>{mark(id);const r=el.getBoundingClientRect();burst(r.left+r.width/2,r.top+r.height/2,36);hidePreview()})});
const intro=document.querySelector('#intro'),home=document.querySelector('#home');document.body.classList.add('intro-active');
function enter(){document.body.classList.add('arriving');burst(innerWidth/2,innerHeight*.52,110);setTimeout(()=>document.body.classList.remove('arriving'),1900);intro.classList.add('leaving');home.inert=false;document.body.classList.remove('intro-active');document.body.classList.add('entered');setTimeout(()=>{intro.hidden=true;document.querySelector('.wordmark').focus({preventScroll:true})},850)}
intro.onclick=enter;document.querySelector('#replay').onclick=()=>{intro.hidden=false;home.inert=true;requestAnimationFrame(()=>{intro.classList.remove('leaving');document.body.classList.add('intro-active');document.body.classList.remove('entered');intro.focus()})};
const reduce=matchMedia('(prefers-reduced-motion: reduce)');const scene=document.querySelector('#scene');const cursor=document.querySelector('#cursor');const pointerState={x:null,y:null};let lastEmission=0;
document.addEventListener('pointermove',e=>{pointerState.x=e.clientX;pointerState.y=e.clientY;cursor.style.left=e.clientX+'px';cursor.style.top=e.clientY+'px';if(reduce.matches)return;const r=scene.getBoundingClientRect();const dx=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width*.58)/(r.width*.5)));const dy=Math.max(-1,Math.min(1,(e.clientY-r.top-r.height*.6)/(r.height*.5)));const scale=r.width/1920;const root=document.documentElement;root.style.setProperty('--light-x',e.clientX+'px');root.style.setProperty('--light-y',e.clientY+'px');scene.style.setProperty('--title-x',(-dx*14)+'px');scene.style.setProperty('--title-y',(-dy*9)+'px');if(!document.body.classList.contains('entered')&&Math.random()<.4)sparks.push({x:e.clientX,y:e.clientY,vx:(Math.random()-.5)*.6,vy:-.5-Math.random(),life:1,r:Math.random()*2+1.4});scene.style.setProperty('--eye-x',dx*7*scale+'px');scene.style.setProperty('--eye-y',dy*5*scale+'px');scene.style.setProperty('--ant-x',dx*5*scale+'px');scene.style.setProperty('--ant-y',dy*5*scale+'px')});document.addEventListener('pointerout',e=>{if(!e.relatedTarget){cursor.style.left='-200px';pointerState.x=null;pointerState.y=null}});
const canvas=document.querySelector('#particles'),ctx=canvas.getContext('2d');let w,h,dpr;const stars=Array.from({length:52},()=>({x:Math.random(),y:Math.random(),r:1.1+Math.random()*2.1,p:Math.random()*6.28,s:.25+Math.random()*.6}));function resize(){w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio,2);canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}resize();addEventListener('resize',resize);
const sparks=[];
// Prepaint one mote and scale it on the canvas. It is independent of the cursor.
const mote = document.createElement('canvas');
mote.width = mote.height = 48;
const moteContext = mote.getContext('2d');
const moteGlow = moteContext.createRadialGradient(24,24,0,24,24,24);
moteGlow.addColorStop(0,'#fff6d9');
moteGlow.addColorStop(.115,'#ffe1a3ed');
moteGlow.addColorStop(.28,'#f6b36772');
moteGlow.addColorStop(.64,'#f5a45720');
moteGlow.addColorStop(1,'#f5a45700');
moteContext.fillStyle=moteGlow;
moteContext.fillRect(0,0,48,48);
const homeMotes=Array.from({length:112},()=>({
  x:Math.random(), y:Math.random(), size:5+Math.random()*8,
  phase:Math.random()*Math.PI*2, speed:3+Math.random()*7,
  pulse:1.1+Math.random()*1.4
}));
function drawHomeMotes(time) {
  const count=w<650?62:homeMotes.length;
  ctx.save();
  ctx.shadowBlur=0;
  for(let i=0;i<count;i++) {
    const p=homeMotes[i];
    const breath=(1+Math.sin(time*p.pulse+p.phase))*.5;
    const x=p.x*w+Math.sin(time*.52+p.phase)*21;
    const y=((p.y*h-time*p.speed)%(h+24)+h+24)%(h+24)-12;
    const diameter=p.size*(.68+breath*.68);
    ctx.globalAlpha=.14+breath*.73;
    ctx.drawImage(mote,x-diameter/2,y-diameter/2,diameter,diameter);
  }
  ctx.restore();
}
function burst(x,y,count){if(reduce.matches)return;for(let i=0;i<count;i++){const angle=Math.random()*Math.PI*2,speed=1+Math.random()*5;sparks.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:1,r:.7+Math.random()*2.2})}}
let lastTime=0;
function draw(time){const delta=Math.min(2,(time-lastTime)/16.67||1);lastTime=time;if(!reduce.matches&&!document.hidden){ctx.clearRect(0,0,w,h);const t=time/1000;if(!document.body.classList.contains('entered')&&pointerState.x!==null&&time-lastEmission>65){lastEmission=time;for(let n=0;n<2;n++){const a=Math.random()*Math.PI*2;sparks.push({x:pointerState.x+Math.cos(a)*9,y:pointerState.y+Math.sin(a)*9,vx:Math.cos(a)*(.4+Math.random()),vy:Math.sin(a)*(.4+Math.random())-.25,life:1,r:1.5+Math.random()*2.4})}}if(document.body.classList.contains('entered'))drawHomeMotes(t);else for(const s of stars){let x=s.x*w+Math.sin(t*.12+s.p)*15,y=((s.y*h-t*s.s*3)%(h+20)+h+20)%(h+20);if(pointerState.x!==null){const dist=Math.hypot(x-pointerState.x,y-pointerState.y);if(dist<230){const force=(1-dist/230)*22;x+=Math.sin(t*1.8+s.p)*force;y+=Math.cos(t*1.4+s.p)*force}}const a=.16+(Math.sin(t*.7+s.p)+1)*.28;ctx.fillStyle=`rgba(235,218,175,${a})`;ctx.shadowBlur=12;ctx.shadowColor=s.p>3?'#ffe9ac':'#ffc76b';ctx.beginPath();ctx.arc(x,y,s.r,0,Math.PI*2);ctx.fill();if(s.r>1.75){ctx.globalAlpha=a*.4;ctx.fillRect(x-5,y-.4,10,.8);ctx.fillRect(x-.4,y-5,.8,10);ctx.globalAlpha=1}}
for(let i=sparks.length-1;i>=0;i--){const p=sparks[i];p.x+=p.vx*delta;p.y+=p.vy*delta;p.vx*=.985;p.vy+=.006*delta;p.life-=.014*delta;if(p.life<=0){sparks.splice(i,1);continue}ctx.shadowBlur=10;ctx.shadowColor='#ffdb86';ctx.fillStyle=`rgba(255,226,175,${p.life})`;ctx.beginPath();ctx.arc(p.x,p.y,p.r*p.life,0,Math.PI*2);ctx.fill()}if(preview.classList.contains('show')){const box=preview.getBoundingClientRect();ctx.clearRect(box.left-3,box.top-3,box.width+6,box.height+6)}}requestAnimationFrame(draw)}requestAnimationFrame(draw);

const workbenchNavigation = document.querySelector('#workbench-nav');
document.addEventListener('click', (event) => {
  if (workbenchNavigation.open && !workbenchNavigation.contains(event.target)) {
    workbenchNavigation.open = false;
  }
});
workbenchNavigation.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && workbenchNavigation.open) {
    workbenchNavigation.open = false;
    workbenchNavigation.querySelector('summary').focus();
  }
});
