// Dusk Canyon Run — chase-view flight through a sunset canyon.
// Fly the ring course, mind your fuel and hull, then land on the strip.
import { drawSky, drawMountains, drawCanyonFloor } from './terrain.js';
import { drawAircraft, drawRing } from './aircraft.js';
import { drawHud } from './hud.js';

const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
const W = 1280, H = 800;
const q = new URLSearchParams(location.search);
const shot = q.get('shot');

const MISSIONS = [
  { title: 'MISSION 1 · CANYON RUN', objective: 'Thread every ring, then land', rings: 6, fuel: 1 },
  { title: 'MISSION 2 · RIVER THREAD', objective: 'Low rings over the river', rings: 8, fuel: 0.8 },
  { title: 'MISSION 3 · LAST LIGHT', objective: 'Tight rings, thin fuel', rings: 10, fuel: 0.62 },
];

let mode = 'title';           // title | fly | done | crash
let missionIdx = 0, score = 0, t = 0, last = performance.now();
let keys = {}, mouse = { x: 0, y: 0, down: false };
let plane, rings, banner = '', bannerT = 0, particles = [];

function reset(idx) {
  missionIdx = idx;
  plane = {
    x: 0, y: 0, alt: 1450, speed: 148, heading: 42, bank: 0, pitch: 0,
    throttle: 0.62, fuel: MISSIONS[idx].fuel, hull: 1, dist: 0,
    toStrip: 99999, stall: false, vy: 0,
  };
  rings = [];
  for (let i = 0; i < MISSIONS[idx].rings; i++) {
    rings.push({
      at: 900 + i * 1050,
      x: Math.sin(i * 1.7 + idx) * 0.55,
      y: Math.cos(i * 2.3 + idx * 2) * 0.4,
      r: 0.34 - idx * 0.035, done: false,
    });
  }
  particles = []; banner = ''; bannerT = 0;
}

function say(text) { banner = text; bannerT = 2.4; }

function burst(x, y, col, n = 26) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = 40 + Math.random() * 190;
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 0.9, col });
  }
}

addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (mode === 'title' && (e.code === 'Enter' || e.code === 'Space')) { reset(missionIdx); mode = 'fly'; }
  if ((mode === 'done' || mode === 'crash') && e.code === 'Enter') { mode = 'title'; }
  if (mode === 'title' && ['Digit1', 'Digit2', 'Digit3'].includes(e.code)) {
    missionIdx = Number(e.code.slice(-1)) - 1; reset(missionIdx);
  }
});
addEventListener('keyup', e => { keys[e.code] = false; });
cv.addEventListener('pointermove', e => {
  const r = cv.getBoundingClientRect();
  mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1;
});
cv.addEventListener('pointerdown', () => {
  mouse.down = true;
  if (mode === 'title') { reset(missionIdx); mode = 'fly'; }
  else if (mode === 'done' || mode === 'crash') mode = 'title';
});
addEventListener('pointerup', () => { mouse.down = false; });

