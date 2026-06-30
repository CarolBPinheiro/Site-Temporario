const OST_PATH = 'assets/music/darkaria.mp3';
const OST_VOLUME = 0.5;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ─── ÁUDIO ─── */
class Audio {
  constructor() {
    this.ctx = null;
    this.ost = document.getElementById('ost-audio');
    this.musicOn = false;
    if (this.ost) {
      this.ost.volume = OST_VOLUME;
      this.ost.src = OST_PATH;
    }
  }

  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.gain = this.ctx.createGain();
    this.gain.gain.value = 0.5;
    this.gain.connect(this.ctx.destination);
  }

  resume() {
    this.init();
    if (this.ctx?.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur, vol = 0.08, type = 'sine') {
    this.resume();
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.gain);
    o.start(t); o.stop(t + dur);
  }

  noise(dur, vol = 0.2) {
    this.resume();
    const t = this.ctx.currentTime;
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(g); g.connect(this.gain);
    src.start(t);
  }

  awakening() { this.noise(0.7, 0.25); this.tone(80, 1, 0.12); }
  activation() { this.tone(300, 1.5, 0.06, 'sawtooth'); [523,659,784,1047].forEach((f,i) => setTimeout(() => this.tone(f, 0.6, 0.05), 1500 + i * 120)); }
  typeClick() { this.tone(800 + Math.random() * 300, 0.03, 0.02, 'square'); }
  unlock() { [392,494,587,784,988].forEach((f,i) => setTimeout(() => this.tone(f, 0.8, 0.08), i * 100)); }
  heart() { this.tone(220, 3, 0.07); setTimeout(() => this.tone(330, 2, 0.06), 500); }

  async playMusic() {
    this.resume();
    if (!this.ost) return;
    try {
      this.ost.volume = OST_VOLUME;
      await this.ost.play();
      this.musicOn = true;
    } catch (e) {
      console.warn('Música bloqueada pelo navegador — interaja com a página primeiro.');
    }
  }

  stopMusic() {
    if (!this.ost) return;
    this.ost.pause();
    this.ost.currentTime = 0;
    this.musicOn = false;
  }

  toggleMusic() {
    if (this.musicOn) { this.stopMusic(); return false; }
    this.playMusic();
    return this.musicOn;
  }
}

/* ─── NEBLINA ─── */
class Fog {
  constructor(canvas) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
    this.dots = [];
    this.resize();
    window.addEventListener('resize', () => this.resize());
    for (let i = 0; i < 35; i++) this.dots.push(this.mk());
  }

  resize() { this.c.width = innerWidth; this.c.height = innerHeight; }

  mk() {
    return {
      x: Math.random() * innerWidth, y: Math.random() * innerHeight,
      r: Math.random() * 70 + 40,
      sx: (Math.random() - .5) * .3, sy: (Math.random() - .5) * .15,
      a: Math.random() * .04 + .01, h: Math.random() > .5 ? 270 : 200
    };
  }

  draw() {
    this.ctx.clearRect(0, 0, this.c.width, this.c.height);
    this.dots.forEach((p) => {
      p.x += p.sx; p.y += p.sy;
      if (p.x < -p.r) p.x = innerWidth + p.r;
      if (p.x > innerWidth + p.r) p.x = -p.r;
      if (p.y < -p.r) p.y = innerHeight + p.r;
      if (p.y > innerHeight + p.r) p.y = -p.r;
      const g = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, `hsla(${p.h},60%,40%,${p.a})`);
      g.addColorStop(1, 'transparent');
      this.ctx.fillStyle = g;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      this.ctx.fill();
    });
    requestAnimationFrame(() => this.draw());
  }
}

