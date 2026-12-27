/**
 * Hello 2027 — shared site logic
 *
 * - Midnight countdown to 1 Jan 2027 00:00:00 (local time)
 * - Firework/cracker confetti bursts + grand finale at midnight
 * - Rising wish balloons carrying saved wishes at midnight
 * - Preview midnight reveal
 * - Procedural music-box "Auld Lang Syne" (Web Audio API)
 */

(() => {
  'use strict';

  const TARGET = new Date(2027, 0, 1, 0, 0, 0).getTime();
  const WISH_KEY = 'hello2027_wishes';
  const DEFAULT_WISHES = ['Health & calm mornings', 'More time with family', 'Learn something new'];
  const CONFETTI_COLORS = ['#CDE1FF', '#FCB88A', '#FAD3FF', '#8CD9A5'];

  // DOM — countdown page
  const cd = {
    days: document.getElementById('cd-days'),
    hours: document.getElementById('cd-hours'),
    minutes: document.getElementById('cd-minutes'),
    seconds: document.getElementById('cd-seconds'),
    countdownPanel: document.getElementById('countdown-panel'),
    midnightPanel: document.getElementById('midnight-panel'),
    balloonStage: document.getElementById('balloon-stage'),
    wishForm: document.getElementById('wish-form'),
    wishInput: document.getElementById('wish-input'),
    wishList: document.getElementById('wish-list'),
    savedWishesWrap: document.getElementById('saved-wishes-wrap'),
    wishStatus: document.getElementById('wish-status'),
    previewBtn: document.getElementById('preview-midnight-btn'),
    resetBtn: document.getElementById('reset-preview-btn'),
    fireCrackersBtn: document.getElementById('fire-crackers-btn'),
  };
  const soundBtn = document.getElementById('music-toggle');

  const hasCountdown = Boolean(
    cd.countdownPanel && cd.midnightPanel &&
    cd.days && cd.hours && cd.minutes && cd.seconds
  );

  let isPreviewing = false;
  let hasTriggeredMidnight = false;
  let miniCrackerTimer = null;
  let wishStatusTimer = null;

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function hasConfetti() {
    return typeof confetti === 'function';
  }

  // ---------- Wishes ----------
  function loadWishes() {
    try {
      const raw = localStorage.getItem(WISH_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(item => typeof item === 'string' && item.trim());
    } catch (e) {
      return [];
    }
  }

  function saveWishes(wishes) {
    try {
      localStorage.setItem(WISH_KEY, JSON.stringify(wishes));
    } catch (e) { /* ignore */ }
  }

  function renderWishes() {
    if (!cd.wishList || !cd.savedWishesWrap) return;
    const wishes = loadWishes();
    cd.wishList.innerHTML = '';
    cd.savedWishesWrap.hidden = wishes.length === 0;
    wishes.forEach((text) => {
      const li = document.createElement('li');
      li.className = 'wish-chip';
      li.textContent = text;
      cd.wishList.appendChild(li);
    });
  }

  if (cd.wishForm && cd.wishInput) {
    cd.wishForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = cd.wishInput.value.trim();
      if (!text) {
        cd.wishInput.focus();
        return;
      }
      const wishes = loadWishes();
      wishes.push(text);
      saveWishes(wishes);
      cd.wishInput.value = '';
      renderWishes();

      if (cd.wishStatus) {
        cd.wishStatus.hidden = false;
        if (wishStatusTimer) clearTimeout(wishStatusTimer);
        wishStatusTimer = setTimeout(() => {
          cd.wishStatus.hidden = true;
        }, 2600);
      }

      if (hasConfetti()) {
        confetti({
          particleCount: 40,
          spread: 70,
          origin: { x: 0.5, y: 0.82 },
          colors: CONFETTI_COLORS,
        });
      }

      // If the midnight scene is already on screen (preview or after midnight),
      // relaunch the balloons so the new wish joins them right away.
      if (cd.midnightPanel && !cd.midnightPanel.hidden) {
        launchBalloons();
      }
    });
  }

  // ---------- Firework crackers ----------
  function fireCrackers() {
    if (!hasConfetti()) return;
    const colors = CONFETTI_COLORS.concat(['#9BC7FF', '#FAD3FF', '#E9A77A']);

    // Side cannons
    confetti({ particleCount: 90, spread: 80, origin: { x: 0.15, y: 0.65 }, colors });
    confetti({ particleCount: 90, spread: 80, origin: { x: 0.85, y: 0.65 }, colors });

    // Cracker bursts popping across the sky
    let fired = 0;
    const total = 8;
    const timer = setInterval(() => {
      if (!hasConfetti()) {
        clearInterval(timer);
        return;
      }
      confetti({
        particleCount: 65,
        spread: 65 + Math.random() * 35,
        startVelocity: 40,
        origin: { x: 0.12 + Math.random() * 0.76, y: 0.28 + Math.random() * 0.3 },
        colors,
      });
      fired += 1;
      if (fired >= total) clearInterval(timer);
    }, 170);
  }

  function miniCrackers() {
    if (!hasConfetti()) return;
    [0.25, 0.5, 0.75].forEach((x, i) => {
      setTimeout(() => {
        if (!hasConfetti()) return;
        confetti({
          particleCount: 42,
          spread: 60,
          startVelocity: 36,
          origin: { x, y: 0.45 },
          colors: CONFETTI_COLORS,
        });
      }, i * 180);
    });
  }

  function startMiniCrackers() {
    if (miniCrackerTimer) clearInterval(miniCrackerTimer);
    const startedAt = Date.now();
    miniCrackerTimer = setInterval(() => {
      if (Date.now() - startedAt > 60000) {
        clearInterval(miniCrackerTimer);
        miniCrackerTimer = null;
        return;
      }
      miniCrackers();
    }, 10000);
  }

  // ---------- Rising wish balloons ----------
  function launchBalloons() {
    const stage = cd.balloonStage;
    if (!stage) return;
    stage.innerHTML = '';

    const saved = loadWishes();
    const items = saved.length > 0 ? saved : DEFAULT_WISHES;

    items.forEach((text, i) => {
      const balloon = document.createElement('div');
      balloon.className = 'wish-balloon';
      balloon.style.left = (10 + ((i * 23) % 76)) + '%';
      balloon.style.animationDelay = ((i % 8) * 0.65) + 's';

      const orb = document.createElement('div');
      orb.className = 'wish-orb';
      orb.textContent = text;

      const stringEl = document.createElement('div');
      stringEl.className = 'wish-string';

      balloon.appendChild(orb);
      balloon.appendChild(stringEl);
      stage.appendChild(balloon);

      // Keep each orb fully inside the viewport, even on narrow screens
      const stageWidth = stage.clientWidth || window.innerWidth;
      const desiredLeft = stageWidth * ((10 + ((i * 23) % 76)) / 100);
      const maxLeft = Math.max(8, stageWidth - balloon.offsetWidth - 8);
      if (desiredLeft > maxLeft) {
        balloon.style.left = maxLeft + 'px';
      }
    });
  }

  // ---------- Countdown + midnight reveal ----------
  function triggerMidnightReveal() {
    if (cd.countdownPanel) cd.countdownPanel.hidden = true;
    if (cd.midnightPanel) cd.midnightPanel.hidden = false;
    if (cd.resetBtn) cd.resetBtn.hidden = !isPreviewing;
    if (cd.balloonStage) cd.balloonStage.setAttribute('aria-hidden', 'false');

    fireCrackers();

    // Grand finale burst in the centre of the sky
    setTimeout(() => {
      if (!hasConfetti()) return;
      confetti({
        particleCount: 200,
        spread: 140,
        startVelocity: 46,
        origin: { x: 0.5, y: 0.55 },
        colors: CONFETTI_COLORS,
      });
    }, 300);

    launchBalloons();
    Music.start();
    startMiniCrackers();
  }

  function tick() {
    if (!hasCountdown || isPreviewing) return;

    const diff = TARGET - Date.now();
    if (diff <= 0) {
      if (!hasTriggeredMidnight) {
        hasTriggeredMidnight = true;
        triggerMidnightReveal();
      }
      return;
    }

    const totalSec = Math.floor(diff / 1000);
    cd.days.textContent = pad(Math.floor(totalSec / 86400));
    cd.hours.textContent = pad(Math.floor((totalSec % 86400) / 3600));
    cd.minutes.textContent = pad(Math.floor((totalSec % 3600) / 60));
    cd.seconds.textContent = pad(totalSec % 60);
  }

  if (cd.previewBtn) {
    cd.previewBtn.addEventListener('click', () => {
      isPreviewing = true;
      triggerMidnightReveal();
    });
  }

  if (cd.resetBtn) {
    cd.resetBtn.addEventListener('click', () => {
      isPreviewing = false;
      hasTriggeredMidnight = false;
      if (miniCrackerTimer) {
        clearInterval(miniCrackerTimer);
        miniCrackerTimer = null;
      }
      if (cd.midnightPanel) cd.midnightPanel.hidden = true;
      if (cd.countdownPanel) cd.countdownPanel.hidden = false;
      if (cd.balloonStage) {
        cd.balloonStage.innerHTML = '';
        cd.balloonStage.setAttribute('aria-hidden', 'true');
      }
      tick();
    });
  }

  if (cd.fireCrackersBtn) {
    cd.fireCrackersBtn.addEventListener('click', () => {
      fireCrackers();
      launchBalloons();
    });
  }

  // ---------- Procedural music: "Auld Lang Syne" music box ----------
  const Music = (() => {
    const BEAT = 0.6; // seconds per beat (100 BPM, warm lilting feel for the old year's farewell)

    const NOTE = {
      C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, Bb3: 233.08, B3: 246.94,
      C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, Bb4: 466.16, B4: 493.88,
      C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
      C6: 1046.50, D6: 1174.66, E6: 1318.51, F6: 1396.91, G6: 1567.98, A6: 1760.00,
    };

    // Melody [note, beats] — "Auld Lang Syne" (traditional Scottish air, public domain)
    // Key of F major, 4/4: one-beat pickup + 16 bars (last bar 3 beats) = 64 beats, 56 notes.
    const MELODY = [
      // Pickup ("Should")
      ['C4', 1],
      // Verse (bars 1-8)
      ['F4', 1.5], ['F4', 0.5], ['F4', 1], ['A4', 1],
      ['G4', 1.5], ['F4', 0.5], ['G4', 1], ['A4', 1],
      ['F4', 1.5], ['F4', 0.5], ['A4', 1], ['C5', 1],
      ['D5', 3], ['D5', 1],
      ['C5', 1.5], ['A4', 0.5], ['A4', 1], ['F4', 1],
      ['G4', 1.5], ['F4', 0.5], ['G4', 1], ['A4', 1],
      ['F4', 1.5], ['D4', 0.5], ['D4', 1], ['C4', 1],
      ['F4', 3], ['D5', 1],
      // Chorus (bars 9-16)
      ['C5', 1.5], ['A4', 0.5], ['A4', 1], ['F4', 1],
      ['G4', 1.5], ['F4', 0.5], ['G4', 1], ['D5', 1],
      ['C5', 1.5], ['A4', 0.5], ['A4', 1], ['C5', 1],
      ['D5', 3], ['D5', 1],
      ['C5', 1.5], ['A4', 0.5], ['A4', 1], ['F4', 1],
      ['G4', 1.5], ['F4', 0.5], ['G4', 1], ['A4', 1],
      ['F4', 1.5], ['D4', 0.5], ['D4', 1], ['C4', 1],
      ['F4', 3],
    ];

    // Warm pad chords { notes, beats } — F major, aligned to the 64-beat melody
    // (pickup 1 beat + verse 32 beats + chorus 31 beats = 64 beats)
    const CHORDS = [
      // Pickup (V)
      { notes: ['C4', 'E4', 'G4'], beats: 1 },
      // Verse
      { notes: ['F3', 'A3', 'C4'], beats: 4 },       // bar 1: F
      { notes: ['C4', 'E4', 'G4'], beats: 4 },       // bar 2: C
      { notes: ['F3', 'A3', 'C4'], beats: 4 },       // bar 3: F
      { notes: ['Bb3', 'D4', 'F4'], beats: 4 },      // bar 4: Bb
      { notes: ['F3', 'A3', 'C4'], beats: 4 },       // bar 5: F
      { notes: ['C4', 'E4', 'G4'], beats: 4 },       // bar 6: C
      { notes: ['Bb3', 'D4', 'F4'], beats: 2 },      // bar 7: Bb
      { notes: ['C4', 'E4', 'G4'], beats: 2 },       // bar 7: C
      { notes: ['F3', 'A3', 'C4'], beats: 4 },       // bar 8: F
      // Chorus
      { notes: ['F3', 'A3', 'C4'], beats: 4 },       // bar 9: F
      { notes: ['C4', 'E4', 'G4'], beats: 4 },       // bar 10: C
      { notes: ['F3', 'A3', 'C4'], beats: 4 },       // bar 11: F
      { notes: ['Bb3', 'D4', 'F4'], beats: 4 },      // bar 12: Bb
      { notes: ['F3', 'A3', 'C4'], beats: 4 },       // bar 13: F
      { notes: ['C4', 'E4', 'G4'], beats: 4 },       // bar 14: C
      { notes: ['Bb3', 'D4', 'F4'], beats: 2 },      // bar 15: Bb
      { notes: ['C4', 'E4', 'G4'], beats: 2 },       // bar 15: C
      { notes: ['F3', 'A3', 'C4'], beats: 3 },       // bar 16: F
    ];

    // High twinkles — one per bar (16 bars), chord tones of each bar
    const SPARKLES = [
      'F6', 'E6', 'A5', 'D6', 'C6', 'G6', 'F6', 'C6',
      'A5', 'E6', 'F6', 'D6', 'C6', 'G6', 'F6', 'A5',
    ];

    const TOTAL_BEATS = MELODY.reduce((sum, [, b]) => sum + b, 0);
    const CYCLE_SECONDS = TOTAL_BEATS * BEAT;

    let ctx = null;
    let master = null;
    let wet = null;
    let playing = false;
    let schedulerId = null;
    let nextCycleTime = 0;

    function createImpulse(context, seconds, decay) {
      const rate = context.sampleRate;
      const length = Math.floor(rate * seconds);
      const impulse = context.createBuffer(2, length, rate);
      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        for (let i = 0; i < length; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
        }
      }
      return impulse;
    }

    function scheduleBell(freq, time, beats) {
      const dur = Math.max(1.0, beats * BEAT * 1.4);

      // main bell tone
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(0.3, time + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(gain);
      gain.connect(master);
      gain.connect(wet);
      osc.start(time);
      osc.stop(time + dur + 0.05);

      // octave shimmer
      const shim = ctx.createOscillator();
      const shimGain = ctx.createGain();
      shim.type = 'sine';
      shim.frequency.setValueAtTime(freq * 2, time);
      shimGain.gain.setValueAtTime(0.0001, time);
      shimGain.gain.exponentialRampToValueAtTime(0.055, time + 0.008);
      shimGain.gain.exponentialRampToValueAtTime(0.0001, time + dur * 0.55);
      shim.connect(shimGain);
      shimGain.connect(master);
      shimGain.connect(wet);
      shim.start(time);
      shim.stop(time + dur * 0.55 + 0.05);
    }

    function schedulePad(freqs, time, beats) {
      const dur = beats * BEAT;
      freqs.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(850, time);

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, time);

        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.exponentialRampToValueAtTime(0.05, time + 0.55);
        gain.gain.setValueAtTime(0.05, time + Math.max(0.65, dur - 0.35));
        gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.55);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        gain.connect(wet);
        osc.start(time);
        osc.stop(time + dur + 0.65);
      });
    }

    function scheduleSparkle(freq, time) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(0.045, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.9);
      osc.connect(gain);
      gain.connect(wet);
      osc.start(time);
      osc.stop(time + 0.95);
    }

    function scheduleCycle(startTime) {
      // melody
      let t = 0;
      for (const [name, beats] of MELODY) {
        scheduleBell(NOTE[name], startTime + t * BEAT, beats);
        t += beats;
      }
      // pad chords
      let ct = 0;
      for (const chord of CHORDS) {
        schedulePad(chord.notes.map(n => NOTE[n]), startTime + ct * BEAT, chord.beats);
        ct += chord.beats;
      }
      // sparkles — one at the start of each bar (after the 1-beat pickup)
      for (let i = 0; i < SPARKLES.length; i++) {
        const b = 1 + i * 4;
        if (b < TOTAL_BEATS) {
          scheduleSparkle(NOTE[SPARKLES[i]], startTime + b * BEAT + 0.02);
        }
      }
    }

    function updateButton() {
      if (!soundBtn) return;
      soundBtn.textContent = playing ? '🔊' : '♪';
      soundBtn.classList.toggle('is-playing', playing);
      soundBtn.setAttribute('aria-pressed', String(playing));
      soundBtn.setAttribute('aria-label', playing ? 'Mute music' : 'Play music');
    }

    function start() {
      if (playing) return;
      try {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtor) return;

        ctx = new AudioCtor();
        master = ctx.createGain();
        master.gain.value = 0.8;
        master.connect(ctx.destination);

        const reverb = ctx.createConvolver();
        reverb.buffer = createImpulse(ctx, 2.4, 2.4);
        wet = ctx.createGain();
        wet.gain.value = 0.38;
        wet.connect(reverb);
        reverb.connect(master);

        const startTime = ctx.currentTime + 0.12;
        scheduleCycle(startTime);
        nextCycleTime = startTime + CYCLE_SECONDS;
        playing = true;

        // queue the next loop halfway through the current one
        schedulerId = setInterval(() => {
          if (!ctx || !playing) return;
          if (ctx.currentTime > nextCycleTime - CYCLE_SECONDS * 0.5) {
            scheduleCycle(nextCycleTime);
            nextCycleTime += CYCLE_SECONDS;
          }
        }, 400);

        // Autoplay policies: resume on the first gesture if currently suspended
        if (ctx.state === 'suspended') {
          const nudge = () => {
            if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
            window.removeEventListener('pointerdown', nudge);
            window.removeEventListener('keydown', nudge);
          };
          window.addEventListener('pointerdown', nudge);
          window.addEventListener('keydown', nudge);
          ctx.resume().catch(() => {});
        }

        updateButton();
      } catch (err) {
        console.log('Music not available:', err);
      }
    }

    function stop() {
      if (!playing && !ctx) return;
      playing = false;
      if (schedulerId) { clearInterval(schedulerId); schedulerId = null; }
      if (ctx) {
        try {
          const now = ctx.currentTime;
          master.gain.cancelScheduledValues(now);
          master.gain.setValueAtTime(master.gain.value, now);
          master.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
          const dying = ctx;
          setTimeout(() => { try { dying.close(); } catch (e) { /* ignore */ } }, 320);
        } catch (e) { /* ignore */ }
        ctx = null;
        master = null;
        wet = null;
      }
      updateButton();
    }

    function toggle() {
      if (playing) stop(); else start();
    }

    return { start, stop, toggle, isPlaying: () => playing };
  })();

  if (soundBtn) {
    soundBtn.title = 'Auld Lang Syne 🎵';
    soundBtn.setAttribute('aria-label', 'Play music');
    soundBtn.addEventListener('click', () => Music.toggle());
  }

  // ---------- Boot ----------
  if (hasCountdown) {
    renderWishes();
    tick();
    setInterval(tick, 1000);
  }
})();