function step(dt) {
  t += dt;
  if (bannerT > 0) bannerT -= dt;
  particles = particles.filter(p => (p.life -= dt) > 0);
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; }
  if (mode !== 'fly') return;

  const rollIn = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0)
    + (mouse.down ? mouse.x * 1.4 : 0);
  const pitchIn = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0)
    - (mouse.down ? mouse.y * 1.2 : 0);
  if (keys.ShiftLeft || keys.ShiftRight || keys.Equal) plane.throttle = Math.min(1, plane.throttle + dt * 0.55);
  if (keys.ControlLeft || keys.Minus) plane.throttle = Math.max(0, plane.throttle - dt * 0.55);

  plane.bank += (Math.max(-1, Math.min(1, rollIn)) - plane.bank) * Math.min(1, dt * 5);
  plane.pitch += (Math.max(-1, Math.min(1, pitchIn)) - plane.pitch) * Math.min(1, dt * 4);
  plane.heading = (plane.heading + plane.bank * 26 * dt + 360) % 360;

  const targetSpeed = 52 + plane.throttle * 190 - plane.pitch * 38;
  plane.speed += (targetSpeed - plane.speed) * Math.min(1, dt * 0.9);
  plane.stall = plane.speed < 78;
  plane.vy = plane.pitch * 620 - (plane.stall ? 900 : 0) + (plane.speed - 120) * 0.7;
  plane.alt = Math.max(0, plane.alt + plane.vy * dt);
  plane.x = Math.max(-1.15, Math.min(1.15, plane.x + plane.bank * dt * 1.15));
  plane.y = Math.max(-0.85, Math.min(0.85, plane.y + plane.pitch * dt * 0.8));
  plane.dist += plane.speed * dt * 2.6;
  plane.fuel = Math.max(0, plane.fuel - dt * (0.004 + plane.throttle * 0.011));
  if (plane.fuel === 0) { plane.throttle = 0; if (Math.random() < dt * 2) say('FUEL EMPTY — GLIDE!'); }

  // canyon wall scrape
  if (Math.abs(plane.x) > 1.02 && plane.alt < 1900) {
    plane.hull -= dt * 0.16;
    if (Math.random() < dt * 8) burst(W / 2 + plane.x * 330, H * 0.62, '#ffb35c', 8);
    if (plane.hull <= 0) return crash('Hull torn open on the canyon wall');
  }

  const next = rings.find(r => !r.done);
  if (next && plane.dist >= next.at) {
    const dx = plane.x - next.x, dy = plane.y - next.y;
    if (Math.hypot(dx, dy) < next.r) {
      next.done = true;
      const centre = 1 - Math.hypot(dx, dy) / next.r;
      const pts = 300 + Math.round(centre * 500);
      score += pts;
      say(`RING CLEAN +${pts}`);
      burst(W / 2 + next.x * 330, H * 0.44 - next.y * 190, '#ffd76a', 34);
    } else {
      next.done = true; next.missed = true;
      say('RING MISSED');
    }
  }

  const allDone = rings.every(r => r.done);
  plane.toStrip = allDone ? Math.max(0, 2600 - (plane.dist - rings[rings.length - 1].at)) : 99999;
  if (allDone && plane.toStrip <= 0) {
    if (plane.alt < 520 && plane.speed < 165 && Math.abs(plane.bank) < 0.45) {
      score += 800 + Math.round(plane.fuel * 600) + Math.round(plane.hull * 400);
      mode = 'done';
    } else crash(plane.alt >= 520 ? 'Flew past the strip too high' : 'Came in too hot — gear folded');
    return;
  }
  if (plane.alt <= 4 && plane.dist > 300) crash('Met the canyon floor');
}

function crash(why) {
  mode = 'crash'; plane.crashWhy = why;
  burst(W / 2, H * 0.62, '#ff8a5c', 60);
}

function ringScreen(r) {
  const ahead = r.at - plane.dist;
  const k = 900 / Math.max(120, ahead);
  return {
    x: W / 2 + (r.x - plane.x * 0.35) * 330 * Math.min(1.6, k) - plane.bank * 60,
    y: H * 0.44 - (r.y - plane.y * 0.3) * 210 * Math.min(1.6, k),
    r: 74 * Math.min(3.2, k) * (r.r / 0.34),
    ahead,
  };
}

