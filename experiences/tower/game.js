(async () => {
  const shop = document.getElementById("burger-shop");
  const art = globalThis.BurgerArt;
  const scores = globalThis.DessertScores;
  const audio = globalThis.DessertAudio;
  const { catalog, load: loadLevel } = globalThis.DessertLevels;
  const cover = shop.querySelector(".shop-cover");
  const coverEnter = cover.querySelector(".shop-cover-enter");
  const entry = shop.querySelector(".shop-entry");
  const saveList = entry.querySelector(".shop-save-list");
  const modeChoices = entry.querySelector(".shop-mode-choices");
  const entryStatus = entry.querySelector(".shop-entry-status");
  const entryStart = entry.querySelector(".shop-entry-start");
  const entryEndless = entry.querySelector(".shop-entry-endless");
  const entryBack = entry.querySelector(".shop-entry-back:not(.shop-entry-fresh, .shop-entry-saves)");
  const entrySaves = entry.querySelector(".shop-entry-saves");
  const entryFresh = entry.querySelector(".shop-entry-fresh");
  const entryRetry = entry.querySelector(".shop-entry-retry");
  const gameSections = shop.querySelectorAll(".shop-hud, .shop-field, .shop-controls");
  const townRoot = shop.querySelector(".town-screen");
  const townModeButton = townRoot.querySelector(".town-mode-button");
  let playMode = "world";
  let townVisible = true;
  gameSections.forEach(section => { section.hidden = true; });
  audio.mount(shop, shop.querySelectorAll(".shop-sound"));
  let level;
  try {
    await Promise.all([art.crewReady, globalThis.DessertTownArt.ready]);
  } catch (error) {
    cover.hidden = true;
    entry.hidden = false;
    entryStatus.textContent = "角色素材加载失败。";
    entryRetry.textContent = "重新加载";
    entryRetry.hidden = false;
    entryRetry.onclick = () => location.reload();
    entryRetry.focus({ preventScroll: true });
    console.error(error);
    return;
  }
  const { W, H, roles } = art;
  const center = W / 2;
  const canvas = shop.querySelector(".shop-scene");
  const ctx = canvas.getContext("2d");
  const nextCtx = shop.querySelector(".shop-next canvas").getContext("2d");
  const emblemCtx = shop.querySelector(".shop-emblem").getContext("2d");
  const controls = shop.querySelector(".shop-controls");
  const levelButton = shop.querySelector(".shop-level-button");
  const mapButton = shop.querySelector(".shop-map-button");
  const levelDialog = shop.querySelector(".shop-level-picker");
  const levelGrid = shop.querySelector(".shop-level-grid");
  const starSummary = shop.querySelector("#shop-stars-summary");
  const outfitNote = shop.querySelector("#shop-outfit-note");
  const outfitButton = shop.querySelector(".shop-outfit-button");
  const crewButton = shop.querySelector(".shop-crew-button");
  const crewDialog = shop.querySelector(".shop-crew");
  const crewGrid = shop.querySelector(".shop-crew-grid");
  const closeCrewButton = shop.querySelector(".shop-close");
  const dropButton = shop.querySelector(".shop-drop");
  const progress = shop.querySelector(".shop-progress");
  const count = shop.querySelector("#shop-count");
  const goalLabel = shop.querySelector("#shop-goal");
  const stageTitle = shop.querySelector("#shop-stage-title");
  const stageNumber = shop.querySelector("#shop-stage-number");
  const cityName = shop.querySelector("#shop-city");
  const time = shop.querySelector("#shop-time");
  const targetTime = shop.querySelector("#shop-target");
  const nextLabel = shop.querySelector("#shop-next-label");
  const status = shop.querySelector(".shop-status");
  const result = shop.querySelector(".shop-result");
  const resultTitle = shop.querySelector("#shop-result-title");
  const resultNote = shop.querySelector("#shop-result-note");
  const resultStars = shop.querySelector(".shop-result-stars");
  const shareButton = shop.querySelector(".shop-share");
  const shareStatus = shop.querySelector(".shop-share-status");
  const missionActions = shop.querySelector(".shop-mission-actions");
  const missionButton = shop.querySelector(".shop-mission-start");
  const missionRepair = shop.querySelector(".shop-mission-repair");
  const missionEarned = shop.querySelector(".shop-mission-earned");
  const missionNote = shop.querySelector(".shop-mission-note");
  const missionProgress = shop.querySelector(".shop-mission-progress");
  const missionVerdict = shop.querySelector(".shop-mission-verdict");
  const cocoaIntro = shop.querySelector(".shop-cocoa-intro");
  const cocoaRelease = shop.querySelector(".shop-cocoa-release");
  const cocoaCheck = shop.querySelector(".shop-cocoa-check");
  const cocoaRepair = shop.querySelector(".shop-cocoa-repair");
  const badgePopup = shop.querySelector(".shop-badge-popup");
  const badgeTitle = shop.querySelector("#shop-badge-title");
  const badgeArt = shop.querySelector(".shop-badge-art");
  const badgeNote = shop.querySelector(".shop-badge-note");
  const badgeClose = shop.querySelector(".shop-badge-close");
  const badgePanel = shop.querySelector(".shop-badge-panel");
  const rabbitReveal = shop.querySelector(".shop-rabbit-reveal");
  const rabbitStatus = shop.querySelector(".shop-rabbit-status");
  const coatedRabbit = shop.querySelector(".shop-rabbit-coated");
  shop.querySelector(".shop-rabbit-clean").src = "徽章/rabbit-clean.png";
  shop.querySelector(".shop-rabbit-coated").src = "徽章/rabbit-coated.png";
  const hamster = new Image();
  hamster.src = "徽章/hamster.png";
  const orangeBird = new Image();
  orangeBird.src = "徽章/orange-bird.png";
  const inspect = shop.querySelector(".shop-inspect");
  const inspectNav = shop.querySelector(".shop-inspect-nav");
  const inspectLabel = inspectNav.querySelector(".shop-inspect-label");
  const floorPicker = inspectNav.querySelector(".shop-inspect-floors");
  const previousFloor = inspectNav.querySelector('[data-inspect="previous"]');
  const nextFloor = inspectNav.querySelector('[data-inspect="next"]');
  const pickFloor = inspectNav.querySelector('[data-inspect="pick"]');
  const closeInspection = inspectNav.querySelector('[data-inspect="close"]');
  const inspectionBounds = new WeakMap();
  const celebration = shop.querySelector(".shop-celebration");
  const again = shop.querySelector(".shop-again");
  const forward = shop.querySelector(".shop-forward");
  const toolButtons = Array.from(shop.querySelectorAll("[data-tool]"));
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const initialMessage = "看准楼顶，点一下放下楼层。";
  const worldMagnetRatios = [.08, .06, .05, .04];
  const roundTools = { undo: 2, align: 2, restart: 1 };
  const missionThemes = [
    { badge: "草莓蝴蝶结章", image: "strawberry", reward: "小猫为你的第一栋楼送来了纪念章。" },
    { badge: "可可瀑布章", image: "chocolate", actions: ["放巧克力"], running: "巧克力沿瀑布流下", reward: "贪吃的小兔子被巧克力裹住了。瀑布接通后，巧克力流回底座，小兔子变回了原样。" },
    { badge: "蜜瓜电梯章", image: "melon", actions: ["让小仓鼠坐电梯"], running: "玻璃电梯正在上行", reward: "小仓鼠顺利从一楼坐到了顶楼。" },
    { badge: "橙泡瓶盖章", image: "orange", actions: ["开启底部供气阀", "开启中段稳压阀", "开启顶部灌装阀"], running: "汽水气泡正在通过管道", reward: "三段汽水管都接通了，顶楼的瓶子灌满了！" },
    ...catalog.filter(option => option.mission).map(option => option.mission)
  ];

  ctx.imageSmoothingEnabled = false;
  function resizeScene() {
    const displayWidth = Math.min(canvas.clientWidth, canvas.clientHeight * W / H);
    const width = Math.round(displayWidth * window.devicePixelRatio);
    if (!width) return;
    const renderWidth = Math.max(W, width);
    const renderHeight = Math.round(renderWidth * H / W);
    if (canvas.width !== renderWidth || canvas.height !== renderHeight) {
      canvas.width = renderWidth;
      canvas.height = renderHeight;
    }
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }
  resizeScene();
  new ResizeObserver(() => {
    resizeScene();
    if (level && !townVisible) draw();
  }).observe(canvas);
  nextCtx.imageSmoothingEnabled = false;
  emblemCtx.imageSmoothingEnabled = false;
  let saved = scores.read(catalog.length);
  let activeSlot = null;
  const profiles = new Map([[1, saved]]);
  const badgeTesting = new URLSearchParams(location.search).get("testBadges") === "1";
  const testingBadges = new WeakMap();
  let badges = badgesFor(saved);
  let pieces = [];
  let goal = 0;
  let activeOverlay = null;
  let overlayOpener = null;
  let displayedTime = "";

  const state = {
    stage: 0,
    mode: "standard",
    endlessRound: 0,
    role: saved.role,
    reaction: null,
    phase: "ready",
    time: -.37,
    stack: [foundation()],
    camera: 0,
    remaining: { ...roundTools },
    hintActive: false,
    falling: null,
    collapse: null,
    review: null,
    view: null,
    inspection: null,
    settling: false,
    warnedJoint: null,
    particles: [],
    flash: null,
    firstDrops: [],
    elapsed: 0,
    started: false,
    result: null,
    shareImage: null,
    mission: null,
    missionStep: 0,
    missionMessage: "",
    cocoaPending: false,
    missionFailed: false,
    roundBadge: false,
    message: initialMessage,
    warning: false
  };
  const town = globalThis.DessertTown.mount(townRoot, {
    catalog, saved, actors: roles, chooseRole,
    onEnter: stage => selectRound(stage, "standard"),
    onWorldChange: world => {
      scores.save(saved);
      audio.setTheme(world ? "valley" : "dessert");
    }
  });

  function badgesFor(progress) {
    if (!badgeTesting) return progress.badges;
    if (!testingBadges.has(progress)) testingBadges.set(progress, progress.badges.map(() => false));
    return testingBadges.get(progress);
  }

  function foundation() {
    return { id: 0, x: center, y: H - 25 };
  }

  function tipY() {
    const top = state.stack.at(-1);
    return top.y - pieces[top.id].height;
  }

  function cameraTarget() {
    return Math.max(0, 209 - tipY());
  }

  function nextId() {
    return state.stack.length <= goal ? state.stack.length : 0;
  }

  function suspended() {
    const id = nextId();
    const progress = Math.max(0, id - 1);
    const speed = state.mode === "fast" ? 1.38 : 1;
    const steady = goal >= 20 && state.mode === "standard" && id >= 10;
    const amplitude = level.amplitude + Math.min(steady ? 15 : 21, 3.5 * progress);
    const beat = state.time * (level.rate + Math.min(progress, steady ? 7 : 15) * .062) * speed * (steady ? .76 : 1);
    const swing = Math.sin(beat);
    return {
      id,
      x: center + swing * amplitude,
      y: 128 + Math.max(0, pieces[id].hookRise - 52) * .82 - (1 - Math.cos(Math.asin(swing * .66))) * (steady ? 9 : 26)
    };
  }

  function magnetReach(upper, lower) {
    const ratio = worldMagnetRatios[scores.worldForStage(state.stage)] ?? worldMagnetRatios.at(-1);
    return scores.contactWidth(upper, lower, pieces) * ratio;
  }

  function checkSupport(stack) {
    let minMargin = Infinity;
    let worstDirection = 1;
    let joint = 1;
    let lowestLoad = 0;
    let sumWeight = 0;
    let weightedX = 0;
    let weightedY = 0;
    for (let i = stack.length - 1; i > 0; i--) {
      const upper = stack[i];
      const lower = stack[i - 1];
      sumWeight += pieces[upper.id].weight;
      weightedX += upper.x * pieces[upper.id].weight;
      weightedY += (upper.y - pieces[upper.id].height / 2) * pieces[upper.id].weight;
      const centerOfMass = weightedX / sumWeight;
      const supportLeft = Math.max(lower.x - pieces[lower.id].width * .435, upper.x - pieces[upper.id].width * .43);
      const supportRight = Math.min(lower.x + pieces[lower.id].width * .435, upper.x + pieces[upper.id].width * .43);
      const leftMargin = centerOfMass - supportLeft;
      const rightMargin = supportRight - centerOfMass;
      const loadHeight = Math.max(0, upper.y - weightedY / sumWeight);
      const settlingRoom = Math.min(14, loadHeight * .049) + Math.sqrt(sumWeight) * .55;
      const margin = Math.min(leftMargin, rightMargin, (supportRight - supportLeft) / 2) - settlingRoom;
      if (margin < minMargin) {
        minMargin = margin;
        worstDirection = leftMargin < rightMargin ? -1 : 1;
        joint = i;
        lowestLoad = i < stack.length - 1;
      }
    }
    return { margin: minMargin, direction: worstDirection, joint, lowestLoad };
  }

  function towerBounds() {
    return state.stack.reduce((box, layer) => {
      const piece = pieces[layer.id];
      const left = layer.x - piece.anchorX;
      const top = layer.y - piece.anchorY;
      return {
        left: Math.min(box.left, left), right: Math.max(box.right, left + piece.w),
        top: Math.min(box.top, top), bottom: Math.max(box.bottom, top + piece.h)
      };
    }, { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity });
  }

  function towerView() {
    const bounds = towerBounds();
    const scale = Math.min(1, (W - 24) / (bounds.right - bounds.left), (H - 56) / (bounds.bottom - bounds.top));
    return {
      scale,
      x: (W - (bounds.left + bounds.right) * scale) / 2,
      y: H - 18 - bounds.bottom * scale
    };
  }

  function towerSections() {
    const { top, bottom, left, right } = towerBounds();
    const scale = Math.min(.82, (W - 26) / (right - left));
    const windowHeight = H - 80;
    const distance = Math.max(0, (bottom - top) * scale - windowHeight);
    const pages = 1 + Math.ceil(distance / (windowHeight - 28));
    return Array.from({ length: pages }, (_, i) => ({
      scale,
      x: (W - (left + right) * scale) / 2,
      y: 30 - top * scale - i * distance / Math.max(1, pages - 1)
    }));
  }

  function spriteBounds(piece) {
    let bounds = inspectionBounds.get(piece);
    if (bounds) return bounds;
    const sprite = piece.lit;
    const { width, height } = sprite;
    const pixels = sprite.getContext("2d").getImageData(0, 0, width, height).data;
    let left = width, right = 0, top = height, bottom = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (pixels[(y * width + x) * 4 + 3] < 100) continue;
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y + 1);
      }
    }
    bounds = [left * piece.w / width, top * piece.h / height, right * piece.w / width, bottom * piece.h / height];
    inspectionBounds.set(piece, bounds);
    return bounds;
  }

  function focusFloor(number) {
    const layer = state.stack[number];
    if (!state.inspection || !layer || number < 1) return;
    const piece = pieces[layer.id];
    const [left, top, right, bottom] = spriteBounds(piece);
    const track = level.service || level.mission ? (level.serviceWidth ?? 8) : 0;
    const adjustedRight = track ? Math.max(right, serviceEdge(layer) - layer.x + piece.anchorX + track / 2) : right;
    const scale = Math.min(2.55, (W - 22) / (adjustedRight - left), (H - 100) / (bottom - top));
    const x = layer.x - piece.anchorX + (left + adjustedRight) / 2;
    const y = layer.y - piece.anchorY + (top + bottom) / 2;
    state.inspection.number = number;
    state.view = { x: W / 2 - x * scale, y: H * .49 - y * scale, scale };
    inspectLabel.textContent = "第 " + number + " 层 · " + piece.name;
    previousFloor.disabled = number === 1;
    nextFloor.disabled = number === goal;
    [...floorPicker.children].forEach((button, index) => {
      if (index + 1 === number) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
    if (document.activeElement?.disabled) pickFloor.focus({ preventScroll: true });
    draw();
  }

  function toggleFloorPicker(open) {
    floorPicker.hidden = !open;
    pickFloor.setAttribute("aria-expanded", String(open));
    if (open) floorPicker.querySelector('[aria-current="true"]')?.focus({ preventScroll: true });
    else pickFloor.focus({ preventScroll: true });
  }

  function beginReview(kind, support) {
    state.phase = "review";
    state.flash = null;
    state.review = { kind, support, elapsed: 0, camera: state.camera, target: kind === "collapse" ? null : towerView() };
    if (goal >= 20 && kind === "win") {
      const views = towerSections();
      state.review.sections = [...new Set([0, Math.floor(views.length / 2), views.length - 1])].map(i => views[i]);
    }
    state.view = { x: 0, y: state.camera, scale: 1 };
    if (kind !== "win") audio.play("wobble");
  }

  function finishReview() {
    const { kind, support } = state.review;
    state.review = null;
    if (kind === "win") {
      state.phase = "won";
      state.message = "楼房完工。";
    } else if (kind === "collapse") {
      state.phase = "crumbling";
      state.collapse = { elapsed: 0, remaining: state.stack.length, ...support };
      state.message = "第 " + support.joint + " 层接缝失去平衡。";
    } else {
      state.phase = "ready";
      state.view = null;
      state.time = -.40;
      state.message = "第 " + support.joint + " 层接缝接近失衡，可以使用对齐。";
    }
    if (kind === "win" && state.stage === 0) {
      if (badgeTesting || !badges[0]) {
        awardBadge(playMode === "world");
        return;
      }
      state.roundBadge = true;
    }
    if (kind === "win" && state.stage === 1 && playMode === "world") {
      state.cocoaPending = true;
      state.view = cocoaCloseUp(missionPoint(goal + 1));
      refresh();
      openOverlay(cocoaIntro, levelButton, cocoaRepair.hidden ? cocoaRelease : cocoaRepair);
      return;
    }
    refresh();
  }

  function updateReview(dt) {
    const review = state.review;
    review.elapsed += dt;
    if (review.kind === "collapse") {
      if (review.elapsed >= (reducedMotion ? .10 : .38)) finishReview();
      return;
    }
    if (review.sections) {
      const index = Math.floor(review.elapsed / .72);
      state.view = review.sections[Math.min(index, review.sections.length - 1)];
      if (index >= review.sections.length) finishReview();
      return;
    }
    if (goal >= 20 || reducedMotion) {
      state.view = review.target;
      if (review.elapsed >= .70) finishReview();
      return;
    }
    const pan = reducedMotion ? .22 : 1.15;
    const hold = review.kind === "warning" ? .35 : .65;
    const total = pan + hold;
    const returning = review.kind === "warning" && review.elapsed > total;
    const linear = returning
      ? 1 - Math.min(1, (review.elapsed - total) / pan)
      : Math.min(1, review.elapsed / pan);
    const t = linear * linear * (3 - 2 * linear);
    const { target, camera } = review;
    state.view = { x: target.x * t, y: camera + (target.y - camera) * t, scale: 1 + (target.scale - 1) * t };
    if (review.elapsed >= total + (review.kind === "warning" ? pan : 0)) finishReview();
  }

  function updateProgress(done) {
    count.textContent = done;
    progress.setAttribute("aria-valuenow", done);
    [...progress.children].forEach((segment, i) => segment.classList.toggle("is-filled", i < done));
  }

  function renderClock() {
    const text = state.elapsed.toFixed(1);
    if (displayedTime !== text) {
      displayedTime = text;
      time.textContent = text;
    }
    time.parentElement.classList.toggle("is-over", state.elapsed > level.target);
  }

  function resetScore() {
    state.firstDrops = [];
    state.elapsed = 0;
    state.started = false;
    state.result = null;
    state.shareImage = null;
    state.mission = null;
    state.missionStep = 0;
    state.missionMessage = "";
    state.cocoaPending = false;
    state.missionFailed = false;
    state.roundBadge = false;
  }

  function showEntry(visible) {
    entry.hidden = !visible;
    gameSections.forEach(section => { section.inert = visible || townVisible; });
    townRoot.inert = visible || !townVisible || townRoot.hidden;
  }

  function canPlay(stage, mode, endlessRound = state.endlessRound) {
    if (playMode === "endless") {
      return mode === "standard" && endlessRound <= saved.endlessCleared && stage === endlessRound % catalog.length;
    }
    return scores.worldForStage(stage) === town.currentWorld() && scores.unlocked(saved, stage, mode);
  }

  function stageCaption() {
    const number = playMode === "endless" ? state.endlessRound + 1 : catalog[state.stage].number;
    return "第 " + number + " 关" + (state.mode === "fast" ? " · 快节奏" : "");
  }

  function setScreen(showTown) {
    townVisible = showTown;
    cover.hidden = true;
    townRoot.hidden = !showTown;
    shop.classList.remove("is-launching");
    shop.classList.toggle("is-town", showTown);
    gameSections.forEach(section => { section.hidden = showTown; });
    showEntry(false);
  }

  function returnToTown() {
    if (townVisible || activeOverlay || !entry.hidden || state.mission || state.cocoaPending) return;
    audio.stopVoice();
    audio.stop();
    setScreen(true);
    town.show(state.stage);
  }

  async function selectRound(stage, mode, endlessRound = state.endlessRound, onBack) {
    const option = catalog[stage];
    if (!option || !canPlay(stage, mode, endlessRound) || !entry.hidden) return;
    if (stage === state.stage && level) {
      startRound(stage, mode, level, endlessRound);
      dropButton.focus({ preventScroll: true });
      return;
    }
    const returnFocus = document.activeElement;
    entryStatus.textContent = "正在加载" + option.name + "…";
    saveList.hidden = true;
    modeChoices.hidden = true;
    entryFresh.hidden = true;
    entrySaves.hidden = true;
    entryRetry.hidden = true;
    entryBack.hidden = true;
    showEntry(true);
    try {
      const building = await loadLevel(stage);
      startRound(stage, mode, building, endlessRound);
      dropButton.focus({ preventScroll: true });
    } catch (error) {
      entryStatus.textContent = option.name + "加载失败。";
      entryRetry.hidden = false;
      entryBack.hidden = false;
      entryBack.textContent = onBack ? "返回玩法" : "返回";
      entryBack.onclick = () => {
        if (onBack) onBack();
        else {
          showEntry(false);
          returnFocus?.focus({ preventScroll: true });
        }
      };
      entryRetry.onclick = () => {
        showEntry(false);
        selectRound(stage, mode, endlessRound, onBack);
      };
      entryRetry.focus({ preventScroll: true });
      console.error(error);
    }
  }

  function startRound(stage, mode, building = level, endlessRound = state.endlessRound) {
    if (!canPlay(stage, mode, endlessRound) && !(stage === state.stage && mode === state.mode && canRebuildMission())) return;
    town.hide();
    audio.setTheme(stage >= 4 ? catalog[stage].id : "dessert");
    setScreen(false);
    resizeScene();
    state.stage = stage;
    state.mode = mode;
    state.endlessRound = endlessRound;
    level = building;
    pieces = level.pieces;
    goal = pieces.length - 1;
    state.remaining = { ...roundTools };
    state.stack = [foundation()];
    state.camera = 0;
    resetScore();
    prepareAgain(initialMessage);
    goalLabel.textContent = goal;
    targetTime.textContent = level.target;
    stageTitle.textContent = level.name;
    cityName.textContent = playMode === "endless" ? "无尽闯关" : catalog[stage].city;
    stageNumber.textContent = stageCaption();
    mapButton.textContent = playMode === "endless" ? "玩法" : "地图";
    levelButton.hidden = playMode === "endless";
    progress.setAttribute("aria-valuemax", goal);
    progress.replaceChildren(...Array.from({ length: goal }, () => document.createElement("i")));
    art.drawEmblem(emblemCtx, pieces.at(-1), stage);
    canvas.setAttribute("aria-label", "像素风" + level.name + "。云台上的工匠吊着待放楼层。");
    refresh();
    draw();
  }

  function resultDetails() {
    const { earned, precise, apronUnlocked } = state.result;
    resultStars.replaceChildren(...earned.map((star, i) => {
      const item = document.createElement("li");
      item.classList.toggle("is-earned", star);
      item.textContent = (star ? "★ " : "☆ ") + scores.medalNames[i];
      return item;
    }));
    const summary = state.elapsed.toFixed(1) + "s · 精准 " + precise + "/" + goal + " 层";
    return summary + (apronUnlocked ? " · 解锁甜品围裙" : "");
  }

  function showBadge(fresh) {
    const theme = missionThemes[state.stage];
    badgeArt.src = "徽章/" + theme.image + ".png";
    badgeArt.alt = theme.badge;
    badgeTitle.textContent = fresh ? "恭喜获得「" + theme.badge + "」" : theme.badge;
    badgeNote.textContent = theme.reward;
    const rescue = fresh && state.stage === 1;
    const revealing = rescue && !reducedMotion;
    rabbitReveal.hidden = !rescue;
    rabbitStatus.hidden = !revealing;
    badgePopup.classList.toggle("is-rescue", rescue);
    badgePopup.classList.toggle("is-revealing", revealing);
    badgeClose.textContent = fresh ? "收下徽章" : "返回";
    openOverlay(badgePopup, missionEarned, revealing ? badgePanel : badgeClose);
    if (fresh && !revealing) audio.play("badge", state.stage === 2 ? .38 : state.stage === 0 ? .42 : 0);
  }

  function awardBadge(popup = true) {
    const previouslyEarned = badges[state.stage];
    badges[state.stage] = true;
    state.roundBadge = true;
    if (!badgeTesting) scores.save(saved);
    if (previouslyEarned && !badgeTesting) state.missionMessage = "本局已接通，勋章已在收藏里。";
    refresh();
    if (popup && (!previouslyEarned || badgeTesting)) showBadge(true);
  }

  function linked(lower, upper) {
    const tolerance = state.stage === 1 ? Math.max(4, scores.contactWidth(upper, lower, pieces) * .14) : 4;
    return Math.abs(lower.x - upper.x) <= tolerance;
  }

  function serviceEdge(layer, sway = 0) {
    const piece = pieces[layer.id];
    const offset = level.mission ? 57 : piece.w - piece.anchorX - 3;
    return layer.x + sway + offset;
  }

  function missionPoint(index, fromBelow = false) {
    if (index === goal + 1) {
      const crown = state.stack[goal];
      return { x: serviceEdge(crown), y: crown.y - Math.round(pieces[goal].height * .46) };
    }
    const floor = state.stack[index];
    const below = state.stack[index - 1];
    const edge = serviceEdge(floor);
    const lowerEdge = index === 1 ? stationPoint().x : serviceEdge(below);
    const hasLowerTrack = index > 1 || hasGroundStation();
    const connected = hasLowerTrack && linked(below, floor);
    const x = connected ? (lowerEdge + edge) / 2 : (hasLowerTrack && fromBelow) ? lowerEdge : edge;
    return { x, y: floor.y };
  }

  function stationPoint() {
    const base = state.stack[0];
    const y = level.mission ? base.y - pieces[0].height + 7 : base.y - 5;
    return { x: serviceEdge({ id: 1, x: base.x }), y };
  }

  function hasGroundStation() {
    return state.stage === 1 || state.stage === 2 || !!level.mission;
  }

  function missionLeg() {
    const valves = [1, Math.floor(goal / 3) + 1, Math.floor(goal * 2 / 3) + 1, goal + 1];
    const fantasy = level.mission;
    const down = state.stage === 1 || fantasy?.direction === "down";
    const staged = state.stage === 3 || fantasy?.direction === "staged-up";
    const from = down ? goal + 1 : staged ? valves[state.missionStep] : 1;
    const to = down ? 1 : staged ? valves[state.missionStep + 1] : goal + 1;
    const direction = down ? -1 : 1;
    const fromStation = state.stage === 2 || (fantasy && !down && from === 1);
    const joints = Array.from({ length: Math.abs(to - from) }, (_, index) =>
      down ? from - index - 1 : from + index);
    return { down, from, fromStation, direction, joints };
  }

  function missionGaps(joints = missionLeg().joints) {
    return joints.filter(index => !linked(state.stack[index - 1], state.stack[index]));
  }

  function missionRepairTarget(gaps = missionGaps()) {
    return gaps.length && state.remaining.align ? alignmentTarget(gaps) : null;
  }

  function canRebuildMission() {
    return state.phase === "won" && state.missionFailed && !state.mission && !missionRepairTarget();
  }

  function startMission() {
    if (state.phase !== "won" || state.mission || activeOverlay) return;
    const theme = missionThemes[state.stage];
    if (!theme.actions?.[state.missionStep]) return;
    const { down, from, fromStation, direction, joints } = missionLeg();
    const fantasy = level.mission;
    const path = fromStation ? [stationPoint()] : [missionPoint(from, !down)];
    let blocked = 0;
    for (const joint of joints) {
      const i = down ? joint + 1 : joint;
      if (!linked(state.stack[joint - 1], state.stack[joint])) {
        blocked = joint;
        if (down) path.push(missionPoint(joint));
        break;
      }
      if (fromStation && i === 1) path.push(missionPoint(i));
      path.push(missionPoint(i + direction, !down));
    }
    if (down && !blocked) path.push(stationPoint());
    state.mission = {
      path, blocked, elapsed: 0, point: path[0], returnView: state.view,
      views: goal >= 20 ? towerSections() : [towerView()], caption: theme.running
    };
    if (down) state.mission.returnView = towerView();
    if (fantasy) {
      audio.play(fantasy.direction === "up" ? "ding" : "valve");
      audio.start(fantasy.sound);
    } else if (state.stage === 2) audio.start("lift");
    else if (state.stage === 3) {
      audio.play("valve");
      audio.start("bubbles");
    } else if (down) audio.play("valve");
    state.missionMessage = "";
    updateMission(0);
    refresh();
  }

  function pointAlong(path, progress) {
    const position = Math.max(0, Math.min(1, progress)) * (path.length - 1);
    const index = Math.floor(position);
    const from = path[index];
    const to = path[Math.min(path.length - 1, index + 1)];
    const blend = position - index;
    return { x: from.x + (to.x - from.x) * blend, y: from.y + (to.y - from.y) * blend };
  }

  function updateMission(dt) {
    const task = state.mission;
    task.elapsed += dt;
    if (state.stage === 1) {
      if (!updateCocoaFlow(task)) return;
    } else {
      const travel = reducedMotion ? .25 : Math.min(level.mission ? 5.4 : 3.2, .5 + task.path.length * .17);
      task.progress = Math.min(1, task.elapsed / travel);
      task.point = pointAlong(task.path, task.progress);
      if (level.mission && !reducedMotion) {
        const zoom = 1.24;
        state.view = { scale: zoom, x: W * .69 - task.point.x * zoom, y: H * .51 - task.point.y * zoom };
      } else {
        const closest = (best, view) => Math.abs(view.y + task.point.y * view.scale - H / 2) <
          Math.abs(best.y + task.point.y * best.scale - H / 2) ? view : best;
        state.view = task.views.reduce(closest);
      }
      if (task.elapsed < travel + .45) return;
    }
    state.view = task.returnView;
    state.mission = null;
    audio.stop();
    if (task.blocked) {
      audio.play("failed");
      const detail = task.blocked === 1 ? "底座和一楼的接口错开了。" : "第 " + task.blocked + " 层下方的接口错开了。";
      const repair = missionRepairTarget();
      state.missionMessage = detail + (repair ? "可以修好后重试。" : "可以重搭本关再试。");
      state.missionFailed = true;
      refresh();
      return;
    }
    state.missionFailed = false;
    if (state.stage === 2 || level.mission) audio.play("ding");
    state.missionStep++;
    if (state.missionStep === missionThemes[state.stage].actions.length) {
      awardBadge();
    } else {
      state.missionMessage = "这一段已接通。";
      refresh();
      missionButton.focus();
    }
  }

  function cocoaCloseUp(point) {
    const scale = 1.35;
    const distance = state.stack[0].y - point.y;
    const nearGround = 1 - Math.min(1, Math.max(0, distance / 165));
    return { scale, x: W * .66 - point.x * scale, y: H * (.40 + .24 * nearGround) - point.y * scale };
  }

  function updateCocoaFlow(task) {
    const start = task.path[0];
    const end = task.path.at(-1);
    const opening = reducedMotion ? .15 : .50;
    const speed = reducedMotion ? 740 : 180;
    const valveTime = reducedMotion ? .30 : .88;
    const travel = (end.y - start.y) / speed;
    const time = Math.max(0, task.elapsed - opening);
    if (time > 0 && !task.soundStarted) {
      task.soundStarted = true;
      audio.start("cocoa");
    }
    if (time >= travel + valveTime && !task.soundStopped) {
      task.soundStopped = true;
      audio.stop();
    }
    task.head = Math.min(end.y, start.y + time * speed);
    task.tail = Math.min(end.y, start.y + Math.max(0, time - valveTime) * speed);
    const segment = task.path.findIndex(point => point.y >= task.head);
    const before = task.path[Math.max(0, segment - 1)];
    const after = task.path[Math.max(0, segment)];
    const fraction = (task.head - before.y) / (after.y - before.y || 1);
    task.point = { x: before.x + (after.x - before.x) * fraction, y: task.head };
    state.view = cocoaCloseUp(reducedMotion && task.elapsed > opening ? end : task.point);
    if (time >= travel) {
      missionProgress.textContent = task.blocked ? "巧克力遇到断开的接口" : "巧克力流入底座";
    }
    return task.elapsed >= opening + travel + valveTime + .56;
  }

  function prepareShareImage(won) {
    const title = level.name + (won ? "盖好了！" : "搭楼记录");
    const previous = state.shareImage;
    const earnedBadge = won && state.roundBadge ? missionThemes[state.stage] : null;
    const image = {
      title, file: null, busy: false, earnedBadge,
      message: previous?.message ?? ""
    };
    state.shareImage = image;
    const bounds = towerBounds();
    const width = Math.max(270, bounds.right - bounds.left + 36);
    const badgeSpace = earnedBadge ? 50 : 0;
    const height = bounds.bottom - bounds.top + 132 + badgeSpace;
    const density = Math.min(4, 4800 / height);
    const { canvas: poster, ctx: pen } = art.surface(Math.ceil(width * density), Math.ceil(height * density));
    pen.scale(density, density);
    const centerX = width / 2;
    pen.fillStyle = "#fff4dc";
    pen.fillRect(0, 0, width, height);
    pen.strokeStyle = "#7c6954";
    pen.strokeRect(7.5, 7.5, width - 15, height - 15);
    pen.fillStyle = "#477465";
    pen.font = "600 10px sans-serif";
    pen.textAlign = "center";
    pen.fillText(cityName.textContent + " · " + stageCaption(), centerX, 27);
    pen.fillStyle = "#253f43";
    pen.font = "bold 19px sans-serif";
    pen.fillText(title, centerX, 53, width - 28);
    pen.save();
    pen.translate(centerX - (bounds.left + bounds.right) / 2, 72 - bounds.top);
    drawStack(pen, state.stack.length, won, false);
    pen.restore();
    const precise = state.result?.precise ?? state.firstDrops.filter(Boolean).length;
    pen.font = "12px sans-serif";
    pen.fillText((state.stack.length - 1) + "/" + goal + " 层 · " + state.elapsed.toFixed(1) + " 秒 · 精准 " + precise + " 层", centerX, height - 38 - badgeSpace);
    if (won) {
      pen.fillStyle = "#725129";
      const earned = scores.medalNames.filter((_, i) => state.result.earned[i]);
      pen.fillText(earned.map(name => "★ " + name).join("  "), centerX, height - 21 - badgeSpace);
    }
    const filename = level.name + "-搭楼截图.png";
    function exportPoster() {
      if (state.shareImage !== image) return;
      try {
        poster.toBlob(blob => {
          if (state.shareImage !== image) return;
          if (blob) image.file = new File([blob], filename, { type: "image/png" });
          else image.message = "截图生成失败，请重新打开这局。";
          renderShareControls();
        }, "image/png");
      } catch (error) {
        image.message = "当前浏览器限制了截图导出。";
        console.warn(error);
        renderShareControls();
      }
    }
    if (!earnedBadge) {
      exportPoster();
      return;
    }
    const icon = new Image();
    icon.src = earnedBadge.badgeArt ?? globalThis.DessertBadgeArt[earnedBadge.image];
    icon.decode().then(() => {
      const iconX = centerX - 62;
      pen.drawImage(icon, iconX, height - 54, 36, 36);
      pen.fillStyle = "#725129";
      pen.textAlign = "left";
      pen.fillText(earnedBadge.badge, iconX + 43, height - 32);
      exportPoster();
    }, exportPoster);
  }

  function renderShareControls() {
    const image = state.shareImage;
    shareButton.disabled = !image.file || image.busy;
    shareButton.textContent = image.busy ? "正在分享…" : "截图分享";
    shareStatus.textContent = image.message;
  }

  function saveShareImage(image) {
    const address = URL.createObjectURL(image.file);
    const link = document.createElement("a");
    link.href = address;
    link.download = image.file.name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(address), 60000);
    image.message = "已发起截图下载。";
  }

  async function shareScreenshot() {
    const image = state.shareImage;
    if (!image?.file || image.busy || activeOverlay) return;
    const payload = { files: [image.file] };
    if (navigator.share && navigator.canShare?.(payload)) {
      image.busy = true;
      renderShareControls();
      try {
        await navigator.share({ ...payload, title: image.title });
        image.message = "已分享本局截图。";
      } catch (error) {
        if (error.name !== "AbortError") saveShareImage(image);
      } finally {
        image.busy = false;
      }
    } else {
      saveShareImage(image);
    }
    if (state.shareImage === image && !townVisible) renderShareControls();
  }

  function refresh() {
    const active = state.phase === "ready" && !state.settling;
    const awaiting = state.phase === "ready" || state.phase === "dropping";
    updateProgress(state.phase === "failed" ? 0 : state.stack.length - 1);
    const next = awaiting ? nextId() : 0;
    nextLabel.textContent = next ? pieces[next].name : "—";
    art.drawNext(nextCtx, next ? pieces[next] : null);
    renderClock();
    dropButton.disabled = !active;
    status.textContent = state.message;
    status.classList.toggle("is-warning", state.warning);
    const won = state.phase === "won";
    const theme = missionThemes[state.stage];
    const action = theme.actions?.[state.missionStep];
    const taskReady = won && !!action && !state.mission;
    const gaps = taskReady ? missionGaps() : [];
    const repair = taskReady && missionRepairTarget(gaps);
    const available = {
      undo: (active || state.phase === "failed") && state.stack.length > 1,
      align: active ? !!alignmentTarget() : !!repair,
      hint: active && !state.hintActive,
      restart: (active || state.phase === "failed") && state.stack.length > 1
    };
    for (const button of toolButtons) {
      const tool = button.dataset.tool;
      const total = tool === "hint" ? Number(scores.hintAvailable(saved, state.stage)) : state.remaining[tool];
      button.disabled = !available[tool] || total === 0;
      button.querySelector("b").textContent = total;
      if (tool === "hint") button.classList.toggle("is-active", state.hintActive);
    }
    const finished = state.phase === "won" || state.phase === "failed";
    result.hidden = !finished || !!state.inspection || !!state.mission || state.cocoaPending;
    result.classList.toggle("is-complete", won);
    result.classList.toggle("is-tall-complete", won && goal >= 20);
    inspect.hidden = !won;
    inspectNav.hidden = !state.inspection;
    celebration.hidden = !won;
    if (won && level.completion.parentNode !== celebration) {
      level.completion.alt = level.name + "完工缩略图";
      celebration.querySelector("img")?.remove();
      celebration.append(level.completion);
    }
    resultStars.hidden = !won;
    const rebuild = won && state.missionFailed && !state.mission && !repair;
    again.textContent = rebuild ? "重搭本关" : "再玩一次";
    again.hidden = won ? !rebuild && !canPlay(state.stage, state.mode) :
      !(state.phase === "failed" && !state.remaining.undo && !state.remaining.restart);
    forward.hidden = !won;
    forward.textContent = playMode === "endless" ? "下一关" : "回地图";
    if (finished && !state.cocoaPending) {
      resultTitle.textContent = won ? level.name + "盖好了！" : "楼层失去平衡";
      resultNote.textContent = won ? resultDetails() :
        (state.remaining.undo ? "撤回一步，重新放这一层" :
          state.remaining.restart ? "重开本关，从地基再来" : "本关挑战结束");
      if (!state.shareImage || (won && state.roundBadge && !state.shareImage.earnedBadge)) prepareShareImage(won);
      renderShareControls();
    }
    missionActions.hidden = !won || (!action && !badges[state.stage]);
    missionButton.hidden = !action;
    missionButton.textContent = state.stage === 1 && state.missionFailed ? "再放一次巧克力" : action ?? "";
    missionNote.hidden = !won || !state.missionMessage;
    missionNote.textContent = state.missionMessage;
    const repairLabel = repair ? "对齐第 " + repair.index + " 层" : "";
    cocoaRepair.hidden = state.stage !== 1 || !repair;
    cocoaRepair.textContent = repairLabel;
    missionRepair.hidden = !repair;
    missionRepair.textContent = repairLabel;
    if (taskReady) {
      const cocoa = state.stage === 1;
      const hint = gaps.length ? "这段有 " + gaps.length + " 处" + (cocoa ? "管口" : "接口") +
        "错开，先经过第 " + gaps[0] + " 层的断口。" :
        cocoa ? "管道已接通，可以放巧克力。" : "这一段接口已接通。";
      if (cocoa) {
        cocoaCheck.textContent = hint;
        cocoaCheck.classList.toggle("is-blocked", gaps.length > 0);
      }
      missionNote.hidden = false;
      missionNote.textContent = state.missionMessage || hint;
      if (state.missionMessage && !state.missionFailed && gaps.length) {
        missionNote.textContent += " " + hint;
      }
    }
    missionEarned.hidden = !badges[state.stage];
    missionEarned.textContent = "查看" + theme.badge;
    missionVerdict.hidden = !won || !state.missionFailed;
    missionProgress.hidden = !state.mission;
    missionProgress.textContent = state.mission?.caption ?? "";
  }

  function release() {
    if (townVisible || state.phase !== "ready" || state.settling || activeOverlay || !entry.hidden) return;
    const layer = suspended();
    state.started = true;
    state.phase = "dropping";
    if (state.hintActive) {
      state.hintActive = false;
      state.message = "楼层正在落下。";
    }
    const worldY = tipY();
    const below = state.stack.at(-1);
    const tolerance = magnetReach(layer, below);
    const snappedX = Math.abs(layer.x - below.x) <= tolerance ? below.x : layer.x;
    state.falling = { ...layer, snappedX, velocity: 10, worldY, land: worldY + state.camera };
    refresh();
  }

  function land() {
    const { id, x: rawX, snappedX: x, worldY: y } = state.falling;
    const below = state.stack.at(-1);
    const layer = { id, x, y };
    const perfect = x === below.x && scores.isPrecise({ id, x: rawX }, below, pieces);
    const snapped = rawX !== x;
    if (state.firstDrops[id] === undefined) state.firstDrops[id] = perfect;
    layer.powersBelow = perfect || snapped;
    state.stack.push(layer);
    state.falling = null;
    const support = checkSupport(state.stack);
    const { margin } = support;
    const offset = Math.abs(rawX - below.x) / scores.contactWidth(layer, below, pieces);
    const reaction = perfect ? 1 : (snapped || offset < .29) && margin >= 9 ? 2 : 3;
    state.reaction = { expression: reaction, age: 0 };
    const missed = margin < 1 || reaction === 3;
    if (missed) audio.playMiss(state.role);
    else if (perfect && id !== goal) audio.play("perfect");
    state.flash = layer.powersBelow ? { x: below.x, y: y + state.camera + Math.min(16, pieces[below.id].height * .45), age: 0, type: "power" } : null;
    state.warning = false;

    if (margin < 1) {
      beginReview("collapse", support);
      state.message = support.lowestLoad ? "下方接缝承不住上方的重量。" : "落点超出楼板支撑范围。";
      state.warning = true;
    } else if (id === goal) {
      if (!perfect) state.reaction = { expression: "celebrate", age: 0 };
      audio.play("complete", missed ? .38 : 0);
      beginReview("win", support);
      const precise = state.firstDrops.filter(Boolean).length;
      state.result = {
        ...scores.complete(saved, state.stage, state.mode, state.elapsed, precise, goal, level.target,
          playMode === "endless" ? state.endlessRound : null),
        precise
      };
      state.message = "从塔顶看看盖好的整栋楼。";
      if (state.stage === 1) {
        finishReview();
        return;
      }
    } else {
      state.phase = "ready";
      state.time = -.40;
      state.settling = goal >= 20 && Math.abs(cameraTarget() - state.camera) > .5;
      const serviceGap = !!missionThemes[state.stage].actions && !linked(below, layer);
      state.warning = margin < 13 || serviceGap;
      state.message = serviceGap ? "第 " + id + " 层" + (state.stage === 1 ? "管口" : "任务接口") + "错开。" +
        (state.remaining.undo ? "可撤回重放。" : state.remaining.align ? "可使用单层对齐。" : "") :
        state.warning ? "已经偏到边缘，可以先对齐楼层。" :
        perfect ? "精准接合，下方楼层亮灯。" : snapped ? "磁吸接合，下方楼层亮灯。" : "楼层已落稳，可以继续往上盖。";
      if (margin < 9 && id >= 3 && state.warnedJoint !== support.joint) {
        state.warnedJoint = support.joint;
        if (goal < 20) {
          beginReview("warning", support);
          state.message = "楼身开始晃动，看看下方接缝。";
        } else {
          state.reaction.swayJoint = support.joint;
          audio.play("wobble");
        }
      }
    }
    refresh();
  }

  function prepareAgain(message) {
    state.phase = "ready";
    state.time = -.37;
    state.hintActive = false;
    state.falling = null;
    state.collapse = null;
    state.review = null;
    state.view = null;
    state.inspection = null;
    state.shareImage = null;
    state.mission = null;
    state.settling = false;
    state.warnedJoint = null;
    state.particles.length = 0;
    state.flash = null;
    state.reaction = null;
    audio.stopVoice();
    audio.stop();
    state.message = message;
    state.warning = false;
  }

  function roundAlignmentTarget() {
    return state.phase === "won" ? missionRepairTarget() : alignmentTarget();
  }

  function alignmentTarget(joints) {
    const stack = state.stack;
    const tryFloor = index => {
      const floor = stack[index];
      const lower = stack[index - 1];
      const x = lower.x;
      const offset = Math.abs(floor.x - x);
      if (offset <= .75) return null;
      const trial = stack.slice();
      trial[index] = { ...floor, x };
      if (checkSupport(trial).margin < 1) return null;
      const above = stack[index + 1];
      const gain = offset + (above ? Math.abs(above.x - floor.x) - Math.abs(above.x - x) : 0);
      return { index, x, gain };
    };
    let best = null;
    for (let index = stack.length - 1; index > 0; index--) {
      if (joints && !joints.includes(index)) continue;
      const target = tryFloor(index);
      if (target && (!best || target.gain > best.gain)) best = target;
    }
    return best;
  }

  function alignFloor(target) {
    if (!target || !state.remaining.align) return false;
    state.remaining.align--;
    const { index, x } = target;
    const floor = state.stack[index];
    floor.x = x;
    floor.powersBelow = true;
    state.message = "已将第 " + index + " 层与下方对齐。";
    if (state.phase === "won") {
      state.shareImage = null;
      state.missionMessage = "";
      if (state.cocoaPending) state.view = cocoaCloseUp(missionPoint(index));
    } else {
      state.flash = { x, y: floor.y + state.camera, age: 0, type: "align" };
    }
    state.warning = checkSupport(state.stack).margin < 13;
    state.warnedJoint = null;
    return true;
  }

  function useTool(tool) {
    const button = toolButtons.find(item => item.dataset.tool === tool);
    if (button.disabled || activeOverlay || !entry.hidden) return;
    if (tool === "undo") {
      state.remaining.undo--;
      state.stack.pop();
      state.camera = cameraTarget();
      prepareAgain("已撤回一层，可以重新放下。");
    } else if (tool === "align") {
      if (!alignFloor(roundAlignmentTarget())) return;
    } else if (tool === "hint") {
      if (!scores.spendHint(saved, state.stage)) {
        refresh();
        return;
      }
      state.hintActive = true;
      state.message = "提醒卡已使用。楼顶亮起时，放下这一层。";
      dropButton.focus({ preventScroll: true });
    } else {
      state.remaining.restart--;
      state.stack = [foundation()];
      state.camera = 0;
      resetScore();
      prepareAgain("已重开，从地基重新搭。");
    }
    refresh();
    draw();
  }

  function openOverlay(panel, trigger, initialFocus) {
    panel.hidden = false;
    activeOverlay = panel;
    overlayOpener = trigger;
    trigger.setAttribute("aria-expanded", "true");
    crewButton.inert = true;
    levelButton.inert = true;
    mapButton.inert = true;
    controls.inert = true;
    result.inert = true;
    initialFocus.focus();
  }

  function closeOverlay() {
    if (!activeOverlay) return;
    activeOverlay.hidden = true;
    overlayOpener.setAttribute("aria-expanded", "false");
    crewButton.inert = false;
    levelButton.inert = false;
    mapButton.inert = false;
    controls.inert = false;
    result.inert = false;
    activeOverlay = null;
    overlayOpener.focus();
    overlayOpener = null;
  }

  function updateOutfit() {
    const unlocked = scores.totalStars(saved) >= scores.apronGoal;
    outfitButton.hidden = !unlocked;
    outfitNote.textContent = unlocked ? "已解锁甜品围裙" : "标准关累计 " + scores.apronGoal + " 星解锁围裙";
    outfitButton.textContent = saved.apron ? "脱下围裙" : "穿上围裙";
    outfitButton.setAttribute("aria-pressed", String(saved.apron));
  }

  function scoreLine(record) {
    return record.time === null ? "暂无成绩" :
      record.stars.filter(Boolean).length + "/3 星 · 最快 " + record.time.toFixed(1) + "s";
  }

  function levelChoice(i, mode, title, note, allowed) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = mode === "fast" ? "shop-level-fast" : "shop-level-main";
    button.dataset.level = i;
    button.dataset.mode = mode;
    button.disabled = !allowed;
    const label = document.createElement("strong");
    label.textContent = title;
    const detail = document.createElement("small");
    detail.textContent = note;
    button.append(label, detail);
    button.addEventListener("click", () => {
      closeOverlay();
      if (i !== state.stage || mode !== state.mode || state.phase === "won") selectRound(i, mode);
    });
    return button;
  }

  function openLevels() {
    const stars = scores.totalStars(saved);
    starSummary.textContent = "标准关 " + stars + "/" + catalog.length * 3 + " 星 · " +
      (stars >= scores.apronGoal ? "甜品围裙已解锁" : scores.apronGoal + " 星解锁围裙");
    levelGrid.replaceChildren(...catalog.flatMap((option, i) => {
      const record = saved.levels[i];
      const buildFromMap = i !== state.stage && i === saved.townBuilt;
      const standard = canPlay(i, "standard") && !buildFromMap;
      const fast = canPlay(i, "fast");
      const card = document.createElement("div");
      card.className = "shop-level-card";
      card.classList.toggle("is-current", i === state.stage);
      const description = document.createElement("p");
      description.className = "shop-level-description";
      description.textContent = option.floorCount + " 层 · " + option.target + "s · " + option.description;
      card.append(
        levelChoice(i, "standard", option.number + ". " + option.name, standard ? scoreLine(record.standard) :
          scores.worldForStage(i) !== town.currentWorld() ? "从地图进入该地区" :
          i < saved.townBuilt ? "两地全部重建后可重玩" :
          buildFromMap ? "前往地图上的工地开启" : "重建上一栋后开放", standard),
        description,
        levelChoice(i, "fast", "快节奏", fast ? scoreLine(record.fast) : "两地全部重建后解锁", fast)
      );
      if (badges[i]) {
        const badge = missionThemes[i];
        const stamp = document.createElement("p");
        stamp.className = "shop-level-badge";
        const icon = document.createElement("img");
        icon.src = "徽章/" + badge.image + ".png";
        icon.alt = "";
        stamp.append(icon, badge.badge);
        card.append(stamp);
      }
      if (option.number !== 1) return [card];
      const heading = document.createElement("h3");
      heading.className = "shop-level-group";
      heading.textContent = option.city;
      return [heading, card];
    }));
    openOverlay(levelDialog, levelButton, levelDialog.querySelector(".shop-close"));
  }

  function chooseRole(id) {
    saved.role = id;
    town.setRole(id);
    scores.save(saved);
    updateCrewChoice(id);
  }

  function updateCrewChoice(id) {
    state.role = id;
    state.reaction = null;
    crewGrid.querySelectorAll("button").forEach((item, index) => {
      item.setAttribute("aria-pressed", String(id === index));
    });
  }

  roles.forEach((role, id) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-pressed", String(state.role === id));
    const portrait = document.createElement("canvas");
    portrait.width = 64;
    portrait.height = 64;
    portrait.setAttribute("aria-hidden", "true");
    art.drawPortrait(portrait.getContext("2d"), id);
    const label = document.createElement("span");
    label.textContent = role.name;
    const job = document.createElement("small");
    job.textContent = role.title;
    label.append(job);
    button.append(portrait, label);
    button.addEventListener("click", () => {
      chooseRole(id);
      closeOverlay();
    });
    crewGrid.append(button);
  });

  crewButton.addEventListener("click", () => {
    updateOutfit();
    openOverlay(crewDialog, crewButton, crewGrid.children[state.role]);
  });
  levelButton.addEventListener("click", openLevels);
  mapButton.addEventListener("click", () => {
    if (playMode === "world") returnToTown();
    else if (!state.mission && !activeOverlay) openModeMenu(mapButton);
  });
  townModeButton.addEventListener("click", () => openModeMenu(townModeButton));
  outfitButton.addEventListener("click", () => {
    saved.apron = !saved.apron;
    scores.save(saved);
    updateOutfit();
  });
  closeCrewButton.addEventListener("click", closeOverlay);
  levelDialog.querySelector(".shop-close").addEventListener("click", closeOverlay);
  for (const panel of [crewDialog, levelDialog]) {
    panel.addEventListener("click", event => {
      if (event.target === panel) closeOverlay();
    });
    panel.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeOverlay();
      } else if (event.key === "Tab") {
        const items = [...panel.querySelectorAll("button:not([disabled]):not([hidden])")];
        const first = items[0];
        const last = items.at(-1);
        const active = document.activeElement;
        if (event.shiftKey && active === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && active === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  }
  again.addEventListener("click", () => startRound(state.stage, state.mode));
  forward.addEventListener("click", () => {
    if (playMode === "world") returnToTown();
    else {
      const next = state.endlessRound + 1;
      selectRound(next % catalog.length, "standard", next);
    }
  });
  shareButton.addEventListener("click", shareScreenshot);
  missionButton.addEventListener("click", startMission);
  for (const button of [cocoaRepair, missionRepair]) {
    button.addEventListener("click", () => {
      if (button.hidden || (button === cocoaRepair ? activeOverlay !== cocoaIntro : !!activeOverlay)) return;
      if (!alignFloor(missionRepairTarget())) return;
      refresh();
      draw();
      if (button.hidden) (button === cocoaRepair ? cocoaRelease : missionButton).focus();
    });
  }
  cocoaRelease.addEventListener("click", () => {
    state.cocoaPending = false;
    closeOverlay();
    startMission();
  });
  cocoaIntro.addEventListener("keydown", event => {
    if (event.key === "Tab") {
      event.preventDefault();
      (cocoaRepair.hidden || document.activeElement === cocoaRepair ? cocoaRelease : cocoaRepair).focus();
    }
  });
  missionEarned.addEventListener("click", () => showBadge(false));
  badgeClose.addEventListener("click", closeOverlay);
  coatedRabbit.addEventListener("animationend", event => {
    if (event.animationName !== "dessert-uncoat" || activeOverlay !== badgePopup) return;
    badgePopup.classList.remove("is-revealing");
    rabbitStatus.hidden = true;
    audio.play("badge");
    badgeClose.focus();
  });
  badgePopup.addEventListener("keydown", event => {
    if (event.key === "Escape") closeOverlay();
    if (event.key === "Tab") {
      event.preventDefault();
      (badgePopup.classList.contains("is-revealing") ? badgePanel : badgeClose).focus();
    }
  });
  inspect.addEventListener("click", () => {
    if (state.phase !== "won" || activeOverlay) return;
    state.inspection = { number: goal, returnView: state.view };
    floorPicker.replaceChildren(...Array.from({ length: goal }, (_, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = index + 1;
      button.setAttribute("aria-label", "第 " + (index + 1) + " 层 · " + pieces[index + 1].name);
      button.addEventListener("click", () => {
        focusFloor(index + 1);
        toggleFloorPicker(false);
      });
      return button;
    }));
    refresh();
    focusFloor(goal);
    toggleFloorPicker(false);
  });
  previousFloor.addEventListener("click", () => focusFloor(state.inspection.number - 1));
  nextFloor.addEventListener("click", () => focusFloor(state.inspection.number + 1));
  pickFloor.addEventListener("click", () => toggleFloorPicker(floorPicker.hidden));
  closeInspection.addEventListener("click", () => {
    state.view = state.inspection.returnView;
    state.inspection = null;
    refresh();
    draw();
    inspect.focus();
  });
  inspectNav.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    if (floorPicker.hidden) closeInspection.click();
    else toggleFloorPicker(false);
  });
  dropButton.addEventListener("click", release);
  canvas.addEventListener("click", release);
  for (const button of toolButtons) {
    button.addEventListener("click", () => useTool(button.dataset.tool));
  }
  window.addEventListener("keydown", event => {
    if (event.code !== "Space" || event.repeat || activeOverlay || townVisible) return;
    if (event.target.closest?.("button, input, textarea, select")) return;
    event.preventDefault();
    release();
  });

  const sampleCache = new WeakMap();
  function particleSamples(piece) {
    const cached = sampleCache.get(piece);
    if (cached) return cached;
    const data = atob(piece.crumbs);
    const points = [];
    for (let i = 0; i < data.length; i += 3) {
      const x = data.charCodeAt(i);
      const y = data.charCodeAt(i + 1);
      if (reducedMotion && (x % 8 !== 1 || y % 8 !== 1)) continue;
      points.push({ x, y, color: piece.colors[data.charCodeAt(i + 2)] });
    }
    sampleCache.set(piece, points);
    return points;
  }

  function towerSway(index) {
    const review = state.review;
    const support = state.collapse ?? (review && review.kind !== "win" ? review.support : null);
    if (!support && !reducedMotion && state.reaction?.swayJoint && index >= state.reaction.swayJoint) {
      const t = state.reaction.age;
      return Math.sin(t * 10) * Math.max(0, 1.6 - t);
    }
    if (!support || reducedMotion || index < support.joint) return 0;
    const t = state.collapse?.elapsed ?? review.elapsed;
    const height = state.stack[support.joint].y - state.stack[index].y;
    const pendulum = Math.sin(t * (goal >= 20 ? 8 : 16)) * .65 + .35 * support.direction;
    return pendulum * Math.min(goal >= 20 ? 4 : 10, 1.5 + height * .055);
  }

  function crumbleLayer(layer, direction, sway) {
    const piece = pieces[layer.id];
    const width = piece.w;
    for (const point of particleSamples(piece)) {
      state.particles.push({
        x: layer.x + sway - piece.anchorX + point.x,
        y: layer.y - piece.anchorY + point.y,
        vx: 19 * direction + (Math.random() - .5) * 57 + (point.x / width - .5) * 26,
        vy: -15 + Math.random() * 45,
        size: Math.random() > .3 ? 2 : 3,
        color: point.color
      });
    }
  }

  function drawCocoaPipe(ctx, width, height, worldTop) {
    const left = -width / 2;
    const wall = 1.5;
    const liquidLeft = left + wall;
    const liquidWidth = width - wall * 2;
    ctx.fillStyle = "rgba(219, 237, 220, .26)";
    ctx.fillRect(left, 0, width, height);
    const flow = state.mission;
    if (flow) {
      const top = Math.max(0, flow.tail - worldTop);
      const bottom = Math.min(height, flow.head - worldTop);
      if (bottom > top) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(liquidLeft, top, liquidWidth, bottom - top);
        ctx.clip();
        ctx.fillStyle = "#67341f";
        ctx.fillRect(liquidLeft, top, liquidWidth, bottom - top);
        ctx.fillStyle = "#9a502b";
        ctx.fillRect(liquidLeft + 1, top, liquidWidth - 2, bottom - top);
        ctx.fillStyle = "#d59059";
        const travel = (flow.elapsed * 158 - worldTop) % 23;
        for (let y = top - 24; y < bottom + 24; y += 23) {
          ctx.fillRect(liquidLeft + 2, y + travel, 1.5, 11);
          ctx.fillRect(liquidLeft + liquidWidth - 2.5, y + travel + 10, 1, 6);
        }
        ctx.restore();
      }
    }
    ctx.fillStyle = "rgba(64, 49, 37, .85)";
    ctx.fillRect(left, 0, 1, height);
    ctx.fillRect(left + width - 1, 0, 1, height);
    ctx.fillStyle = "rgba(255, 254, 228, .80)";
    ctx.fillRect(left + 1, 0, 1, height);
    ctx.fillRect(left + width - 2, 0, 1, height);
    const art = level.service;
    const collar = Math.round(art.height * .115);
    ctx.drawImage(art, 0, 0, art.width, collar, left - 1, 0, width + 2, 3);
    ctx.drawImage(art, 0, art.height - collar, art.width, collar, left - 1, height - 2, width + 2, 3);
  }

  function drawService(ctx, visibleLayers, sway) {
    if (!level.service && !level.mission) return;
    const rim = index => serviceEdge(state.stack[index], sway(index));
    const joins = (a, b) => linked(state.stack[a], state.stack[b]);
    const station = hasGroundStation() ? stationPoint() : null;
    const width = level.serviceWidth ?? 8;
    for (let i = 1; i < visibleLayers; i++) {
      const layer = state.stack[i];
      const piece = pieces[layer.id];
      const edge = rim(i);
      const next = i + 1 < visibleLayers && joins(i, i + 1);
      const previous = i > 1 && joins(i - 1, i);
      const topX = next ? (edge + rim(i + 1)) / 2 : edge;
      const joinsBase = i === 1 && station && joins(0, i);
      const bottomX = previous ? (edge + rim(i - 1)) / 2 :
        joinsBase ? (edge + station.x) / 2 : edge;
      // A roof's crown projects above the shaft terminal.
      const height = layer.id === goal ? Math.round(piece.height * .46) : piece.height;
      const worldTop = layer.y - height;
      ctx.save();
      ctx.transform(1, 0, (bottomX - topX) / height, 1, topX, worldTop);
      if (level.mission) drawFantasyTrack(ctx, width, height, next, previous || joinsBase);
      else if (state.stage === 1) drawCocoaPipe(ctx, width, height, worldTop);
      else ctx.drawImage(level.service, -width / 2, 0, width, height + (previous ? 1 : 0));
      ctx.restore();
    }
    if (level.elevator && visibleLayers > 2 && !state.mission) {
      const i = Math.max(1, Math.floor((visibleLayers - 1) / 2));
      const y = state.stack[i].y - pieces[i].height * .65;
      ctx.drawImage(level.elevator, rim(i) - 10, y, 20, 23);
    }
  }

  function drawFantasyTrack(ctx, width, height, next, previous) {
    const track = level.service;
    const tiles = Math.max(1, Math.round(height / 18));
    const depth = height + (previous ? 1 : 0);
    for (let i = 0; i < tiles; i++) {
      const top = Math.round(depth * i / tiles);
      const bottom = Math.round(depth * (i + 1) / tiles);
      ctx.drawImage(track, -width / 2, top, width, bottom - top);
    }
    if (!next) art.rect(ctx, -width / 2 - 1, 0, width + 2, 1, "#302a38");
    if (!previous) art.rect(ctx, -width / 2 - 1, height - 1, width + 2, 1, "#302a38");
  }

  function drawGroundStation(ctx, visibleLayers, sway) {
    if (!hasGroundStation()) return;
    const base = state.stack[0];
    const { x, y: entry } = stationPoint();
    const top = base.y - pieces[0].height;
    const joinsFirst = visibleLayers > 1 && linked(base, state.stack[1]);
    const topX = joinsFirst ? (x + serviceEdge(state.stack[1], sway(1))) / 2 : x;
    if (level.mission) {
      const { light, accent } = level.mission;
      ctx.save();
      ctx.transform(1, 0, (x - topX) / 7, 1, topX, top);
      ctx.drawImage(level.service, -4.5, 0, 9, 8);
      ctx.restore();
      art.rect(ctx, x - 6, entry - 1, 12, 3, "#332a37");
      art.rect(ctx, x - 5, entry - 2, 10, 2, accent);
      art.rect(ctx, x - 3, entry - 2, 6, 1, light);
      return;
    }
    art.rect(ctx, x - 12, entry - 2, 24, 7, state.stage === 1 ? "#624636" : "#5d7564");
    art.rect(ctx, x - 10, entry - 3, 20, 2, "#e3c78c");
    if (state.stage === 1) {
      art.rect(ctx, x - 8, entry - 6, 16, 4, "#734028");
      art.rect(ctx, x - 7, entry - 6, 14, 1, "#bd7a4f");
      const height = Math.max(5, entry - 6 - top);
      ctx.save();
      ctx.transform(1, 0, (x - topX) / height, 1, topX, top);
      drawCocoaPipe(ctx, 12, height, top);
      ctx.restore();
    } else {
      const h = Math.max(12, entry - top);
      ctx.save();
      ctx.transform(1, 0, (x - topX) / h, 1, topX, entry - h);
      ctx.drawImage(level.service, -7, 0, 14, h);
      ctx.restore();
      art.rect(ctx, x - 4, entry - 8, 8, 7, "#315e55");
      art.rect(ctx, x, entry - 7, 1, 6, "#d2d392");
      art.rect(ctx, x - 9, entry, 18, 2, "#ddcb91");
    }
  }

  function drawFantasyMission(ctx, task) {
    const { x, y } = task.point;
    const sprite = level.runner;
    const size = level.id === "skull" ? 23 : level.id === "gold" ? 10 : 9;
    const fit = size / Math.max(sprite.width, sprite.height);
    const width = Math.round(sprite.width * fit);
    const height = Math.round(sprite.height * fit);
    if (level.id === "skull") {
      ctx.drawImage(sprite, Math.round(x - width / 2), Math.round(y - height * .55), width, height);
      return;
    }
    const count = level.id === "lava" ? 14 : level.id === "gold" ? 3 : 6;
    ctx.save();
    for (let i = count - 1; i >= 0; i--) {
      const p = task.progress - i * (level.id === "lava" ? .007 : .029);
      if (p < 0) continue;
      const item = pointAlong(task.path, p);
      const flicker = level.id === "castle" ? (i % 2 ? -2 : 2) : 0;
      ctx.globalAlpha = 1 - i / count * .54;
      ctx.drawImage(sprite, Math.round(item.x + flicker - width / 2), Math.round(item.y - height / 2), width, height);
    }
    ctx.restore();
  }

  function tick(dt, wallTime) {
    if (activeOverlay || document.hidden) return;
    if (state.started && !state.settling && (state.phase === "ready" || state.phase === "dropping")) {
      state.elapsed += wallTime;
      renderClock();
    }
    if (state.phase === "ready" && !state.settling) state.time += dt;
    if (state.falling) {
      state.falling.velocity += 850 * dt;
      state.falling.y += state.falling.velocity * dt;
      if (state.falling.y >= state.falling.land) land();
    }
    if (state.phase === "ready") {
      const target = cameraTarget();
      state.camera += (target - state.camera) * Math.min(1, dt * (state.settling ? 8 : 11));
      if (state.settling && Math.abs(target - state.camera) < .8) {
        state.camera = target;
        state.settling = false;
        refresh();
      }
    }
    if (state.review) updateReview(dt);
    if (state.mission) updateMission(dt);
    if (state.collapse) {
      const fall = state.collapse;
      fall.elapsed += dt;
      const gap = reducedMotion ? .11 : .28;
      const shouldHaveFallen = Math.min(state.stack.length - 1, Math.floor(fall.elapsed / gap) + 1);
      const before = fall.remaining;
      while (fall.remaining > state.stack.length - shouldHaveFallen) {
        fall.remaining--;
        crumbleLayer(state.stack[fall.remaining], fall.direction, towerSway(fall.remaining));
      }
      if (fall.remaining !== before && ((state.stack.length - fall.remaining) % 3 === 1 || fall.remaining === 1)) {
        audio.play("crumble");
      }
      if (fall.remaining !== before) updateProgress(Math.max(0, fall.remaining - 1));
      const focus = state.stack[fall.remaining - 1];
      const focusY = focus.y - pieces[focus.id].height * .36;
      const targetY = Math.max(0, H * .56 - focusY);
      state.view.y += (targetY - state.view.y) * Math.min(1, dt * (reducedMotion ? 13 : 7));
      if (fall.remaining === 1 && fall.elapsed >= (state.stack.length - 1) * gap + .60) {
        state.phase = "failed";
        state.collapse = null;
        state.camera = 0;
        state.view = null;
        state.message = "这一塔倒下了。";
        refresh();
      }
    }
    for (const particle of state.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 295 * dt;
    }
    const view = state.view ?? { x: 0, y: state.camera, scale: 1 };
    state.particles = state.particles.filter(particle =>
      particle.y * view.scale + view.y < H + 4 &&
      particle.y * view.scale + view.y > -75 &&
      particle.x * view.scale + view.x > -5 &&
      particle.x * view.scale + view.x < W + 5
    );
    if (state.flash) {
      state.flash.age += dt;
      if (state.flash.age > .50) state.flash = null;
    }
    if (state.reaction) {
      state.reaction.age += dt;
      if (state.reaction.age > 1.1) state.reaction = null;
    }
  }

  function drawMedallion(ctx, x, y, size, half) {
    const coin = level.medallion;
    const left = Math.round(x - size / 2);
    const top = Math.round(y - size / 2);
    if (!half) {
      ctx.drawImage(coin, left, top, size, size);
      return;
    }
    const sourceSplit = Math.round(coin.height / 2);
    const split = Math.round(size / 2);
    const lower = half === "lower";
    ctx.drawImage(coin, 0, lower ? sourceSplit : 0, coin.width, lower ? coin.height - sourceSplit : sourceSplit,
      left, top + (lower ? split : 0), size, lower ? size - split : split);
  }

  function drawGoldJoints(ctx, visibleLayers, sway) {
    if (!level.medallion || visibleLayers < 2) return;
    for (let i = 2; i < visibleLayers; i++) {
      const lower = state.stack[i - 1];
      const upper = state.stack[i];
      const lowerX = lower.x + sway(i - 1);
      const upperX = upper.x + sway(i);
      const size = i === 2 ? 23 : 18;
      if (Math.abs(lowerX - upperX) <= .75) {
        drawMedallion(ctx, (lowerX + upperX) / 2, upper.y, size);
      } else {
        drawMedallion(ctx, upperX, upper.y, size, "upper");
        drawMedallion(ctx, lowerX, upper.y, size, "lower");
      }
    }
    const top = state.stack[visibleLayers - 1];
    if (top.id < goal) {
      drawMedallion(ctx, top.x + sway(visibleLayers - 1), top.y - pieces[top.id].height, top.id === 1 ? 23 : 18, "lower");
    }
  }

  function drawHangingGoldJoints(ctx, layer, x) {
    if (!level.medallion) return;
    if (layer.id > 1) drawMedallion(ctx, x, layer.y, layer.id === 2 ? 23 : 18, "upper");
    if (layer.id < goal) drawMedallion(ctx, x, layer.y - pieces[layer.id].height, layer.id === 1 ? 23 : 18, "lower");
  }

  function drawStack(ctx, visibleLayers, won, animate = true) {
    const sway = animate ? towerSway : () => 0;
    for (let i = 1; i + 1 < visibleLayers; i++) {
      const lower = state.stack[i];
      const upper = state.stack[i + 1];
      const piece = pieces[lower.id];
      const stretch = piece.height - piece.previousHeight;
      if (!piece.connectionProfile || stretch <= 0 || Math.abs(lower.x - upper.x) > 3) continue;
      const upperX = upper.x + sway(i + 1);
      const lowerX = lower.x + sway(i);
      for (let dy = 0; dy <= stretch; dy++) {
        const x = upperX + (lowerX - upperX) * dy / stretch;
        ctx.drawImage(piece.connectionProfile, Math.round(x - piece.anchorX), upper.y + dy, piece.w, 1);
      }
    }
    for (let i = 0; i < visibleLayers; i++) {
      const layer = state.stack[i];
      const powered = won || (i + 1 < visibleLayers && state.stack[i + 1].powersBelow);
      art.drawLayer(ctx, pieces[layer.id], layer.x + sway(i), layer.y, powered);
    }
    drawService(ctx, visibleLayers, sway);
    if (visibleLayers > 0) drawGroundStation(ctx, visibleLayers, sway);
    for (let i = visibleLayers - 1; i >= 0; i--) {
      const layer = state.stack[i];
      const piece = pieces[layer.id];
      if (piece.front) {
        ctx.drawImage(piece.front, Math.round(layer.x + sway(i) - piece.anchorX), Math.round(layer.y - piece.anchorY), piece.w, piece.h);
      }
    }
    drawGoldJoints(ctx, visibleLayers, sway);
  }

  function draw() {
    ctx.drawImage(level.world, 0, 0, W, H);
    const won = state.phase === "won" || state.review?.kind === "win";
    const visibleLayers = state.collapse ? state.collapse.remaining
      : state.phase === "failed" ? 1
      : state.phase === "won" && goal >= 20 && !state.inspection && !state.mission ? 0
      : state.stack.length;
    ctx.save();
    const view = state.view ?? { x: 0, y: Math.round(state.camera), scale: 1 };
    ctx.translate(view.x, view.y);
    ctx.scale(view.scale, view.scale);
    art.drawGround(ctx, state.stage, state.stack[0].y - 1, -view.x / view.scale,
      (W - view.x) / view.scale, (H - view.y) / view.scale);
    drawStack(ctx, visibleLayers, won);
    if (state.mission) {
      const { x, y } = state.mission.point;
      if (level.mission) {
        drawFantasyMission(ctx, state.mission);
      } else if (level.elevator) {
        ctx.drawImage(level.elevator, x - 10, y - 12, 20, 23);
        if (hamster.complete && hamster.naturalWidth) ctx.drawImage(hamster, x - 4, y - 4, 8, 8);
      } else if (state.stage === 3) {
        for (let i = 0; i < 3; i++) art.spark(ctx, x + (i - 1) * 3, y + i * 5, "#fff2ac");
        if (state.missionStep === 2 && orangeBird.complete && orangeBird.naturalWidth) {
          const crown = state.stack[goal];
          ctx.drawImage(orangeBird, crown.x + 13, crown.y - pieces[goal].hookRise - 8, 14, 12);
        }
      } else if (state.mission.head >= state.mission.path.at(-1).y && state.mission.tail < state.mission.head) {
        const outside = state.mission.blocked ? 1 : 0;
        for (let i = 0; i < 6; i++) {
          const step = (state.mission.elapsed * 112 + i * 8) % 42;
          art.rect(ctx, x + (i % 3 - 1) * 3 + outside * step * .36, y + step, 2, i % 2 ? 3 : 2, i % 2 ? "#783719" : "#b06137");
        }
        if (outside) {
          ctx.strokeStyle = "#ee9068";
          ctx.lineWidth = 1;
          ctx.strokeRect(x - 11, y - 5, 22, 11);
        }
      }
    }
    for (const particle of state.particles) {
      art.rect(ctx, particle.x, particle.y, particle.size, particle.size, particle.color);
    }
    ctx.restore();
    const held = state.phase === "ready" ? suspended() : null;
    if (held && !state.settling && state.hintActive) {
      const top = tipY() + state.camera;
      const below = state.stack.at(-1);
      const reach = magnetReach(held, below);
      const ready = Math.abs(held.x - below.x) <= reach;
      const ink = ready ? "#fff4a8" : "#4f786c";
      for (let y = top - 27; y < top - 6; y += 6) art.rect(ctx, below.x, y, 1, 3, ink);
      for (const x of [below.x - reach, below.x + reach]) {
        art.rect(ctx, x - 1, top - 11, 3, 3, "#436056");
        art.rect(ctx, x, top - 11, 1, ready ? 5 : 3, ink);
      }
      if (ready) art.spark(ctx, below.x, top - 6, ink);
    }

    const building = state.phase === "ready" || state.phase === "dropping";
    const reaction = state.reaction?.expression ?? (state.phase === "dropping" ? 3 : 0);
    if (building) {
      art.drawFisher(ctx, state.role, state.phase === "dropping" ? "drop" : "hold",
        saved.apron && scores.totalStars(saved) >= scores.apronGoal, reaction);
    }
    if (held) {
      const layer = held;
      const top = layer.y - pieces[layer.id].hookRise;
      art.drawRope(ctx, layer.x, top, true);
      art.drawLayer(ctx, pieces[layer.id], layer.x, layer.y, false, true);
      drawHangingGoldJoints(ctx, layer, layer.x);
    } else if (state.falling) {
      const layer = state.falling;
      art.drawRope(ctx, layer.x * .52 + center * .48, 95, false);
      const pull = 1 - Math.max(0, Math.min(1, (layer.land - layer.y) / 24));
      const x = layer.x + (layer.snappedX - layer.x) * pull;
      art.drawLayer(ctx, pieces[layer.id], x, layer.y, false, true);
      drawHangingGoldJoints(ctx, layer, x);
    }
    if (state.flash) {
      const { x, y, age, type } = state.flash;
      ctx.globalAlpha = 1 - age * 1.7;
      const flight = age * 33;
      art.spark(ctx, x - 27 - flight, y - 9 - flight * .79, "#fff7ca");
      art.spark(ctx, x + 25 + flight, y - 18 - flight * .60, "#fff7ca");
      if (type === "align") art.spark(ctx, center, y - 10 - flight, "#fff7ca");
      ctx.globalAlpha = 1;
    }
  }

  let previous = performance.now();
  document.addEventListener("visibilitychange", () => { previous = performance.now(); });
  function frame(now) {
    const wallTime = Math.max(0, (now - previous) / 1000);
    previous = now;
    if (!townVisible && entry.hidden) {
      tick(Math.min(.04, wallTime), wallTime);
      draw();
    }
    requestAnimationFrame(frame);
  }
  function showLaunch() {
    town.hide();
    audio.stopVoice();
    audio.stop();
    townVisible = true;
    townRoot.hidden = true;
    gameSections.forEach(section => { section.hidden = true; });
    shop.classList.remove("is-town");
    shop.classList.add("is-launching");
  }

  function showCover() {
    showLaunch();
    showEntry(false);
    cover.hidden = false;
    coverEnter.focus({ preventScroll: true });
  }

  function selectSave(slot) {
    activeSlot = slot;
    if (!profiles.has(slot)) profiles.set(slot, scores.read(catalog.length, slot));
    saved = profiles.get(slot);
    badges = badgesFor(saved);
    town.loadProgress(saved);
    updateCrewChoice(saved.role);
    openModeMenu();
  }

  function showSavePicker() {
    showLaunch();
    cover.hidden = true;
    entryStatus.textContent = "选择存档";
    saveList.replaceChildren(...scores.listSlots(catalog.length).map(({ slot, empty, progress }) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = empty ? "shop-save-slot is-empty" : "shop-save-slot";
      const name = document.createElement("strong");
      name.textContent = "存档 " + slot;
      const summary = document.createElement("small");
      summary.textContent = empty ? "新游戏" :
        "已重建 " + progress.townBuilt + "/" + catalog.length + " · 无尽第 " + (progress.endlessCleared + 1) + " 关";
      button.append(name, summary);
      button.onclick = () => selectSave(slot);
      return button;
    }));
    saveList.hidden = false;
    modeChoices.hidden = true;
    entryRetry.hidden = true;
    entryFresh.hidden = true;
    entrySaves.hidden = true;
    entryBack.hidden = false;
    entryBack.textContent = "返回封面";
    entryBack.onclick = showCover;
    showEntry(true);
    saveList.children[(activeSlot ?? 1) - 1].focus();
  }

  function openModeMenu(opener) {
    entryStatus.textContent = "存档 " + activeSlot + " · 选择玩法";
    entryEndless.querySelector("small").textContent = saved.endlessCleared ?
      "继续挑战第 " + (saved.endlessCleared + 1) + " 关" : "盖好一栋，直接挑战下一关";
    saveList.hidden = true;
    modeChoices.hidden = false;
    entryRetry.hidden = true;
    entryBack.hidden = false;
    entryBack.textContent = opener ? "返回" : "返回存档";
    entrySaves.hidden = !opener;
    entryFresh.hidden = !badgeTesting || saved.townBuilt === 0;
    entryBack.onclick = () => {
      if (!opener) {
        showSavePicker();
        return;
      }
      showEntry(false);
      opener.focus({ preventScroll: true });
    };
    showEntry(true);
    entryStart.focus({ preventScroll: true });
  }

  async function enterMode(nextMode, fresh = false) {
    modeChoices.inert = true;
    entryFresh.hidden = true;
    entryBack.hidden = true;
    entrySaves.hidden = true;
    if (fresh) town.reset();
    scores.save(saved);
    const stage = saved.endlessCleared % catalog.length;
    if (nextMode === "world") audio.setTheme(town.currentWorld() ? "valley" : "dessert");
    else audio.setTheme(stage >= 4 ? catalog[stage].id : "dessert");
    const withMusic = await Promise.race([audio.begin(), new Promise(resolve => setTimeout(resolve, 360, false))]);
    if (withMusic) await new Promise(resolve => setTimeout(resolve, 50));
    modeChoices.inert = false;
    playMode = nextMode;
    previous = performance.now();
    if (playMode === "world") {
      setScreen(true);
      town.show();
    } else {
      showEntry(false);
      selectRound(stage, "standard", saved.endlessCleared, () => openModeMenu());
    }
  }
  entryStart.onclick = () => enterMode("world");
  entryEndless.onclick = () => enterMode("endless");
  entryFresh.onclick = () => enterMode("world", true);
  entrySaves.onclick = showSavePicker;
  coverEnter.onclick = showSavePicker;
  coverEnter.disabled = false;
  requestAnimationFrame(frame);
})();

