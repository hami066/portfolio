// Deform only the eye interior. Displacement and its derivative reach zero at
// each patch boundary, so the surrounding skin/eyelashes never translate.
(() => {
 const scene=document.querySelector('#scene');
 const preview=scene.querySelector('.scene-art');
 let source=preview;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let targetX=0,targetY=0,currentX=0,currentY=0,patches=[];
 const specs=[{x:988,y:584,w:105,h:111,cx:1037,cy:637,rx:31,ry:37},{x:1175,y:649,w:140,h:86,cx:1219,cy:694,rx:38,ry:26}];
 function setup(){
  for(const s of specs){
   const c=document.createElement('canvas');c.className='gaze-patch';c.setAttribute('aria-hidden','true');c.width=s.w;c.height=s.h;
   c.style.cssText=`left:${s.x/1920*100}%;top:${s.y/1081*100}%;width:${s.w/1920*100}%;height:${s.h/1081*100}%`;
   const ctx=c.getContext('2d');ctx.drawImage(source,s.x,s.y,s.w,s.h,0,0,s.w,s.h);
   let original;try{original=ctx.getImageData(0,0,s.w,s.h)}catch{return}
   const output=ctx.createImageData(s.w,s.h);const weights=new Float32Array(s.w*s.h);
   for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++){const r=Math.sqrt(((s.x+x-s.cx)/s.rx)**2+((s.y+y-s.cy)/s.ry)**2);const v=Math.max(0,1-r);weights[y*s.w+x]=v*v*(3-2*v)}
   patches.push({...s,ctx,original:original.data,output,weights});scene.append(c);
  }
 }
 const sharp=new Image();
 sharp.decoding='async';
 sharp.fetchPriority='low';
 sharp.src='assets/studio-home-lossless.webp';
 sharp.decode().then(() => {
  sharp.className=preview.className;
  sharp.alt=preview.alt;
  sharp.draggable=false;
  preview.replaceWith(sharp);
  source=sharp;
  setup();
 }, () => preview.decode().then(setup).catch(() => {}));
 document.addEventListener('pointermove',e=>{const b=scene.getBoundingClientRect();targetX=Math.max(-1,Math.min(1,(e.clientX-(b.left+b.width*.58))/(b.width*.38)));targetY=Math.max(-1,Math.min(1,(e.clientY-(b.top+b.height*.59))/(b.height*.38)))});
 document.addEventListener('pointerout',e=>{if(!e.relatedTarget){targetX=0;targetY=0}});
 function paint(p,dx,dy){const {w,h,original:src,output,weights}=p,dst=output.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,j=i*4,k=weights[i];if(k===0){dst[j]=src[j];dst[j+1]=src[j+1];dst[j+2]=src[j+2];dst[j+3]=src[j+3];continue}
   const sx=Math.max(0,Math.min(w-1.001,x-dx*k)),sy=Math.max(0,Math.min(h-1.001,y-dy*k));const ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy,a=(iy*w+ix)*4,b=a+4,c=a+w*4,d=c+4;
   for(let ch=0;ch<4;ch++)dst[j+ch]=(src[a+ch]*(1-fx)+src[b+ch]*fx)*(1-fy)+(src[c+ch]*(1-fx)+src[d+ch]*fx)*fy;
  }p.ctx.putImageData(output,0,0);
 }
 let last=0;
 function frame(t){if(t-last>30&&!document.hidden){last=t;const tx=reduced.matches?0:targetX,ty=reduced.matches?0:targetY;
  if(Math.abs(tx-currentX)+Math.abs(ty-currentY)>.001){currentX+=(tx-currentX)*.14;currentY+=(ty-currentY)*.14;for(const p of patches)paint(p,currentX*6,currentY*3.5)}
 }requestAnimationFrame(frame)}requestAnimationFrame(frame);
})();
