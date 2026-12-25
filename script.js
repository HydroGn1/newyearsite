/**
 * Hello 2027 — shared site logic
 *
 * - Midnight countdown to 1 Jan 2027 00:00:00 (local time)
 * - Confetti bursts periodically + big burst at midnight
 * - Balloon "wish" animation at 12:00 AM
 * - Procedural music-box "Auld Lang Syne" (Web Audio API)
 */

(() => {
  'use strict';

  const TARGET = new Date('January 1, 2027 00:00:00').getTime();

  // DOM
  const els = {
    days: document.getElementById('days'),
    hours: document.getElementById('hours'),
    minutes: document.getElementById('minutes'),
    seconds: document.getElementById('seconds'),
    clock: document.getElementById('clock'),
    message: document.getElementById('countdownMessage'),
    wishBox: document.getElementById('wishBox'),
    balloonStage: document.getElementById('balloonStage'),
    soundBtn: document.getElementById('soundBtn'),
    sendWish: document.getElementById('sendWish'),
    wishInput: document.getElementById('wishInput'),
  };

  let midnightFired = false;

  // ---------- Countdown ----------
  function updateCountdown() {
    const now = Date.now();
    const diff = TARGET - now;

    if (diff <= 0 && !midnightFired) {
      midnightFired = true;
      triggerMidnight();
      return;
    }

    if (diff > 0) {
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / (1000 * 60)) % 60);
      const s = Math.floor((diff / 1000) % 60);

      if (els.days) els.days.textContent = String(d).padStart(2, '0');
      if (els.hours) els.hours.textContent = String(h).padStart(2, '0');
      if (els.minutes) els.minutes.textContent = String(m).padStart(2, '0');
      if (els.seconds) els.seconds.textContent = String(s).padStart(2, '0');
    } else {
      [els.days, els.hours, els.minutes, els.seconds].forEach(el => {
        if (el) el.textContent = '00';
      });
    }
  }

  // ---------- Midnight surprise ----------
  function triggerMidnight() {
    // Cracker / firework barrage across the sky
    fireCrackers();
    // Grand finale burst at center
    setTimeout(() => {
      confetti({
        particleCount: 220,
        spread: 140,
        origin: { y: 0.6 },
        colors: ['#ff9ff3', '#feca57', '#ff6b6b', '#54a0ff', '#48dbfb'],
      });
    }, 300);

    // Clock hidden, balloons shown
    if (els.clock) els.clock.style.display = 'none';
    if (els.message) els.message.innerHTML = "🎆<strong> HAPPY NEW YEAR 2027! 🎆</strong><br><small>Your wishes are floating up to the balloons...</small>";
    if (els.wishBox) {
      els.wishBox.setAttribute('aria-hidden', 'false');
      els.wishBox.style.display = 'block';
    }
    if (els.balloonStage) {
      els.balloonStage.setAttribute('aria-hidden', 'false');
      els.balloonStage.style.display = 'block';
      startBalloons();
    }

    Music.start();

    // Repeat mini crackers every 10s for a minute
    const end = Date.now() + 60000;
    const interval = setInterval(() => {
      fireCrackers();
      if (Date.now() >= end) clearInterval(interval);
    }, 10000);
  }

  // ---------- Firework crackers ----------
  function fireCrackers() {
    const colors = ['#ff9ff3', '#feca57', '#ff6b6b', '#54a0ff', '#48dbfb', '#8a6fb8', '#ffbe76', '#ffbe76'];
    const bursts = 14;
    let fired = 0;
    const interval = setInterval(() => {
      const x = Math.random();
      confetti({
        particleCount: 110,
        spread: 80,
        origin: { x, y: 0.55 + Math.random() * 0.2 },
        colors: [colors[Math.floor(Math.random() * colors.length)], colors[Math.floor(Math.random() * colors.length)]],
      });
      fired++;
      if (fired >= bursts) clearInterval(interval);
    }, 220);
  }

  // ---------- Balloons ----------
  let balloons = [];

  function startBalloons() {
    const stage = els.balloonStage;
    if (!stage) return;

    const colors = ['#ff6b6b', '#feca57', '#ff9ff3', '#54a0ff', '#48dbfb', '#5f27cd', '#ffbe76'];

    function spawn() {
      const b = document.createElement('div');
      b.className = 'balloon';
      b.style.background = colors[Math.floor(Math.random() * colors.length)];
      b.style.left = Math.random() * 90 + 5 + '%';
      b.style.animationDuration = (3 + Math.random() * 3) + 's';
      b.style.animationDelay = Math.random() * 5 + 's';
      stage.appendChild(b);

      setTimeout(() => b.remove(), 9000);
      setTimeout(spawn, 900 + Math.random() * 700);
    }

    spawn();
  }

  // ---------- Wish submit ----------
  if (els.sendWish && els.wishInput) {
    els.sendWish.addEventListener('click', () => {
      const text = els.wishInput.value.trim();
      if (!text) return;
      fireWishBalloon(text);
      els.wishInput.value = '';
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.8 }, colors: ['#ff9ff3', '#feca57'] });
    });
    els.wishInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        els.sendWish.click();
      }
    });
  }

  function fireWishBalloon(text) {
    const stage = els.balloonStage;
    if (!stage) return;
    const b = document.createElement('div');
    b.className = 'balloon';
    b.style.background = '#ff9ff3';
    b.style.left = '50%';
    b.style.animationDuration = '4s';
    b.style.animationDelay = '0s';
    b.style.opacity = '1';
    b.style.transform = 'translateX(-50%) translateY(260px)';
    b.title = text;
    stage.appendChild(b);
    setTimeout(() => b.remove(), 9000);
  }

  // ---------- Procedural music: "Auld Lang Syne" music box ----------
  const Music = (() => {
    const BEAT = 0.55; // seconds per beat (~109 BPM, gentle flowing feel)

    const NOTE = {
      C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
      C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
      C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
      C6: 1046.50, E6: 1318.51, G6: 1567.98,
    };

    // Melody [note, beats] — "Auld Lang Syne" (public domain)
    const MELODY = [
      ['G4', 1], ['G4', 1], ['G4', 1], ['A4', 1], ['G4', 1.5], ['C5', 0.5], ['B4', 2],
      ['G4', 1], ['G4', 1], ['G4', 1], ['A4', 1], ['G4', 1.5], ['D5', 0.5], ['C5', 2],
      ['G4', 1], ['G4', 1], ['G5', 1.5], ['E5', 0.5], ['C5', 1.5], ['D5', 0.5], ['B4', 1], ['A4', 1],
      ['F5', 1.5], ['F5', 0.5], ['E5', 1.5], ['C5', 0.5], ['D5', 1.5], ['C5', 0.5], ['C5', 2],
    ];

    // Warm pad chords { notes, beats } — 32 beats total
    const CHORDS = [
      { notes: ['C4', 'E4', 'G4'], beats: 8 },
      { notes: ['G3', 'B3', 'D4'], beats: 4 },
      { notes: ['C4', 'E4', 'G4'], beats: 4 },
      { notes: ['C4', 'E4', 'G4'], beats: 4 },
      { notes: ['A3', 'C4', 'E4'], beats: 4 },
      { notes: ['F3', 'A3', 'C4'], beats: 4 },
      { notes: ['G3', 'B3', 'D4'], beats: 2 },
      { notes: ['C4', 'E4', 'G4'], beats: 2 },
    ];

    // High twinkles every 4 beats
    const SPARKLES = ['C6', 'E6', 'G6', 'C6', 'E6', 'G6', 'E6', 'C6'];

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
      // sparkles
      for (let b = 0; b < TOTAL_BEATS; b += 4) {
        scheduleSparkle(NOTE[SPARKLES[(b / 4) % SPARKLES.length]], startTime + b * BEAT + 0.02);
      }
    }

    function updateButton() {
      if (!els.soundBtn) return;
      els.soundBtn.textContent = playing ? '🔊' : '♪';
      els.soundBtn.setAttribute('aria-pressed', String(playing));
      els.soundBtn.setAttribute('aria-label', playing ? 'Mute music' : 'Play music');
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

  if (els.soundBtn) {
    els.soundBtn.title = 'Auld Lang Syne 🎵';
    els.soundBtn.setAttribute('aria-label', 'Play music');
    els.soundBtn.addEventListener('click', () => Music.toggle());
  }

  // ---------- Boot ----------
  setInterval(updateCountdown, 1000);
  updateCountdown();
})();