function draw() {
  drawSky(ctx, W, H, t);
  drawMountains(ctx, W, H, plane ? plane.dist : t * 30, plane ? plane.bank : 0);
  drawCanyonFloor(ctx, W, H, plane, t);

  if (mode === 'fly' || mode === 'done' || mode === 'crash') {
    const upcoming = rings.filter(r => !r.done && r.at - plane.dist < 4200).slice(0, 3).reverse();
    upcoming.forEach((r, i) => {
      const s = ringScreen(r);
      if (s.ahead > -80) drawRing(ctx, s.x, s.y, s.r, i === upcoming.length - 1, t,
        i === upcoming.length - 1 ? `${Math.max(0, Math.round(s.ahead))}m` : '');
    });
    // guide arrow to the active ring
    const next = rings.find(r => !r.done);
    if (next && mode === 'fly') {
      const s = ringScreen(next);
      const ang = Math.atan2(s.y - H * 0.6, s.x - W / 2);
      ctx.save(); ctx.translate(W / 2, H * 0.6); ctx.rotate(ang);
      ctx.fillStyle = 'rgba(255,215,106,0.9)';
      ctx.beginPath(); ctx.moveTo(96, 0); ctx.lineTo(74, -11); ctx.lineTo(74, 11); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  const px = W / 2 + plane.x * 300, py = H * 0.63 - plane.y * 150;
  if (mode !== 'crash') drawAircraft(ctx, px, py, 1.12, plane.bank, plane.pitch, t, plane.throttle);
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.col;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  const m = MISSIONS[missionIdx];
  drawHud(ctx, W, H, plane, {
    title: m.title, objective: rings.every(r => r.done) ? 'Land on the lit strip!' : m.objective,
    ringsDone: rings.filter(r => r.done && !r.missed).length,
    ringsTotal: rings.length, score,
  });

  if (bannerT > 0 && banner) {
    ctx.font = '900 44px system-ui'; ctx.textAlign = 'center';
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(30,10,40,0.8)';
    ctx.strokeText(banner, W / 2, 176);
    ctx.fillStyle = '#ffd76a'; ctx.fillText(banner, W / 2, 176);
  }
  if (mode === 'title') drawTitle();
  if (mode === 'done') drawEnd(true);
  if (mode === 'crash') drawEnd(false);
}

function drawTitle() {
  ctx.fillStyle = 'rgba(16,8,30,0.42)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 92px system-ui';
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(40,12,50,0.9)';
  ctx.strokeText('DUSK CANYON RUN', W / 2, 210);
  const g = ctx.createLinearGradient(0, 130, 0, 215);
  g.addColorStop(0, '#ffe9b0'); g.addColorStop(1, '#ff8a5c');
  ctx.fillStyle = g; ctx.fillText('DUSK CANYON RUN', W / 2, 210);
  ctx.font = '600 25px system-ui'; ctx.fillStyle = '#eaf6ff';
  ctx.fillText('Thread the rings over the river. Mind fuel, hull and stall. Land before dark.', W / 2, 256);
  MISSIONS.forEach((m, i) => {
    const y = 318 + i * 74, sel = i === missionIdx;
    ctx.fillStyle = sel ? 'rgba(255,179,92,0.92)' : 'rgba(12,20,40,0.72)';
    ctx.beginPath(); ctx.roundRect(W / 2 - 330, y - 40, 660, 60, 14); ctx.fill();
    ctx.fillStyle = sel ? '#2b1408' : '#dff4ff';
    ctx.font = '800 24px system-ui';
    ctx.fillText(`${i + 1}  ${m.title.split('· ')[1]} — ${m.rings} rings`, W / 2, y);
  });
  ctx.font = '700 23px system-ui'; ctx.fillStyle = '#fff';
  ctx.fillText('ENTER / CLICK to fly · ←→ roll · ↑↓ pitch · SHIFT throttle · mouse steers', W / 2, 590);
}

function drawEnd(won) {
  ctx.fillStyle = 'rgba(14,8,28,0.55)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 78px system-ui';
  ctx.fillStyle = won ? '#8affb0' : '#ff7a6a';
  ctx.fillText(won ? 'LANDED AT DUSK ✈' : 'DOWN IN THE CANYON', W / 2, 300);
  ctx.font = '600 27px system-ui'; ctx.fillStyle = '#eaf6ff';
  ctx.fillText(won ? 'Wheels down, lights on, river below. Beautiful sortie.'
    : (plane.crashWhy || 'The canyon keeps another one.'), W / 2, 356);
  ctx.font = '800 34px system-ui'; ctx.fillStyle = '#ffd76a';
  ctx.fillText(`SCORE ${score}   ·   RINGS ${rings.filter(r => r.done && !r.missed).length}/${rings.length}`, W / 2, 428);
  ctx.font = '700 23px system-ui'; ctx.fillStyle = '#fff';
  ctx.fillText('ENTER for the hangar', W / 2, 492);
}

// deterministic poses for screenshots: real game state, frozen mid-sortie
function pose(name) {
  reset(0); score = 0;
  if (name === 'title') { mode = 'title'; plane.dist = 500; t = 4; }
  if (name === 'play') {
    mode = 'fly'; plane.dist = 1500; plane.bank = 0.34; plane.pitch = 0.18;
    plane.alt = 1680; plane.speed = 196; plane.heading = 58; plane.throttle = 0.78;
    rings[0].done = true; score = 640; t = 6;
  }
  if (name === 'ring') {
    mode = 'fly'; plane.dist = rings[2].at - 620; plane.x = rings[2].x * 0.8; plane.y = rings[2].y * 0.8;
    plane.bank = -0.22; plane.alt = 1320; plane.speed = 172; plane.heading = 37;
    rings[0].done = rings[1].done = true; score = 1480;
    say('RING CLEAN +720'); bannerT = 2; t = 9;
    burst(W / 2 + rings[2].x * 330, H * 0.44 - rings[2].y * 190, '#ffd76a', 30);
  }
  if (name === 'land') {
    mode = 'fly'; rings.forEach(r => { r.done = true; });
    plane.dist = rings[rings.length - 1].at + 2050; plane.toStrip = 550;
    plane.alt = 430; plane.speed = 128; plane.heading = 44; plane.throttle = 0.34;
    plane.fuel = 0.38; score = 3260; t = 12;
  }
}

reset(0);
if (shot) pose(shot);
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot) step(dt); else { t += dt * 0.15; }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
