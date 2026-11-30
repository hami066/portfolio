(() => {
  const { rect, polygon, surface, drawPortrait } = globalThis.BurgerArt;
  const W = 480, H = 552;
  const mapY = y => Math.round(y * H / 390);
  const mapPoint = ([x,y,size]) => size ? [x,mapY(y),size] : [x,mapY(y)];
  const plots = [[122, 305], [351, 305], [351, 152], [122, 152]].map(mapPoint);
  const gate = mapPoint([240, 70]);
  const spawn = [240, H-29];
  const roads = [
    [[240, 390], [240, 325], [211, 304], [122, 305], [56, 284]],
    [[240, 325], [270, 305], [351, 305], [390, 278], [390, 183], [351, 152]],
    [[122, 305], [77, 269], [77, 194], [122, 152], [208, 152], [240, 126], [270, 152], [351, 152]],
    [[240, 325], [240, 70]]
  ].map(road => road.map(mapPoint));
  const themes = [
    { lawn: "#8fc18b", shade: "#75ad7a", light: "#a6ca8a", woods: "#345c55", leaf: "#477b5a", tip: "#81a962",
      river: "#558f93", wave: "#7db5b1", banks: "#648a67", dirt: "#a99570", path: "#ead4a3", chalk: "#f6e3b9",
      stone: "#7f8578", stoneTop: "#bdbba0", flowers: "#f7b6ae", bloom: "#ffdea4", gate: "#df9b93" },
    { lawn: "#7e8898", shade: "#697a88", light: "#929c9e", woods: "#383b59", leaf: "#4a526b", tip: "#747292",
      river: "#4d5e7a", wave: "#788ea8", banks: "#59677b", dirt: "#746e7f", path: "#c4a897", chalk: "#dfc3a9",
      stone: "#6f626c", stoneTop: "#aca0a8", flowers: "#d6a38d", bloom: "#ffcc85", gate: "#7f75a4" },
    { lawn: "#b6d681", shade: "#96bd75", light: "#d2e39e", woods: "#48765b", leaf: "#6b9d70", tip: "#a8c57d",
      river: "#72b9cb", wave: "#b8e5de", banks: "#80ad82", dirt: "#bea275", path: "#f1dcab", chalk: "#fff4cc",
      stone: "#898882", stoneTop: "#eadabe", flowers: "#fff1c0", bloom: "#ffdb84", gate: "#92a9c2" }
  ];
  const plotColors = [
    ["#ca777e", "#a26d48", "#82a963", "#da9948"],
    ["#8676a3", "#bc624c", "#6488ac", "#d2a051"]
  ];
  const trees = [
    [22,65,25], [42,91,17], [13,131,26], [24,216,21], [37,246,15], [26,325,26], [53,355,17], [18,377,26],
    [86,39,21], [111,45,14], [147,39,23], [183,51,18], [293,42,19], [325,41,23], [367,54,19], [393,43,16],
    [192,107,14], [282,107,14], [171,219,24], [147,231,17], [188,253,14], [307,221,23], [330,233,16], [290,250,14],
    [111,364,20], [138,374,17], [321,371,21], [355,365,25], [385,374,17], [412,328,18], [416,225,13]
  ].map(mapPoint);
  const portraits = [];
  const grounds = [];
  const thumbnails = new Map();
  const props = new Image();
  const ready = new Promise(resolve => {
    props.onload = resolve;
    props.onerror = resolve;
    props.src = "地图素材/街景图集.webp";
  });

  function rng(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function octagon(ctx, x, y, rx, ry, color) {
    const flat = Math.round(rx * .71);
    const step = Math.round(ry * .58);
    polygon(ctx, [[x-flat,y-ry],[x+flat,y-ry],[x+rx,y-step],[x+rx,y+step],
      [x+flat,y+ry],[x-flat,y+ry],[x-rx,y+step],[x-rx,y-step]], color);
  }

  function drawProp(ctx, index, x, foot, height, flip = false) {
    if (!props.naturalWidth) return false;
    const width = Math.round(height * 112 / 88);
    ctx.save();
    ctx.translate(x, foot);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(props, index % 4 * 112, Math.floor(index / 4) * 88, 112, 88,
      -Math.round(width / 2), -height, width, height);
    ctx.restore();
    return true;
  }

  function drawTree(ctx, x, y, size, p, fantasy) {
    const s = size / 20;
    const box = (dx, dy, w, h, color) => rect(ctx, x + Math.round(dx*s), y + Math.round(dy*s), Math.ceil(w*s), Math.ceil(h*s), color);
    const tuft = (dx,dy,rx,ry,color) => octagon(ctx, x+Math.round(dx*s), y+Math.round(dy*s), Math.ceil(rx*s), Math.ceil(ry*s), color);
    tuft(4, 1, 14, 4, p.shade);
    if (drawProp(ctx, fantasy, x, y+3, size*2, (x+y)%2===0)) return;
    box(-3,-8,6,10,p.woods);
    box(-2,-8,3,9,"#967d62");
    if (fantasy) {
      const pine = (top, width, color) => polygon(ctx, [[x,y-top*s],[x+width*s,y-(top-16)*s],
        [x+width*s,y-(top-19)*s],[x-width*s,y-(top-19)*s],[x-width*s,y-(top-16)*s]], color);
      pine(23, 13, p.woods);
      pine(29, 11, p.leaf);
      pine(35, 8, p.tip);
      box(-2,-19,2,2,p.bloom);
    } else {
      tuft(0,-16,15,12,p.woods);
      tuft(-6,-19,10,10,p.leaf);
      tuft(5,-19,10,9,p.leaf);
      tuft(-4,-23,9,6,p.tip);
      tuft(4,-17,5,5,p.tip);
      box(-9,-17,3,3,p.flowers);
      box(6,-19,3,3,p.bloom);
      box(-1,-12,2,2,p.bloom);
    }
  }

  function line(ctx, points, color, width, offset = 0) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = "bevel";
    ctx.lineCap = "square";
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y + offset) : ctx.moveTo(x, y + offset));
    ctx.stroke();
  }

  function lamp(ctx, x, y, p) {
    rect(ctx,x-4,y-2,8,3,p.stone);
    rect(ctx,x-1,y-19,3,19,p.woods);
    rect(ctx,x-4,y-19,9,7,p.woods);
    rect(ctx,x-2,y-18,5,5,p.bloom);
    rect(ctx,x-4,y-21,9,2,p.gate);
  }

  function drawGate(ctx, p, world) {
    const [x,y] = gate;
    rect(ctx,x-33,y-20,66,14,p.dirt);
    rect(ctx,x-30,y-21,60,10,p.stoneTop);
    if (drawProp(ctx,4+world,x,y-8,59)) return;
    rect(ctx,x-30,y-25,11,15,p.stone);
    rect(ctx,x+19,y-25,11,15,p.stone);
    rect(ctx,x-28,y-49,7,29,p.stoneTop);
    rect(ctx,x+21,y-49,7,29,p.stoneTop);
    octagon(ctx,x,y-50,33,7,p.woods);
    octagon(ctx,x,y-52,31,7,p.gate);
    octagon(ctx,x,y-52,6,6,p.bloom);
    rect(ctx,x-2,y-54,4,4,p.chalk);
    lamp(ctx,x-38,y-13,p);
    lamp(ctx,x+38,y-13,p);
  }

  function buildGround(world, sunlight = false) {
    const { canvas, ctx } = surface(W,H);
    const p = themes[sunlight ? 2 : world];
    const roll = rng(571 + world * 72);
    rect(ctx,0,0,W,H,p.lawn);
    for (let i=0; i<118; i++) {
      const x = roll()*W|0, y = roll()*H|0;
      octagon(ctx,x,y,7+(roll()*15|0),3+(roll()*8|0),i%3 ? p.shade : p.light);
    }
    for (let i=0; i<1600; i++) {
      const x = roll()*W|0, y = roll()*H|0;
      rect(ctx,x,y,1+(roll()*4|0),1+(i%4===0),i%3 ? p.light : p.shade);
    }
    const river = [[462,-18],[447,40],[445,80],[453,110],[438,152],[440,193],[449,227],[442,266],[453,307],[454,354],[470,411]].map(mapPoint);
    const creek = [[2,85],[0,182],[10,255],[0,308]].map(mapPoint);
    line(ctx,river,p.banks,55);
    line(ctx,river,p.river,44);
    line(ctx,river,p.wave,2,3);
    line(ctx,creek,p.banks,23);
    line(ctx,creek,p.river,16);
    for (let i=0;i<174;i++) rect(ctx,432+(roll()*42|0),roll()*H|0,3+(roll()*8|0),1,p.wave);
    roads.forEach(road => line(ctx,road,p.banks,32,2));
    roads.forEach(road => line(ctx,road,p.dirt,29,2));
    roads.forEach(road => line(ctx,road,p.path,25));
    roads.forEach(road => line(ctx,road,p.chalk,1));
    for (let i=0; i<560; i++) {
      const x = 44+roll()*367|0, y = mapY(74)+roll()*(H-mapY(74))|0;
      if (!canWalk(x,y)) continue;
      rect(ctx,x,y,2+(i%3),1,i%4 ? p.light : p.chalk);
      if (i%8===0) {
        rect(ctx,x,y-2,1,3,p.leaf);
        rect(ctx,x-1,y-2,3,1,i%3 ? p.flowers : p.bloom);
      }
    }
    plots.forEach(([x,y], i) => {
      const color = plotColors[world][i];
      octagon(ctx,x,y-44,60,38,p.banks);
      octagon(ctx,x,y-46,57,36,p.stone);
      octagon(ctx,x,y-49,57,35,p.stoneTop);
      octagon(ctx,x,y-51,53,31,p.shade);
      rect(ctx,x-15,y-16,30,12,p.dirt);
      rect(ctx,x-12,y-15,24,8,p.chalk);
      rect(ctx,x-10,y-6,20,2,p.stone);
      for (const side of [-1,1]) {
        const post = x+side*56;
        rect(ctx,post-2,y-31,4,21,p.woods);
        rect(ctx,post-7,y-32,14,9,color);
        rect(ctx,post-2,y-30,4,4,p.chalk);
        lamp(ctx,x+side*42,y-10,p);
      }
    });
    if (sunlight) ctx.filter = "brightness(1.42) saturate(1.24) hue-rotate(-26deg)";
    for (const [x,y,size] of [[68,93,21],[171,83,18],[310,77,22],[389,101,19],[94,169,17],
      [35,261,20],[119,187,14],[290,180,20],[355,247,18],[197,279,17],[409,298,21],[88,366,25],[333,384,20]].map(mapPoint)) {
      drawProp(ctx,6+world,x,y,size,(x+y)%2===0);
    }
    trees.forEach(([x,y,size]) => drawTree(ctx,x,y,size,p,world));
    drawGate(ctx,p,world);
    ctx.filter = "none";
    if (sunlight) {
      polygon(ctx,[[16,0],[62,0],[278,313],[251,313]],"#fff5be2c");
      polygon(ctx,[[69,0],[96,0],[337,254],[320,259]],"#fff5be34");
      polygon(ctx,[[109,0],[120,0],[368,185],[362,186]],"#fff8d12f");
    }
    return canvas;
  }

  function canWalk(x, y) {
    if (x < 45 || x > 414 || y < mapY(66) || y > H-4) return false;
    return !plots.some(([px,py]) => Math.abs(x-px)<54 && y>py-101 && y<py-13) &&
      !trees.some(([tx,ty]) => Math.abs(x-tx)<8 && y>ty-10 && y<ty+3);
  }

  function rubble(ctx, x, y, p, color, index) {
    const width = index%2 ? 33 : 29;
    octagon(ctx,x,y-38,45,16,p.shade);
    rect(ctx,x-width,y-46,width*2,10,p.stone);
    rect(ctx,x-width,y-47,width*2,3,p.stoneTop);
    for (const side of [-1,1]) {
      const column = x+(width-8)*side;
      const top = y-64+(index+side+2)%3*4;
      rect(ctx,column-6,top,12,y-46-top,p.woods);
      rect(ctx,column-5,top-2,10,5,p.stoneTop);
      rect(ctx,column-4,top+5,7,y-50-top,p.stoneTop);
      rect(ctx,column+1,top+8,4,7,color);
    }
    for (let j=0;j<14;j++) {
      const dx = ((j*23+index*17)%74)-36;
      const dy = ((j*11)%19)-38;
      rect(ctx,x+dx,y+dy,3+j%6,3+j%3,p.stone);
      rect(ctx,x+dx,y+dy,3+j%6,2,p.stoneTop);
    }
    rect(ctx,x-7,y-40,14,8,p.dirt);
    rect(ctx,x-7,y-41,14,2,p.chalk);
  }

  function prefetch(entries) {
    for (const entry of entries) {
      if (thumbnails.has(entry.id)) continue;
      const image = new Image();
      image.src = "建筑素材/" + entry.id + "/map-plot.webp";
      thumbnails.set(entry.id, image);
    }
  }

  function draw(ctx, world, entries, actor, time, reducedMotion, light) {
    const p = themes[light>0 ? 2 : world];
    if (light<1) {
      grounds[world] ??= buildGround(world);
      ctx.drawImage(grounds[world],0,0);
    }
    if (light>0) {
      grounds[2] ??= buildGround(world,true);
      ctx.globalAlpha = light;
      ctx.drawImage(grounds[2],0,0);
      ctx.globalAlpha = 1;
    }
    entries.forEach((entry,i) => {
      const [x,y] = plots[i];
      const image = entry.complete && thumbnails.get(entry.id);
      if (image?.naturalWidth) {
        const scale = Math.min(100/image.naturalWidth, 103/image.naturalHeight);
        const w = Math.round(image.naturalWidth*scale), h = Math.round(image.naturalHeight*scale);
        ctx.drawImage(image,x-Math.round(w/2),y-h-18,w,h);
      } else if (!drawProp(ctx,2+world,x,y-17,86,i%2===1)) {
        rubble(ctx,x,y,p,plotColors[world][i],i);
      }
    });
    if (!reducedMotion) {
      for (let i=0;i<11;i++) {
        const x = 435+(i*17)%25, y = Math.floor((i*49+time*12)%H);
        rect(ctx,x,y,5+i%4,1,p.chalk);
      }
    }
    if (light>0) {
      ctx.globalAlpha = light*.83;
      for (const [x,y] of [[168,89],[224,133],[188,199],[287,262],[367,173],[119,329],[251,381]]) {
        if (reducedMotion || Math.sin(time*1.7+x*.061)>.2) {
          rect(ctx,x-3,y,7,1,"#fff4bd");
          rect(ctx,x,y-3,1,7,"#fff8df");
        }
      }
      ctx.globalAlpha = 1;
    }
    const { x, y, role, moving, left, pace } = actor;
    if (!portraits[role]) {
      const {canvas,ctx} = surface(64,64);
      drawPortrait(ctx, role);
      portraits[role] = canvas;
    }
    const bounce = moving && !reducedMotion ? Math.round(Math.abs(Math.sin(pace*.18))*2) : 0;
    octagon(ctx,Math.round(x),Math.round(y),12,4,p.dirt);
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y)-bounce);
    if (left) ctx.scale(-1,1);
    // Short alternating steps preserve the original proportions and face.
    const sprite = portraits[role];
    const stride = moving && !reducedMotion ? Math.round(Math.sin(pace*.18)*2) : 0;
    ctx.drawImage(sprite,0,0,64,49,-19,-37,38,29);
    ctx.drawImage(sprite,0,49,32,15,-19,-8+stride,19,9);
    ctx.drawImage(sprite,32,49,32,15,0,-8-stride,19,9);
    ctx.restore();
  }
  globalThis.DessertTownArt = { W,H,plots,gate,spawn,canWalk,prefetch,draw,ready };
})();
