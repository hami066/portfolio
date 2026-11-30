(() => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const chords = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62],
    [60, 64, 67], [64, 67, 71], [53, 57, 60], [55, 59, 62]];
  const melody = [
    [76, null, 79, 76, 74, null, 72, null], [72, null, 76, 74, 72, null, 69, null],
    [69, 72, 77, null, 76, null, 72, null], [74, null, 71, 74, 79, null, null, null],
    [79, null, 76, 79, 84, null, 79, null], [76, null, 74, 71, 76, null, 74, null],
    [77, null, 76, 72, 69, null, 72, 74], [74, null, 71, 67, 72, null, null, null]
  ];
  const cues = {
    perfect: [[76, 0, .13], [81, .065, .15], [88, .13, .30]],
    complete: [[76, 0, .25], [79, .11, .28], [84, .22, .32], [88, .33, .60]],
    badge: [[67, 0, .25], [74, .10, .23], [79, .20, .24], [83, .31, .27], [86, .42, .39], [91, .48, .35]],
    ding: [[81, 0, .34], [88, .105, .46]],
    valve: [[51, 0, .06], [58, .06, .075]],
    failed: [[62, 0, .14], [57, .12, .19]]
  };
  const sweetBeat = 60 / 108 / 2;
  // An original D-minor theme in six eighth notes, with different orchestration by location.
  const adventure = {
    valley: { tempo: 88, bars: [0,2,3,1,0,4,5,1], lead: [0,2,3,1,4,5,6,7], scope: .58 },
    skull: { tempo: 96, bars: [0,0,2,1,3,0,5,1], lead: [0,4,2,1,3,5,6,7], scope: .79 },
    lava: { tempo: 114, bars: [0,5,3,1,0,2,5,1], lead: [4,6,3,1,0,2,6,7], scope: 1, pulse: true },
    castle: { tempo: 102, bars: [0,3,4,1,2,3,4,1], lead: [0,3,5,1,2,3,5,7], scope: .88, high: true },
    gold: { tempo: 110, bars: [0,4,2,1,3,4,5,1], lead: [4,5,2,1,3,5,6,7], scope: .94, high: true, pulse: true }
  };
  const adventureChords = [[50,57,65],[45,52,61],[46,53,62],[48,55,64],[53,60,69],[43,50,58]];
  const adventureMelody = [
    [74,0,77,76,0,69], [73,0,76,0,69,0], [70,0,74,77,0,76], [72,76,0,79,0,76],
    [74,77,81,0,77,76], [77,81,0,84,81,0], [79,0,77,74,0,70], [76,0,73,69,0,73]
  ];
  let ctx, master, music, musicTrack, effects, noiseBuffer, buttons;
  let theme = "dessert";
  let musicTimer, step = 0, nextBeat = 0, loop, loopTimer, loopNodes = [];
  const voiceBuffers = [];
  let activeVoice;
  let enabled = true;
  try { enabled = localStorage.getItem("dessert-audio") !== "off"; } catch {}

  function tone(frequency, time, duration, volume, kind = "sine", dest = effects, ending = frequency) {
    const node = ctx.createOscillator();
    const envelope = ctx.createGain();
    node.type = kind;
    node.frequency.setValueAtTime(frequency, time);
    node.frequency.exponentialRampToValueAtTime(ending, time + duration);
    envelope.gain.setValueAtTime(.0001, time);
    envelope.gain.exponentialRampToValueAtTime(volume, time + Math.min(.028, duration / 3));
    envelope.gain.exponentialRampToValueAtTime(.0001, time + duration);
    node.connect(envelope).connect(dest);
    node.start(time);
    node.stop(time + duration + .015);
  }

  function note(midi, time, duration, volume, kind, dest) {
    tone(440 * 2 ** ((midi - 69) / 12), time, duration, volume, kind, dest);
  }

  function noise(filter, frequency, time, duration, volume) {
    const source = ctx.createBufferSource();
    const eq = ctx.createBiquadFilter();
    const envelope = ctx.createGain();
    source.buffer = noiseBuffer;
    source.loop = true;
    eq.type = filter;
    eq.frequency.value = frequency;
    source.connect(eq).connect(envelope).connect(effects);
    envelope.gain.setValueAtTime(.0001, time);
    envelope.gain.exponentialRampToValueAtTime(volume, time + Math.min(.06, duration / 4));
    envelope.gain.exponentialRampToValueAtTime(.0001, time + duration);
    source.start(time);
    source.stop(time + duration + .015);
    return source;
  }

  function scheduleMusic() {
    if (ctx.state !== "running" || !enabled || document.hidden) return;
    if (nextBeat <= ctx.currentTime) nextBeat = ctx.currentTime + .012;
    while (nextBeat < ctx.currentTime + .19) {
      const track = adventure[theme];
      if (track) {
        const beat = 30 / track.tempo;
        adventureBeat(track, beat);
        step = (step + 1) % (track.bars.length * 6);
        nextBeat += beat;
        continue;
      }
      const bar = Math.floor(step / 8);
      const position = step % 8;
      const chord = chords[bar];
      const pitch = melody[bar][position];
      if (pitch) note(pitch, nextBeat, sweetBeat * 1.2, .12, "triangle", musicTrack);
      if (position === 0 || position === 4) {
        note(chord[position === 0 ? 0 : 2] - 12, nextBeat, sweetBeat * 1.65, .17, "sine", musicTrack);
      }
      if (position === 2 || position === 6) {
        chord.forEach(pitch => note(pitch, nextBeat, sweetBeat * 1.1, .044, "triangle", musicTrack));
      }
      step = (step + 1) % (chords.length * 8);
      nextBeat += sweetBeat;
    }
  }

  function adventureBeat(track, beat) {
    const bar = Math.floor(step/6), count = step%6;
    const chord = adventureChords[track.bars[bar]];
    const pitch = adventureMelody[track.lead[bar]][count];
    const at = nextBeat;
    if (count === 0) {
      note(chord[0] - 12, at, beat * 5, .18, "sine", musicTrack);
      note(chord[1] - 12, at + .12, beat * 4, .065, "triangle", musicTrack);
      note(chord[2] - 12, at + .20, beat * 4, .055, "sine", musicTrack);
    }
    if (count === 0 || count === 3 || (track.pulse && count === 5)) {
      const strong = count === 0;
      tone(strong ? 96 : 76, at, .16, track.scope * (strong ? .21 : .105), "sine", musicTrack, strong ? 42 : 51);
    }
    if (count % 3 !== 0) note(chord[count%3] + 12, at, beat * 1.1, .09 * track.scope, "triangle", musicTrack);
    if (pitch) {
      const lead = track.high ? pitch : pitch - 12;
      note(lead, at, beat * 1.9, .17 * track.scope, "triangle", musicTrack);
      note(lead + 12, at, beat * .9, .055 * track.scope, "sine", musicTrack);
      note(lead, at + beat*.66, beat * 1.6, .03 * track.scope, "sine", musicTrack);
    }
  }

  function setTheme(next) {
    if (theme === next) return;
    theme = next;
    step = 0;
    if (!ctx) return;
    const time = ctx.currentTime;
    const outgoing = musicTrack;
    outgoing.gain.cancelScheduledValues(time);
    outgoing.gain.setTargetAtTime(0,time,.042);
    setTimeout(() => outgoing.disconnect(),420);
    musicTrack = ctx.createGain();
    musicTrack.connect(music);
    nextBeat = time + .014;
    scheduleMusic();
  }

  function updateButtons() {
    const label = enabled ? "关闭声音" : "打开声音";
    for (const button of buttons) {
      button.setAttribute("aria-label", label);
      button.setAttribute("aria-pressed", String(enabled));
      button.title = label;
    }
  }

  function unlock() {
    if (!Audio || !enabled || document.hidden) return Promise.resolve(false);
    if (!ctx) {
      ctx = new Audio();
      master = ctx.createGain();
      music = ctx.createGain();
      musicTrack = ctx.createGain();
      effects = ctx.createGain();
      master.gain.value = .68;
      music.gain.value = .15;
      effects.gain.value = .59;
      musicTrack.connect(music);
      music.connect(master);
      effects.connect(master);
      master.connect(ctx.destination);
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const samples = noiseBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      musicTimer = setInterval(scheduleMusic, 75);
    }
    const ready = ctx.state === "running" ? Promise.resolve() : ctx.resume();
    return ready.then(() => {
      scheduleMusic();
      return enabled && ctx.state === "running";
    }).catch(() => false);
  }

  function play(cue, delay = 0) {
    if (!ctx || !enabled || document.hidden || ctx.state !== "running") return;
    const at = ctx.currentTime + .012 + delay;
    if (cue === "complete") {
      cues.complete.forEach(([pitch, offset, duration]) => {
        note(pitch, at + offset, duration, .30, "sine");
        note(pitch + 12, at + offset, duration * .52, .09, "sine");
        note(pitch + 19, at + offset, .095, .035, "triangle");
      });
    } else if (cues[cue]) {
      cues[cue].forEach(([pitch, delay, duration]) => note(pitch, at + delay, duration, cue === "valve" ? .14 : .15, "triangle"));
    }
    if (cue === "valve") noise("bandpass", 850, at, .11, .12);
    if (cue === "wobble") {
      for (let i = 0; i < 4; i++) {
        tone(173 - i * 13, at + .14 * i, .17, .11, "triangle", effects, 105);
        noise("bandpass", 460, at + .14 * i, .15, .16);
      }
    } else if (cue === "crumble") {
      noise("lowpass", 470, at, .38, .30);
      for (let i = 0; i < 5; i++) noise("bandpass", 890 + i * 250, at + i * .053, .085, .145);
      tone(103, at, .24, .13, "triangle", effects, 48);
    }
  }

  function playMiss(role) {
    if (!ctx || !enabled || document.hidden || ctx.state !== "running") return;
    const clip = globalThis.DessertMissVoices?.[role];
    if (!clip) return;
    if (!voiceBuffers[role]) {
      const pcm = atob(clip.pcm);
      const buffer = ctx.createBuffer(1, pcm.length / 2, clip.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        const word = pcm.charCodeAt(i * 2) | (pcm.charCodeAt(i * 2 + 1) << 8);
        samples[i] = (word << 16 >> 16) / 32768;
      }
      voiceBuffers[role] = buffer;
    }
    stopVoice();
    const source = ctx.createBufferSource();
    source.buffer = voiceBuffers[role];
    source.connect(effects);
    source.onended = () => { if (activeVoice === source) activeVoice = null; };
    activeVoice = source;
    source.start();
  }

  function stopVoice() {
    activeVoice?.stop();
    activeVoice = null;
  }

  function stop() {
    clearInterval(loopTimer);
    loop = null;
    loopNodes.forEach(node => { try { node.stop(); } catch {} });
    loopNodes = [];
    if (music) music.gain.setTargetAtTime(.15, ctx.currentTime, .16);
  }

  function start(kind) {
    stop();
    if (!ctx || !enabled || document.hidden || ctx.state !== "running") return;
    loop = kind;
    music.gain.setTargetAtTime(.095, ctx.currentTime, .14);
    const sustain = () => {
      if (!loop || !enabled || document.hidden) return;
      const at = ctx.currentTime + .02;
      if (loop === "cocoa") {
        const grain = noise("lowpass", 380 + Math.random() * 420, at, .37, .22);
        loopNodes.push(grain);
        grain.onended = () => { loopNodes = loopNodes.filter(node => node !== grain); };
        tone(110 + Math.random() * 45, at + .08, .19, .08, "sine", effects, 79);
      } else if (loop === "lift") {
        tone(93, at, .40, .18, "triangle", effects, 124);
        tone(157, at, .36, .065, "sine", effects, 186);
      } else {
        for (let i = 0; i < 4; i++) {
          const pitch = 210 + Math.random() * 440;
          tone(pitch, at + i * .08, .10, .11, "sine", effects, pitch * 1.45);
        }
      }
    };
    sustain();
    loopTimer = setInterval(sustain, 305);
  }

  function mount(root, toggles) {
    buttons = toggles;
    for (const button of buttons) button.disabled = !Audio;
    updateButtons();
    const resumeInGame = event => {
      if (!event.target.closest(".shop-entry")) unlock();
    };
    root.addEventListener("pointerdown", resumeInGame, { capture: true, passive: true });
    root.addEventListener("keydown", resumeInGame, true);
    const toggle = () => {
      enabled = !enabled;
      updateButtons();
      try { localStorage.setItem("dessert-audio", enabled ? "on" : "off"); } catch {}
      if (enabled) unlock();
      else {
        stopVoice();
        stop();
        ctx?.suspend().catch(() => {});
      }
    };
    for (const button of buttons) button.addEventListener("click", toggle);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopVoice();
        ctx?.suspend().catch(() => {});
      } else if (ctx && enabled) unlock();
    });
    window.addEventListener("pagehide", event => {
      if (event.persisted) return;
      clearInterval(musicTimer);
      stop();
      ctx?.close().catch(() => {});
    });
  }

  globalThis.DessertAudio = { mount, begin: unlock, setTheme, play, playMiss, stopVoice, start, stop };
})();
