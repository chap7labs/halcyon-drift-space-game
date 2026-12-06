// discoveryModal.js — Full-Bleed Wonder Hero Vista & Atmospheric Discovery Decision Overlay

import { getPendingDecisionPreview } from '../mechanics/relayOrHaul.js';
import { getDiscoveryArchetype, getWonderById } from '../discoveries/discoveryCatalog.js';
import { dot, elli, fitTxt, inBox, lin, poly, rad, ring, rr, seg, txt } from '../render/drawPrimitives.js';

export function renderDiscoveryModal(c, st, time = 0) {
  const site = (st.sites || []).find((s) => s.id === (st.pendingDecisionSiteId || st.lockedSiteId || st.selectedSiteId));
  if (!site) return;
  const L = computeDiscoveryModalLayout(1024, 640), arch = getDiscoveryArchetype(site.discoveryId);
  const wonder = getWonderById(site.wonderId), prev = getPendingDecisionPreview(st, site), stage = resolveStage(wonder, site, st);

  c.save(); c.textBaseline = 'middle';
  c.fillStyle = rad(c, 250, 260, 40, 512, 320, 780, [[0, '#102e2b'], [0.48, '#081b1a'], [1, '#040d0d']]); c.fillRect(0, 0, 1024, 640);
  for (let i = 0; i < 56; i += 1) { c.fillStyle = i % 6 ? 'rgba(226,232,240,0.42)' : 'rgba(253,230,138,0.65)'; c.fillRect((i * 181) % 1024, (i * 97) % 520, 1.6, 1.6); }
  drawHeroVista(c, time);

  const rx = 472;
  c.save(); c.shadowColor = 'rgba(4,12,12,0.92)'; c.shadowBlur = 8; txt(c, 'FOUND', rx, 66, '#5eead4', 44, 900); c.restore();
  for (const [s, y, col, sz] of [
    [wonder ? `WONDER STAGE ${stage} OF 3 · ${wonder.name.toUpperCase()}` : `DISCOVERY · ${arch.category.toUpperCase()}`, 108, '#fbbf24', 13],
    [arch.name, 146, '#fbf2dc', 28],
    [`+${prev?.haul?.scoreGain || 0} PTS · RING ${site.ring} · ×${(prev?.haul?.multiplier || 1).toFixed(1)} YIELD · ${site.name.toUpperCase()}`, 182, '#f4de9c', 13],
  ]) fitTxt(c, s, rx, y, col, sz, 900, 'left', 512);

  seg(c, rx, 212, 984, 212, 'rgba(216,177,104,0.45)', 1); seg(c, rx, 224, rx, 502, tl(0.75), 2.5);
  txt(c, 'INSTRUMENT READOUT', rx + 16, 236, '#5eead4', 12, 800);
  let y = 264; c.font = '600 13.5px sans-serif';
  for (const l of wrapLines(c, arch.note, 492)) { txt(c, l, rx + 16, y, '#e2e8f0', 13.5, 600); y += 20; }
  y += 10; txt(c, `NEXT MOVE DELTA: ${arch.nextMoveTag}`, rx + 16, y, '#fde68a', 14.5, 800); y += 28;
  if (wonder) {
    txt(c, `WONDER TIERS: RING ${wonder.ringTier} · BONUS +${wonder.bonusScore} PTS`, rx + 16, y, '#99f6e4', 12.5, 800); y += 22;
    c.font = '600 12.5px sans-serif';
    for (const l of wrapLines(c, wonder.lore, 492)) { if (y <= 498) txt(c, l, rx + 16, y, '#cbd5e1', 12.5, 600); y += 18; }
  }

  rr(c, L.closeBtn.x, L.closeBtn.y, L.closeBtn.w, L.closeBtn.h, 5, 'rgba(8,22,22,0.82)', 'rgba(216,177,104,0.65)', 1.2);
  txt(c, '[ESC] CLOSE', L.closeBtn.x + L.closeBtn.w * 0.5, L.closeBtn.y + 14.5, '#f4de9c', 11, 800, 'center');
  drawChoiceBar(c, L.relayCard, '[1] ANCHOR AS RELAY', prev.relay.effects, '#5eead4');
  drawChoiceBar(c, L.haulCard, '[2] HAUL INTACT', prev.haul.effects, '#fbbf24');
  c.restore();
}

export function hitTestDiscoveryModal(x, y, w = 1024, h = 640) {
  const L = computeDiscoveryModalLayout(w, h);
  return inBox(x, y, L.relayCard) ? 'relay' : inBox(x, y, L.haulCard) ? 'haul' : (inBox(x, y, L.closeBtn) || !inBox(x, y, L.modal)) ? 'close' : null;
}

