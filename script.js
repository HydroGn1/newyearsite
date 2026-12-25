/**
 * Hello 2027 — shared site logic
 *
 * - Midnight countdown to 1 Jan 2027 00:00:00 (local time)
 * - Confetti bursts periodically + big burst at midnight
 * - Balloon "wish" animation at 12:00 AM
 * - Ambient audio toggle (soft chime loop)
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
  let audioCtx = null;
  let oscillator = null;
  let gainNode = null;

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

    startAmbientAudio();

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

  // ---------- Ambient soft chime (Web Audio API) ----------
  function startAmbientAudio() {
    if (audioCtx) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContext();
      gainNode = audioCtx.createGain();
      gainNode.gain.value = 0.05;
      gainNode.connect(audioCtx.destination);

      oscillator = audioCtx.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(520, audioCtx.currentTime);
      oscillator.connect(gainNode);
      oscillator.start();

      // gentle swell
      const now = audioCtx.currentTime;
      gainNode.gain.setValueAtTime(0.02, now);
      gainNode.gain.exponentialRampToValueAtTime(0.06, now + 4);
    } catch (err) {
      console.log('Audio not available:', err);
    }
  }

  if (els.soundBtn) {
    let audioOn = false;
    els.soundBtn.addEventListener('click', () => {
      audioOn = !audioOn;
      if (audioOn) startAmbientAudio();
      else if (oscillator) {
        oscillator.stop();
        oscillator = null;
        audioCtx = null;
      }
      els.soundBtn.textContent = audioOn ? '🔊' : '♪';
      els.soundBtn.setAttribute('aria-pressed', String(audioOn));
    });
  }

  // ---------- Boot ----------
  setInterval(updateCountdown, 1000);
  updateCountdown();
})();
