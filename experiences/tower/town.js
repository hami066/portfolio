(() => {
  const art = globalThis.DessertTownArt;
  const { W, H, plots, gate, spawn, canWalk } = art;
  const { chapterCleared, unlocked } = globalThis.DessertScores;
  const plotTasks = [
    "修好小猫旁边的草莓塔，让奶油屋顶重新亮起来。",
    "重建可可工坊，给巧克力瀑布接回一条通到底的路。",
    "重建蜜瓜冰淇淋楼，让小仓鼠能搭电梯去看楼顶。",
    "修好橙子汽水楼，让气泡重新升上塔顶。",
    "重建白骨楼，把熄灭的灯一盏盏点亮。",
    "稳稳叠起黑曜石楼层，接通火山的熔岩通路。",
    "架好蓝瓦露台和长廊，让城堡重新耸立。",
    "重建金币大楼，把错开的星纹金币一枚枚拼好。"
  ];
  const steps = { up: [0,-1], left: [-1,0], down: [0,1], right: [1,0] };
  const keys = {
    ArrowUp: "up", ArrowLeft: "left", ArrowDown: "down", ArrowRight: "right",
    KeyW: "up", KeyA: "left", KeyS: "down", KeyD: "right"
  };
  const cell = 8, columns = W/cell, rows = Math.floor(H/cell);
  const coordinates = index => [index % columns * cell + cell/2, Math.floor(index/columns)*cell + cell/2];
  const distance = (x,y,tx,ty) => Math.hypot(tx-x,ty-y);
  const walkGrid = Array.from({ length: columns*rows }, (_, index) => canWalk(...coordinates(index)));

  function nearestTile(x,y) {
    let best = Infinity, tile = -1;
    walkGrid.forEach((allowed,i) => {
      if (!allowed) return;
      const gap = distance(x,y,...coordinates(i));
      if (gap < best) { best = gap; tile = i; }
    });
    return tile;
  }

  function route(x,y,tx,ty) {
    const start = nearestTile(x,y), end = nearestTile(tx,ty);
    if (start === end) return canWalk(tx,ty) ? [[tx,ty]] : [coordinates(end)];
    const previous = new Int16Array(walkGrid.length).fill(-1);
    const waiting = [start];
    previous[start] = start;
    for (let read=0; read<waiting.length && previous[end]<0; read++) {
      const index = waiting[read];
      for (const [dx,dy] of Object.values(steps)) {
        const col = index%columns+dx, row = Math.floor(index/columns)+dy;
        const next = row*columns+col;
        if (col<0 || col>=columns || row<0 || row>=rows || !walkGrid[next] || previous[next]>=0) continue;
        if (!canWalk(...coordinates(index).map((value,axis) => (value+coordinates(next)[axis])/2))) continue;
        previous[next] = index;
        waiting.push(next);
      }
    }
    if (previous[end]<0) return [];
    const path = [];
    for (let i=end;i!==start;i=previous[i]) path.push(coordinates(i));
    path.push(coordinates(start));
    return path.reverse();
  }

  function mount(root, { catalog, saved, actors, chooseRole, onEnter, onWorldChange }) {
    const canvas = root.querySelector(".town-map"), ctx = canvas.getContext("2d");
    const field = root.querySelector(".town-sites");
    const title = root.querySelector("#town-title");
    const region = root.querySelector(".town-region");
    const count = root.querySelector(".town-count");
    const kicker = root.querySelector(".town-kicker");
    const task = root.querySelector(".town-task");
    const note = root.querySelector(".town-note");
    const prompt = root.querySelector(".town-prompt");
    const promptTitle = root.querySelector("#town-prompt-title");
    const promptNote = root.querySelector("#town-prompt-note");
    const confirm = root.querySelector(".town-confirm");
    const crew = root.querySelector(".town-crew");
    const crewList = root.querySelector(".town-crew-list");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const actor = { x:spawn[0], y:spawn[1], role:saved.role, pace:0, left:false, moving:false };
    const held = new Map();
    const locations = [...plots, gate];
    const tiles = locations.map(([x,y],i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = i===4 ? "town-site town-gate" : "town-site";
      button.style.setProperty("--site-x", (x/W*100)+"%");
      button.style.setProperty("--site-y", (y/H*100)+"%");
      const icon = document.createElement("i");
      icon.setAttribute("aria-hidden","true");
      const name = document.createElement("span");
      button.append(icon,name);
      button.addEventListener("click", () => visit(i));
      field.append(button);
      return { button, name };
    });
    let world = saved.townWorld === 1 && chapterCleared(saved,0) ? 1 : 0;
    let entries = [], waypoints = [], inspected = null, journal = "", active = false;
    let frameId = 0, previous = 0, encountered = -1, daylight = false, sunriseAt = null;
    canvas.width = W;
    canvas.height = H;
    ctx.imageSmoothingEnabled = false;

    actors.forEach((role,i) => {
      const button = document.createElement("button");
      button.type = "button";
      const portrait = document.createElement("canvas");
      portrait.width = portrait.height = 64;
      portrait.setAttribute("aria-hidden","true");
      globalThis.BurgerArt.drawPortrait(portrait.getContext("2d"),i);
      button.append(portrait,role.name);
      button.addEventListener("click", () => {
        chooseRole(i);
        crew.open = false;
        crew.querySelector("summary").focus();
      });
      crewList.append(button);
    });

    function setRole(i) {
      actor.role = i;
      [...crewList.children].forEach((button,index) => button.setAttribute("aria-pressed",String(i===index)));
    }

    function near(i) {
      return distance(actor.x,actor.y,...locations[i])<23;
    }

    function walkTo(x,y) {
      waypoints = route(actor.x,actor.y,x,y);
    }

    function available(i) {
      return i===4 ? world===1 || chapterCleared(saved,0) : unlocked(saved,world*4+i,"standard");
    }

    function visit(i) {
      inspected = i;
      if (near(i)) offer(i);
      else walkTo(...locations[i]);
      updateJournal();
    }

    function offer(i) {
      if (!active || root.inert || prompt.open || !available(i)) return;
      const entry = entries[i];
      held.clear();
      waypoints = [];
      actor.moving = false;
      if (i===4) {
        promptTitle.textContent = world ? "返回甜品城市群？" : "进入奇幻楼群？";
        promptNote.textContent = world ? "穿过城门，回到甜品城市群。" : "甜品城市群已经重建。穿过城门，开始下一段冒险。";
        confirm.textContent = "穿过城门";
      } else {
        promptTitle.textContent = (entry.complete ? "再次修建" : "修复") + entry.name + "？";
        promptNote.textContent = entry.complete ? "可以再玩一次。当前这栋楼会保留在地图上。" :
          "第 " + entry.number + " 关 · " + entry.floorCount + " 层。盖好后，这栋楼会出现在地图上。";
        confirm.textContent = entry.complete ? "再次修建" : "开始修复";
      }
      confirm.onclick = () => {
        prompt.close();
        if (i===4) switchWorld(1-world,gate[0],gate[1]+35);
        else onEnter(world*4+i);
      };
      prompt.showModal();
    }
    prompt.querySelector(".town-cancel").addEventListener("click", () => prompt.close());

    function updateJournal() {
      const byFoot = locations.findIndex((_,i) => near(i));
      const next = entries.findIndex(entry => !entry.complete);
      const i = inspected ?? (byFoot>=0 ? byFoot : next>=0 ? next : 4);
      const arrived = near(i);
      const complete = entries.filter(entry => entry.complete).length;
      const canUse = available(i);
      const key = [world,i,arrived,complete,canUse].join("/");
      if (key===journal) return;
      journal = key;
      tiles.forEach(({button},index) => {
        if (index===i) button.setAttribute("aria-current","location");
        else button.removeAttribute("aria-current");
      });
      const isGate = i===4;
      const canTravel = world===1 || chapterCleared(saved,0);
      kicker.textContent = isGate ? (canTravel ? "两地通道" : "城门尚未开启")
        : entries[i].complete ? "修复完成" : canUse ? "第 " + entries[i].number + " 关 · 重建任务" : "待解锁";
      task.textContent = isGate ? (world ? "返回甜品城市群" : "前往奇幻楼群") : entries[i].name;
      note.textContent = isGate ? (canTravel ?
        (world ? (complete===4 ? "四栋楼已重建。阳光回到了山谷。" : "走到城门，即可返回甜品城市群。") :
          "甜品城市群已建好。走到城门，开启下一段冒险。") :
        "盖好甜品城市群的四栋楼，城门就会开启。") :
        entries[i].complete ? (canUse ? "点这栋楼，可再次修建。" : "两地的八栋楼都修好后，可重玩。") :
        canUse ? plotTasks[world*4+i] : "完成「"+entries[i-1].name+"」后，解锁这处工地。";
    }

    function refresh() {
      root.dataset.world = world ? "fantasy" : "dessert";
      daylight = world===1 && chapterCleared(saved,1);
      if (daylight && root.dataset.light==="twilight" && !motion.matches) sunriseAt=performance.now();
      if (!daylight) sunriseAt=null;
      root.dataset.light = daylight ? "daylight" : world ? "twilight" : "day";
      title.textContent = catalog[world*4].city;
      region.textContent = daylight ? "山谷重见阳光" : world ? "暮色山谷" : "重建街区";
      entries = catalog.slice(world*4,world*4+4).map((entry,i) => ({ ...entry, complete:world*4+i<saved.townBuilt }));
      art.prefetch(entries);
      count.textContent = "已重建 " + entries.filter(entry => entry.complete).length + " / 4";
      tiles.forEach(({button,name},i) => {
        name.textContent = i===4 ? (world ? "回甜品城" : "冒险之门") : entries[i].name;
        const state = i<4 && entries[i].complete ? "complete" : available(i) ? "ready" : "locked";
        button.dataset.state = state;
        button.setAttribute("aria-label",name.textContent+" · "+({ready:"可前往",complete:"已重建",locked:"未解锁"})[state]);
      });
      journal = "";
      updateJournal();
    }

    function switchWorld(next,x,y) {
      world = next;
      actor.x=x;
      actor.y=y;
      encountered=-1;
      waypoints=[];
      inspected=null;
      saved.townWorld = next;
      onWorldChange(next);
      refresh();
    }

    function move(dx,dy) {
      let moved = false;
      if (dx && canWalk(actor.x+dx,actor.y)) { actor.x+=dx; moved=true; }
      if (dy && canWalk(actor.x,actor.y+dy)) { actor.y+=dy; moved=true; }
      if (moved && dx) actor.left=dx<0;
      if (moved) actor.pace+=Math.hypot(dx,dy);
      return moved;
    }

    function frame(now) {
      const dt = Math.min(.04,(now-previous)/1000);
      previous = now;
      const speed = 153*dt;
      let dx=0,dy=0;
      for (const direction of new Set(held.values())) {
        dx+=steps[direction][0];
        dy+=steps[direction][1];
      }
      const norm = Math.hypot(dx,dy);
      actor.moving = false;
      if (!prompt.open && norm) {
        actor.moving = move(dx/norm*speed,dy/norm*speed);
      } else if (!prompt.open && waypoints.length) {
        const [x,y] = waypoints[0];
        const gap = distance(actor.x,actor.y,x,y);
        const fraction = gap ? Math.min(1,speed/gap) : 1;
        actor.moving = move((x-actor.x)*fraction,(y-actor.y)*fraction);
        if (gap<=speed || (!actor.moving && speed>0)) waypoints.shift();
      }
      const reached=locations.findIndex((_,i) => near(i));
      if (reached!==encountered) {
        encountered=reached;
        if (reached>=0 && (!waypoints.length || inspected===null || inspected===reached)) offer(reached);
      }
      updateJournal();
      const light = daylight ? (sunriseAt===null || motion.matches ? 1 : Math.min(1,Math.max(0,(now-sunriseAt)/1450))) : 0;
      art.draw(ctx,world,entries,actor,now/1000,motion.matches,light);
      frameId=requestAnimationFrame(frame);
    }

    function beginDirection(key, direction) {
      waypoints=[];
      inspected=null;
      held.set(key,direction);
    }

    document.addEventListener("keydown",event => {
      if (!active || root.inert || prompt.open || crew.open || !keys[event.code] || event.ctrlKey || event.altKey || event.metaKey) return;
      event.preventDefault();
      beginDirection(event.code,keys[event.code]);
    });
    document.addEventListener("keyup",event => held.delete(event.code));
    window.addEventListener("blur",() => held.clear());
    root.querySelectorAll("[data-direction]").forEach(button => {
      const direction = button.dataset.direction;
      button.addEventListener("pointerdown",event => {
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        beginDirection(event.pointerId,direction);
      });
      button.addEventListener("lostpointercapture",event => held.delete(event.pointerId));
      button.addEventListener("click",event => {
        if (event.detail) return;
        walkTo(actor.x+steps[direction][0]*25,actor.y+steps[direction][1]*25);
      });
    });
    canvas.addEventListener("click",event => {
      const bounds=canvas.getBoundingClientRect();
      const x=(event.clientX-bounds.left)/bounds.width*W;
      const y=(event.clientY-bounds.top)/bounds.height*H;
      const site = locations.findIndex(([px,py],i) =>
        Math.abs(x-px)<(i===4 ? 32 : 50) && y>py-(i===4 ? 52 : 95) && y<py-4);
      if (site>=0) visit(site);
      else {
        inspected=null;
        walkTo(x,y);
        updateJournal();
      }
    });

    function show(returnStage) {
      held.clear();
      waypoints=[];
      if (Number.isInteger(returnStage)) {
        world = Math.floor(returnStage/4);
        const site = returnStage%4;
        [actor.x,actor.y]=plots[site];
        const next = saved.townBuilt - world*4;
        inspected = next===site+1 ? (next<4 ? next : 4) : site;
      }
      encountered=locations.findIndex((_,i) => near(i));
      saved.townWorld = world;
      onWorldChange(world);
      refresh();
      active=true;
      const target=inspected ?? (saved.townBuilt-world*4);
      tiles[Math.min(4,Math.max(0,target))].button.focus({preventScroll:true});
      cancelAnimationFrame(frameId);
      previous=performance.now();
      frameId=requestAnimationFrame(frame);
    }

    function hide() {
      active=false;
      if (prompt.open) prompt.close();
      crew.open=false;
      held.clear();
      waypoints=[];
      cancelAnimationFrame(frameId);
    }
    function reset() {
      saved.townBuilt=0;
      saved.townWorld=world=0;
      inspected=null;
      [actor.x,actor.y]=spawn;
    }
    function loadProgress(progress) {
      hide();
      saved=progress;
      world=progress.townWorld===1 && chapterCleared(progress,0) ? 1 : 0;
      inspected=null;
      sunriseAt=null;
      daylight=false;
      delete root.dataset.light;
      [actor.x,actor.y]=spawn;
      actor.left=false;
      actor.moving=false;
      actor.pace=0;
      setRole(progress.role);
    }
    setRole(actor.role);
    return { show, hide, reset, loadProgress, setRole, currentWorld: () => world };
  }
  globalThis.DessertTown = { mount };
})();
