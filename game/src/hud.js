// Cockpit-style HUD: altitude, speed, heading tapes plus gauges.
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,16,32,0.58)';
  ctx.strokeStyle = 'rgba(140,220,255,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
}

function tape(ctx, x, y, w, value, step, fmt, label, unit) {
  panel(ctx, x, y, w, 118);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 4, y + 26, w - 8, 62, 8); ctx.clip();
  ctx.fillStyle = '#dff4ff'; ctx.textAlign = 'center';
  const base = Math.round(value / step) * step;
  for (let i = -3; i <= 3; i++) {
    const v = base + i * step;
    const yy = y + 57 - (v - value) / step * 21;
    ctx.font = i === 0 ? '800 21px system-ui' : '600 15px system-ui';
    ctx.globalAlpha = i === 0 ? 1 : 0.55;
    ctx.fillText(fmt(v), x + w / 2, yy + 6);
    ctx.fillRect(x + 10, yy, 12, 2); ctx.fillRect(x + w - 22, yy, 12, 2);
  }
  ctx.restore(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffd76a'; ctx.beginPath();
  ctx.moveTo(x + w / 2 - 8, y + 88); ctx.lineTo(x + w / 2 + 8, y + 88); ctx.lineTo(x + w / 2, y + 78);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9fd8ff'; ctx.font = '700 13px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(`${label} ${unit}`, x + w / 2, y + 19);
}

export function drawHud(ctx, W, H, p, mission) {
  // heading strip across the top
  panel(ctx, W / 2 - 230, 16, 460, 54);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(W / 2 - 224, 20, 448, 46, 8); ctx.clip();
  ctx.textAlign = 'center';
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = -60; d <= 60; d += 15) {
    const hdg = ((Math.round(p.heading / 15) * 15 + d) % 360 + 360) % 360;
    const x = W / 2 + (d - (p.heading % 15)) * 3.4;
    ctx.fillStyle = names[hdg] ? '#ffd76a' : '#cfeaff';
    ctx.font = names[hdg] ? '800 19px system-ui' : '600 14px system-ui';
    ctx.fillText(names[hdg] || String(hdg).padStart(3, '0'), x, 50);
    ctx.fillRect(x - 1, 54, 2, 8);
  }
  ctx.restore();
  ctx.fillStyle = '#ff8a5c'; ctx.beginPath();
  ctx.moveTo(W / 2 - 9, 16); ctx.lineTo(W / 2 + 9, 16); ctx.lineTo(W / 2, 28); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '800 15px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(`HDG ${String(Math.round(p.heading)).padStart(3, '0')}°`, W / 2, 86);

  tape(ctx, 22, H / 2 - 70, 108, p.speed, 20, v => String(Math.max(0, Math.round(v))), 'SPEED', 'kt');
  tape(ctx, W - 130, H / 2 - 70, 108, p.alt, 100, v => String(Math.max(0, Math.round(v))), 'ALT', 'ft');

  // artificial horizon ball, bottom centre-left
  const hx = 96, hy = H - 96;
  panel(ctx, hx - 62, hy - 62, 124, 124);
  ctx.save();
  ctx.beginPath(); ctx.arc(hx, hy, 48, 0, Math.PI * 2); ctx.clip();
  ctx.translate(hx, hy); ctx.rotate(-p.bank * 0.7);
  ctx.fillStyle = '#3f7fb8'; ctx.fillRect(-70, -70 + p.pitch * 60, 140, 70);
  ctx.fillStyle = '#8a5a3a'; ctx.fillRect(-70, p.pitch * 60, 140, 70);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-70, p.pitch * 60); ctx.lineTo(70, p.pitch * 60); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(hx - 34, hy); ctx.lineTo(hx - 10, hy); ctx.lineTo(hx, hy + 8); ctx.lineTo(hx + 10, hy); ctx.lineTo(hx + 34, hy);
  ctx.stroke();
  ctx.fillStyle = '#9fd8ff'; ctx.font = '700 12px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('ATTITUDE', hx, hy + 58);

  // throttle + fuel + hull bars, bottom right
  const bx = W - 252, by = H - 148;
  panel(ctx, bx - 14, by - 16, 240, 132);
  const bars = [
    ['THROTTLE', p.throttle, '#ffb35c'],
    ['FUEL', p.fuel, '#51c8ff'],
    ['HULL', p.hull, p.hull > 0.35 ? '#51ff8a' : '#ff5c5c'],
  ];
  bars.forEach(([name, v, col], i) => {
    const yy = by + i * 40;
    ctx.fillStyle = '#cfeaff'; ctx.font = '700 13px system-ui'; ctx.textAlign = 'left';
    ctx.fillText(name, bx, yy + 4);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.roundRect(bx, yy + 10, 212, 13, 6); ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.roundRect(bx, yy + 10, 212 * Math.max(0, Math.min(1, v)), 13, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(v * 100)}%`, bx + 212, yy + 4);
  });

  // mission card, top left
  panel(ctx, 22, 16, 300, 92);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd76a';
  ctx.font = '800 17px system-ui';
  ctx.fillText(mission.title, 40, 44);
  ctx.fillStyle = '#eaf6ff'; ctx.font = '600 15px system-ui';
  ctx.fillText(mission.objective, 40, 68);
  ctx.fillText(`Rings ${mission.ringsDone}/${mission.ringsTotal}   Score ${mission.score}`, 40, 92);

  // stall / warning lamp
  if (p.stall) {
    ctx.fillStyle = Math.sin(performance.now() / 140) > 0 ? '#ff4040' : '#7a1414';
    ctx.beginPath(); ctx.roundRect(W / 2 - 74, 104, 148, 36, 9); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 20px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('⚠ STALL', W / 2, 129);
  }
}
