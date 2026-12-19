// The aircraft: a little twin-tail canyon runner drawn in chase view.
export function drawAircraft(ctx, x, y, scale, bank, pitch, t, throttle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(bank * 0.55);
  ctx.scale(scale, scale * (1 - Math.abs(pitch) * 0.12));
  // engine glow + contrail wisps
  const glow = ctx.createRadialGradient(0, 26, 2, 0, 26, 60);
  glow.addColorStop(0, `rgba(255,190,90,${0.35 + throttle * 0.5})`);
  glow.addColorStop(1, 'rgba(255,140,50,0)');
  ctx.fillStyle = glow; ctx.fillRect(-70, -20, 140, 110);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 3;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 118, 16);
    ctx.quadraticCurveTo(s * 130, 60 + Math.sin(t * 9 + s) * 6, s * 108, 118);
    ctx.stroke();
  }
  // main wing with sunset-lit leading edge
  const wing = ctx.createLinearGradient(-150, 0, 150, 0);
  wing.addColorStop(0, '#31456e'); wing.addColorStop(0.5, '#7d9cc4'); wing.addColorStop(1, '#31456e');
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-152, 22); ctx.lineTo(-44, -8); ctx.lineTo(44, -8); ctx.lineTo(152, 22);
  ctx.lineTo(140, 36); ctx.lineTo(40, 16); ctx.lineTo(-40, 16); ctx.lineTo(-140, 36);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffb35c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-152, 22); ctx.lineTo(-44, -8); ctx.lineTo(44, -8); ctx.lineTo(152, 22); ctx.stroke();
  // wing stripes + nav lights
  ctx.fillStyle = '#e2603f';
  ctx.fillRect(-132, 20, 34, 7); ctx.fillRect(98, 20, 34, 7);
  ctx.fillStyle = '#ff4d4d'; ctx.beginPath(); ctx.arc(-150, 26, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#51ff8a'; ctx.beginPath(); ctx.arc(150, 26, 5, 0, Math.PI * 2); ctx.fill();
  // twin tails
  ctx.fillStyle = '#3c5a8a';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 34, 30); ctx.lineTo(s * 58, -34); ctx.lineTo(s * 74, -30); ctx.lineTo(s * 58, 34);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb35c'; ctx.fillRect(s > 0 ? 56 : -72, -34, 16, 7);
    ctx.fillStyle = '#3c5a8a';
  }
  // fuselage
  const body = ctx.createLinearGradient(-30, 0, 30, 0);
  body.addColorStop(0, '#5d7fa8'); body.addColorStop(0.5, '#cfe0f2'); body.addColorStop(1, '#5d7fa8');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -64);
  ctx.quadraticCurveTo(27, -30, 25, 18);
  ctx.quadraticCurveTo(23, 44, 0, 50);
  ctx.quadraticCurveTo(-23, 44, -25, 18);
  ctx.quadraticCurveTo(-27, -30, 0, -64);
  ctx.fill();
  // canopy with pilot silhouette and glass shine
  const glass = ctx.createLinearGradient(0, -58, 0, 6);
  glass.addColorStop(0, '#bfe9ff'); glass.addColorStop(0.6, '#3f7fb8'); glass.addColorStop(1, '#1d3f63');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -56);
  ctx.quadraticCurveTo(17, -34, 15, -4);
  ctx.quadraticCurveTo(13, 12, 0, 14);
  ctx.quadraticCurveTo(-13, 12, -15, -4);
  ctx.quadraticCurveTo(-17, -34, 0, -56);
  ctx.fill();
  ctx.fillStyle = 'rgba(20,26,44,0.85)';
  ctx.beginPath(); ctx.arc(0, -16, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-8, -10, 16, 16);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-9, -44); ctx.quadraticCurveTo(-13, -24, -10, -8); ctx.stroke();
  // exhaust flame flicker
  const fl = 16 + throttle * 34 + Math.sin(t * 40) * 5;
  const fg = ctx.createLinearGradient(0, 46, 0, 46 + fl);
  fg.addColorStop(0, 'rgba(255,230,160,0.95)'); fg.addColorStop(1, 'rgba(255,110,40,0)');
  ctx.fillStyle = fg;
  ctx.beginPath(); ctx.moveTo(-9, 46); ctx.lineTo(0, 46 + fl); ctx.lineTo(9, 46); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawRing(ctx, x, y, r, active, t, label) {
  ctx.save();
  ctx.translate(x, y);
  const pulse = active ? 1 + Math.sin(t * 5) * 0.03 : 1;
  ctx.scale(pulse, pulse);
  ctx.lineWidth = Math.max(4, r * 0.09);
  ctx.strokeStyle = active ? '#ffd76a' : 'rgba(160,200,255,0.55)';
  ctx.shadowColor = active ? '#ffb35c' : 'transparent';
  ctx.shadowBlur = active ? 26 : 0;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.lineWidth = Math.max(2, r * 0.035);
  ctx.strokeStyle = active ? 'rgba(255,255,255,0.9)' : 'rgba(200,225,255,0.4)';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2); ctx.stroke();
  // beacon ticks
  ctx.fillStyle = active ? '#fff3c4' : 'rgba(190,220,255,0.6)';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * (active ? 0.7 : 0.15);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, Math.max(2.4, r * 0.045), 0, Math.PI * 2);
    ctx.fill();
  }
  if (label) {
    ctx.font = `700 ${Math.max(13, r * 0.24)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    ctx.fillText(label, 0, -r - 12);
  }
  ctx.restore();
}