/* ─── PARTÍCULAS ─── */
class Particles {
  constructor(canvas) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
    this.list = [];
    this.on = false;
    window.addEventListener('resize', () => { this.c.width = innerWidth; this.c.height = innerHeight; });
    this.c.width = innerWidth; this.c.height = innerHeight;
  }

  start() {
    this.on = true;
    this.list = Array.from({ length: 50 }, () => this.spawn());
    this.loop();
  }

  spawn() {
    const cx = innerWidth / 2, cy = innerHeight / 2 - 40;
    return {
      x: cx + (Math.random() - .5) * 180, y: cy + (Math.random() - .5) * 180,
      vx: (Math.random() - .5) * 1.2, vy: -Math.random() * 2 - .3,
      s: Math.random() * 3 + 1, life: 1, dec: Math.random() * .004 + .003,
      h: Math.random() > .5 ? 280 : 185
    };
  }

  loop() {
    if (!this.on) return;
    this.ctx.clearRect(0, 0, this.c.width, this.c.height);
    if (this.list.length < 70 && Math.random() > .6) this.list.push(this.spawn());
    this.list = this.list.filter((p) => {
      p.x += p.vx; p.y += p.vy; p.life -= p.dec; p.vy -= .008;
      if (p.life <= 0) return false;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.s * p.life, 0, Math.PI * 2);
      this.ctx.fillStyle = `hsla(${p.h},80%,70%,${p.life * .6})`;
      this.ctx.fill();
      return true;
    });
    requestAnimationFrame(() => this.loop());
  }
}

/* ─── DIGITAÇÃO ─── */
function typeText(el, text, audio, speed = 45) {
  return new Promise((resolve) => {
    el.innerHTML = '<span class="cursor"></span>';
    let i = 0;
    const cur = el.querySelector('.cursor');
    const tick = () => {
      if (i < text.length) {
        const s = document.createElement('span');
        s.textContent = text[i++];
        el.insertBefore(s, cur);
        if (text[i - 1] !== ' ' && i % 3 === 0) audio.typeClick();
        setTimeout(tick, speed + Math.random() * 20);
      } else { cur.remove(); resolve(); }
    };
    tick();
  });
}

function dialog(speaker, cls = '') {
  const box = document.createElement('div');
  box.className = `dialog-box ${cls}`;
  box.innerHTML = `<div class="dialog-speaker">${speaker}</div><div class="dialog-text"></div>`;
  document.getElementById('dialog-container').appendChild(box);
  requestAnimationFrame(() => box.classList.add('visible'));
  return box.querySelector('.dialog-text');
}

function clearDialogs() {
  document.getElementById('dialog-container').innerHTML = '';
}

/* ─── APP ─── */
class App {
  constructor() {
    this.audio = new Audio();
    this.fog = new Fog(document.getElementById('fog-canvas'));
    this.particles = new Particles(document.getElementById('particle-canvas'));
    this.phase = 'intro';
    this.userName = '';
    this.fog.draw();
    this.bind();
    setTimeout(() => document.getElementById('shadow-layer').classList.add('active'), 500);
  }

  bind() {
    const params = new URLSearchParams(location.search);
    const saved = localStorage.getItem('hunter_name');
    this.userName = params.get('nome') || params.get('name') || saved || '';

    if (this.userName) {
      document.getElementById('user-name').textContent = this.userName;
    } else {
      document.getElementById('name-modal').classList.remove('hidden');
    }

    document.getElementById('btn-access').onclick = () => this.activate();
    document.getElementById('btn-confirm-name').onclick = () => this.confirmName();
    document.getElementById('name-input').onkeydown = (e) => { if (e.key === 'Enter') this.confirmName(); };
    document.getElementById('audio-toggle').onclick = () => {
      const on = this.audio.toggleMusic();
      document.getElementById('audio-toggle').classList.toggle('active', on);
    };
    document.querySelectorAll('.btn-choice').forEach((b) => {
      b.onclick = () => this.choice(b.dataset.choice);
    });

    document.addEventListener('click', () => this.audio.resume(), { once: true });

    setInterval(() => {
      const n = new Date();
      const p = (v) => String(v).padStart(2, '0');
      document.getElementById('system-time').textContent =
        `${p(n.getHours())}:${p(n.getMinutes())}:${p(n.getSeconds())}`;
    }, 1000);
  }

