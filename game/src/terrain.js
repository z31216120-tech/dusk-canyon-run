// Deterministic terrain: canyon walls, a river and a sunset skyline.
export function ridgeHeight(seed, x) {
  return Math.sin(x * 0.011 + seed) * 46 + Math.sin(x * 0.0047 + seed * 2.1) * 70
    + Math.sin(x * 0.031 + seed * 5.0) * 18;
}

export function drawSky(ctx, W, H, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.72);
  g.addColorStop(0, '#2b1b4d'); g.addColorStop(0.42, '#7a2e63');
  g.addColorStop(0.72, '#e2603f'); g.addColorStop(1, '#ffb35c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // sun with halo, low over the canyon mouth
  const sx = W * 0.68, sy = H * 0.46;
  const halo = ctx.createRadialGradient(sx, sy, 10, sx, sy, 260);
  halo.addColorStop(0, 'rgba(255,214,140,0.95)');
  halo.addColorStop(0.25, 'rgba(255,160,80,0.45)');
  halo.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = halo; ctx.fillRect(sx - 280, sy - 280, 560, 560);
  ctx.fillStyle = '#ffe3a3';
  ctx.beginPath(); ctx.arc(sx, sy, 54, 0, Math.PI * 2); ctx.fill();
  // drifting cloud bands
  ctx.fillStyle = 'rgba(255,180,150,0.35)';
  for (let i = 0; i < 7; i++) {
    const cy = 70 + i * 52, cx = ((i * 331 + t * (4 + i)) % (W + 420)) - 210;
    ctx.beginPath(); ctx.ellipse(cx, cy, 150 + i * 22, 13 + i * 2, 0, 0, Math.PI * 2); ctx.fill();
  }
  // early stars up top
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 60; i++) {
    const x = (i * 197) % W, y = (i * 89) % 190;
    ctx.fillRect(x, y, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
  }
}

export function drawMountains(ctx, W, H, camX, bank) {
  const layers = [
    { seed: 3.1, base: 0.58, amp: 1.15, col: '#5b2a52', par: 0.12 },
    { seed: 7.7, base: 0.66, amp: 1.0, col: '#47203f', par: 0.3 },
    { seed: 12.3, base: 0.76, amp: 0.85, col: '#2e1730', par: 0.62 },
  ];
  for (const L of layers) {
    ctx.fillStyle = L.col; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) {
      const y = H * L.base - Math.abs(ridgeHeight(L.seed, x + camX * L.par)) * L.amp
        + bank * (x - W / 2) * 0.06;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    // snow-kissed rim light on the nearest ridge
    if (L.par > 0.5) {
      ctx.strokeStyle = 'rgba(255,170,110,0.55)'; ctx.lineWidth = 2.4; ctx.beginPath();
      for (let x = 0; x <= W; x += 16) {
        const y = H * L.base - Math.abs(ridgeHeight(L.seed, x + camX * L.par)) * L.amp
          + bank * (x - W / 2) * 0.06;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
}

export function drawCanyonFloor(ctx, W, H, plane, t) {
  // perspective floor: river ribbon + scrub stripes rushing under the plane
  const horizon = H * 0.72, cx = W / 2 - plane.bank * 90;
  const g = ctx.createLinearGradient(0, horizon, 0, H);
  g.addColorStop(0, '#8a4a3a'); g.addColorStop(0.5, '#5e2f33'); g.addColorStop(1, '#331b26');
  ctx.fillStyle = g; ctx.fillRect(0, horizon, W, H - horizon);
  for (let i = 0; i < 26; i++) {
    const p = ((i / 26) + (plane.dist * 0.004 % (1 / 26))) % 1;
    const y = horizon + Math.pow(p, 2.1) * (H - horizon);
    const half = 30 + Math.pow(p, 1.6) * W * 0.62;
    const bend = Math.sin((plane.dist * 0.004 + i) * 0.9) * 120 * p;
    ctx.strokeStyle = `rgba(255,190,130,${0.05 + p * 0.16})`;
    ctx.lineWidth = 1 + p * 5;
    ctx.beginPath(); ctx.moveTo(cx - half + bend, y); ctx.lineTo(cx + half + bend, y); ctx.stroke();
  }
  // river: one smooth perspective ribbon under the flight path
  ctx.lineCap = 'round';
  for (let i = 0; i < 40; i++) {
    const p0 = i / 40, p1 = (i + 1) / 40;
    const y0 = horizon + Math.pow(p0, 2.1) * (H - horizon);
    const y1 = horizon + Math.pow(p1, 2.1) * (H - horizon);
    const off = (p) => Math.sin(plane.dist * 0.0016 + p * 2.4) * 130 * p;
    ctx.strokeStyle = `rgba(140,220,255,${0.18 + p0 * 0.5})`;
    ctx.lineWidth = 2 + p0 * 26;
    ctx.beginPath(); ctx.moveTo(cx + off(p0), y0); ctx.lineTo(cx + off(p1), y1 + 2); ctx.stroke();
  }
  // runway lights far ahead when the strip is near
  if (plane.toStrip < 900) drawRunway(ctx, W, H, plane, t);
}

export function drawRunway(ctx, W, H, plane, t) {
  const horizon = H * 0.72, cx = W / 2 - plane.bank * 90;
  const near = 1 - plane.toStrip / 900;
  const topY = horizon + 6, botY = horizon + 40 + near * (H - horizon - 60);
  const topHalf = 14 + near * 30, botHalf = 60 + near * W * 0.34;
  ctx.fillStyle = '#23202b';
  ctx.beginPath();
  ctx.moveTo(cx - topHalf, topY); ctx.lineTo(cx + topHalf, topY);
  ctx.lineTo(cx + botHalf, botY); ctx.lineTo(cx - botHalf, botY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  for (let i = 0; i < 8; i++) {
    const p = i / 8, y = topY + (botY - topY) * p;
    const half = topHalf + (botHalf - topHalf) * p;
    const blink = Math.sin(t * 6 - i) > 0 ? 1 : 0.35;
    ctx.globalAlpha = blink;
    ctx.beginPath(); ctx.arc(cx - half - 6, y, 3 + p * 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + half + 6, y, 3 + p * 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
