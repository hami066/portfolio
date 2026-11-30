(() => {
  const storageKey = "dessert-city-scores-v2";
  const slots = [1, 2, 3];
  const progressKeys = new WeakMap();
  const unavailableStorage = new Map();
  const medalNames = ["通关", "稳叠", "速通"];
  const precisionRatio = .07;
  const precisionGoal = .80;
  const apronGoal = 8;
  const stagesPerWorld = 4;

  function emptyRun() {
    return { stars: [false, false, false], time: null };
  }

  function normalizeRun(value) {
    return {
      stars: medalNames.map((_, i) => value?.stars?.[i] === true),
      time: Number.isFinite(value?.time) && value.time > 0 ? value.time : null
    };
  }

  function slotKey(slot) {
    return slot === 1 ? storageKey : storageKey + "-slot-" + slot;
  }

  function storedSlot(key) {
    if (unavailableStorage.has(key)) return unavailableStorage.get(key);
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value && typeof value === "object" && !Array.isArray(value) ? value : null;
    } catch {
      return null;
    }
  }

  function normalize(saved, levelCount) {
    return {
      levels: Array.from({ length: levelCount }, (_, i) => ({
        standard: normalizeRun(saved?.levels?.[i]?.standard),
        fast: normalizeRun(saved?.levels?.[i]?.fast)
      })),
      apron: saved?.apron === true,
      role: [0, 1, 2, 3].includes(saved?.role) ? saved.role : 0,
      townWorld: saved?.townWorld === 1 ? 1 : 0,
      // Map construction begins at the ruins even when an older save has tower scores.
      townBuilt: Number.isInteger(saved?.townBuilt) ? Math.max(0, Math.min(levelCount, saved.townBuilt)) : 0,
      endlessCleared: Number.isSafeInteger(saved?.endlessCleared) ? Math.max(0, saved.endlessCleared) : 0,
      alignCards: Number.isSafeInteger(saved?.alignCards) && saved.alignCards > 0 ? saved.alignCards : 0,
      hintsUsed: Array.from({ length: Math.ceil(levelCount / stagesPerWorld) }, (_, i) => saved?.hintsUsed?.[i] === true),
      badges: Array.from({ length: levelCount }, (_, i) => saved?.badges?.[i] === true)
    };
  }

  function read(levelCount, slot = 1) {
    const key = slotKey(slot);
    const progress = normalize(storedSlot(key), levelCount);
    progressKeys.set(progress, key);
    return progress;
  }

  function listSlots(levelCount) {
    return slots.map(slot => {
      const stored = storedSlot(slotKey(slot));
      return { slot, empty: stored === null, progress: normalize(stored, levelCount) };
    });
  }

  function save(progress) {
    const key = progressKeys.get(progress);
    if (!key) return;
    const latest = storedSlot(key)?.hintsUsed;
    if (latest) {
      progress.hintsUsed = progress.hintsUsed.map((used, world) => used || latest[world] === true);
    }
    try {
      localStorage.setItem(key, JSON.stringify(progress));
      unavailableStorage.delete(key);
    } catch {
      unavailableStorage.set(key, progress);
    }
  }

  function worldForStage(stage) {
    return Math.floor(stage / stagesPerWorld);
  }

  function hintAvailable(progress, stage) {
    const world = worldForStage(stage);
    return progress.hintsUsed[world] === false && storedSlot(progressKeys.get(progress))?.hintsUsed?.[world] !== true;
  }

  function spendHint(progress, stage) {
    if (!hintAvailable(progress, stage)) return false;
    progress.hintsUsed[worldForStage(stage)] = true;
    save(progress);
    return true;
  }

  function unlocked(progress, level, mode) {
    if (level === progress.townBuilt && mode === "standard") return true;
    return level < progress.townBuilt && progress.townBuilt === progress.levels.length;
  }

  function chapterCleared(progress, world) {
    return progress.townBuilt >= (world + 1) * stagesPerWorld;
  }

  function totalStars(progress) {
    return progress.levels.reduce((sum, level) => sum + level.standard.stars.filter(Boolean).length, 0);
  }

  function contactWidth(upper, lower, pieces) {
    return Math.min(pieces[upper.id].width * .86, pieces[lower.id].width * .87);
  }

  function isPrecise(upper, lower, pieces) {
    return Math.abs(upper.x - lower.x) <= contactWidth(upper, lower, pieces) * precisionRatio;
  }

  function precisionNeeded(goal) {
    return Math.ceil(goal * precisionGoal);
  }

  function complete(progress, stage, mode, elapsed, precise, goal, target, endlessRound = null) {
    const before = totalStars(progress);
    const earned = [true, precise >= precisionNeeded(goal), elapsed <= target];
    const previous = progress.levels[stage][mode] ?? emptyRun();
    progress.levels[stage][mode] = {
      stars: earned.map((star, i) => star || previous.stars[i]),
      time: previous.time === null ? elapsed : Math.min(previous.time, elapsed)
    };
    if (endlessRound === null) {
      if (mode === "standard" && stage === progress.townBuilt) progress.townBuilt++;
    } else if (endlessRound === progress.endlessCleared) {
      progress.endlessCleared = Math.min(Number.MAX_SAFE_INTEGER,progress.endlessCleared + 1);
    }
    save(progress);
    return { earned, apronUnlocked: before < apronGoal && totalStars(progress) >= apronGoal };
  }

  globalThis.DessertScores = {
    medalNames, apronGoal, read, listSlots, save, unlocked, worldForStage, hintAvailable, spendHint, chapterCleared,
    totalStars, contactWidth, isPrecise, precisionNeeded, complete
  };
})();