export function computeDiscoveryModalLayout(w = 1024, h = 640) {
  return { modal: { x: 0, y: 0, w, h }, relayCard: { x: 40, y: h - 94, w: 460, h: 76 }, haulCard: { x: 524, y: h - 94, w: 460, h: 76 }, closeBtn: { x: w - 122, y: 20, w: 92, h: 28 } };
}

const tl = (a) => `rgba(94,234,212,${a})`;

function drawHeroVista(c, time) {
  const cx = 220, cy = 590, r = 390, sx = 245, sy = 270;
  c.save();
  dot(c, cx, cy, r * 1.15, rad(c, cx, cy, r * 0.88, cx, cy, r * 1.15, [[0, 'rgba(245,158,11,0.34)'], [1, 'rgba(4,13,13,0)']]));
  c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 6.28); c.clip();
  c.fillStyle = lin(c, cx - r, cy - r, cx + r * 0.7, cy + r * 0.4, [[0, '#f2b872'], [0.46, '#c96832'], [1, '#26120c']]); c.fillRect(cx - r, cy - r, r * 2, r * 2);
  for (let i = 0; i < 4; i += 1) { c.globalAlpha = 0.28; elli(c, cx - 20, cy - 230 + i * 74, r * 1.1, 44, -0.18, 0, 6.28, i % 2 ? '#8c3b1c' : '#f4e4c1', 1, true); }
  c.globalAlpha = 1; c.fillStyle = rad(c, cx - 140, cy - 190, 40, cx + 110, cy + 40, r * 1.12, [[0, 'rgba(255,240,205,0.12)'], [0.55, 'rgba(7,20,20,0.15)'], [1, 'rgba(4,12,12,0.94)']]); c.fillRect(cx - r, cy - r, r * 2, r * 2);
  c.restore(); ring(c, cx, cy, r, 'rgba(255,231,189,0.75)', 2.4, -2.9, -0.25);

  c.fillStyle = lin(c, sx, sy, sx + 220, sy - 160, [[0, tl(0.28)], [1, tl(0)]]);
  poly(c, [[sx, sy - 42], [sx + 250, sy - 180], [sx + 220, sy - 70]], true);
  poly(c, [[sx, sy - 42], [sx - 185, sy - 165], [sx - 110, sy - 205]], true);
  for (const [rx, ry, rot, spd, col] of [[104, 34, 0.25, 0.22, '#d8b168'], [78, 28, -0.35, -0.3, '#5eead4']]) {
    c.save(); c.translate(sx, sy - 38); c.rotate(rot + Math.sin(time * spd) * 0.14); elli(c, 0, 0, rx, ry, 0, 0, 6.28, col, 2.2); c.restore();
  }
  ring(c, sx, sy - 38, 118, 'rgba(216,177,104,0.6)', 1.8);
  for (const [sg, c0, c1] of [[-1, '#fffbeb', '#d97706'], [1, '#ecfeff', '#0f766e']]) {
    c.fillStyle = lin(c, sx + sg * 24, sy - 142, sx, sy + 56, [[0, c0], [1, c1]]);
    poly(c, [[sx, sy - 146], [sx + sg * 28, sy - 38], [sx + sg * 18, sy + 44], [sx, sy + 64]], true);
  }
  seg(c, sx, sy - 146, sx, sy + 64, '#fffef5', 1.6);
  dot(c, sx, sy - 38, 26, rad(c, sx, sy - 38, 2, sx, sy - 38, 26, [[0, '#fff'], [0.45, tl(0.8)], [1, tl(0)]]));
  c.restore();
}

function drawChoiceBar(ctx, b, title, lines, acc) {
  rr(ctx, b.x, b.y, b.w, b.h, 6, 'rgba(8,22,22,0.88)', acc, 1.4);
  ctx.fillStyle = acc; ctx.fillRect(b.x, b.y, 4, b.h); txt(ctx, title, b.x + 18, b.y + 24, acc, 15, 900);
  fitTxt(ctx, lines.slice(0, 3).join('  ·  '), b.x + 18, b.y + 52, '#f4e4c1', 11.5, 700, 'left', b.w - 30);
}

function resolveStage(w, site, st) {
  if (!w) return 1;
  const idx = String(w.ringTier || '1-4-7').split('-').map(Number).indexOf(Number(site.ring));
  return idx >= 0 ? idx + 1 : Math.min(3, (st?.wonderStages?.[String(w.id)]?.length || 0) + 1);
}

function wrapLines(ctx, text, maxW) {
  const lines = []; let cur = '';
  for (const w of String(text || '').trim().split(/\s+/)) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width <= maxW) cur = next; else { if (cur) lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