  confirmName() {
    const input = document.getElementById('name-input');
    const name = input.value.trim();
    if (!name) { input.style.borderColor = '#ff006e'; setTimeout(() => input.style.borderColor = '', 800); return; }
    this.userName = name;
    localStorage.setItem('hunter_name', name);
    document.getElementById('user-name').textContent = name;
    document.getElementById('name-modal').classList.add('hidden');
    this.audio.awakening();
  }

  async activate() {
    if (this.phase !== 'intro') return;
    this.phase = 'activating';

    this.audio.resume();
    this.audio.awakening();
    await this.audio.playMusic();
    document.getElementById('audio-toggle').classList.add('active');

    document.getElementById('glitch-overlay').classList.add('active');
    this.audio.activation();
    await wait(800);
    document.getElementById('glitch-overlay').classList.remove('active');

    document.getElementById('phase-intro').classList.remove('active');
    document.getElementById('phase-system').classList.add('active');
    this.phase = 'system';

    await wait(300);
    document.getElementById('hud-frame').classList.add('visible');
    await wait(500);
    document.getElementById('user-panel').classList.add('visible');

    await wait(800);
    const status = document.getElementById('user-status');
    status.textContent = 'Conexão prioritária estabelecida';
    status.classList.add('highlight');

    await wait(400);
    document.getElementById('status-bars').classList.add('visible');
    await wait(300);
    document.getElementById('bar-hp').style.width = '100%';
    document.getElementById('bar-mana').style.width = '100%';
    await wait(600);
    document.getElementById('bar-love').style.width = '100%';
    document.getElementById('love-value').textContent = 'MAX';

    await wait(1500);
    await this.upgradeRank();
    await wait(1000);
    await this.systemDialog();
    await wait(500);
    document.getElementById('choice-panel').classList.remove('hidden');
  }

  async upgradeRank() {
    const badge = document.getElementById('rank-badge');
    badge.classList.add('rank-upgrading');
    this.audio.unlock();
    await wait(500);
    badge.classList.remove('rank-e', 'rank-upgrading');
    badge.classList.add('rank-s');
    document.getElementById('rank-letter').textContent = 'S+';
    document.getElementById('rank-title').textContent = 'Inevitável';
  }

  async systemDialog() {
    const el = dialog('[ SISTEMA ]', 'system-msg');
    await typeText(el, 'Sistema detectou um vínculo raro…', this.audio);
    await wait(600);

    const l1 = document.createElement('span');
    l1.className = 'unlock';
    el.appendChild(l1);
    await typeText(l1, 'Classificação do vínculo: S+', this.audio, 42);

    const l2 = document.createElement('span');
    l2.className = 'unlock';
    el.appendChild(l2);
    await typeText(l2, 'Resultado: inevitável.', this.audio, 42);
    this.audio.unlock();
  }

  async choice(c) {
    if (c === 'nao') {
      const el = dialog('[ SISTEMA ]', 'system-msg');
      await typeText(el, 'Opção inválida para o destino.', this.audio);
      await wait(1500);
      clearDialogs();
      return;
    }
    document.getElementById('choice-panel').classList.add('hidden');
    await this.reveal();
  }

  async reveal() {
    clearDialogs();

    const love = dialog('♥', 'love-msg');
    await typeText(love, 'Eu te amo.', this.audio, 55);
    await wait(2000);

    document.getElementById('shadow-layer').classList.add('dissipating');
    await wait(1500);

    document.getElementById('phase-system').classList.remove('active');
    document.getElementById('phase-reveal').classList.add('active');
    clearDialogs();

    this.audio.heart();
    this.particles.start();
    await wait(500);
    document.getElementById('heart-container').classList.add('visible');

    await wait(2500);
    const line1 = document.getElementById('final-line-1');
    line1.textContent = 'Você é meu personagem favorito nessa história.';
    line1.classList.add('visible');

    await wait(2000);
    const sig = document.getElementById('final-signature');
    sig.textContent = 'Assinado: alguém que te ama mais do que qualquer dungeon.';
    sig.classList.add('visible');
    this.phase = 'done';
  }
}

document.addEventListener('DOMContentLoaded', () => new App());
