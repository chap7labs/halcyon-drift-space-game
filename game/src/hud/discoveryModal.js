/**
 * discoveryModal.js — High-Impact FOUND Discovery & Wonder Inspection Overlay
 * Primary exports at top; word-wrap & button layout helpers sit below.
 */

import { drawWonderPhenomenon } from '../render/planetPainter.js';
import { getPendingDecisionPreview } from '../mechanics/relayOrHaul.js';
import { getDiscoveryArchetype, getWonderById } from '../discoveries/discoveryCatalog.js';

const MODAL = { x: 162, y: 84, w: 700, h: 468 };
const RELAY_CARD = { x: 192, y: 412, w: 306, h: 96 };
const HAUL_CARD = { x: 526, y: 412, w: 306, h: 96 };
const CLOSE_BTN = { x: 774, y: 102, w: 70, h: 28 };

export function renderDiscoveryModal(ctx, state, time = 0) {
  const id = state.pendingDecisionSiteId || state.lockedSiteId || state.selectedSiteId;
  const site = (state.sites || []).find((s) => s.id === id);
  if (!site) return;

  const arch = getDiscoveryArchetype(site.discoveryId);
  const wonder = getWonderById(site.wonderId);
  const prev = getPendingDecisionPreview(state, site);

  ctx.save(); ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(4,12,12,0.78)'; ctx.fillRect(0, 0, 1024, 640);

  rect(ctx, MODAL, '#091b1a', '#d8b168', 2, 12);
  txt(ctx, wonder ? `FOUND · WONDER · ${wonder.name.toUpperCase()}` : `FOUND · ${arch.category.toUpperCase()}`, MODAL.x + 28, MODAL.y + 30, '#5eead4', 12);
  txt(ctx, arch.name, MODAL.x + 28, MODAL.y + 62, '#f4e4c1', 22);
  txt(ctx, `${site.name.toUpperCase()} · RING ${site.ring} · ×${(prev?.haul?.multiplier || 1).toFixed(1)} YIELD`, MODAL.x + 28, MODAL.y + 88, '#fbbf24', 12);

  rect(ctx, CLOSE_BTN, 'rgba(12,31,30,0.95)', 'rgba(216,177,104,0.6)', 1.2, 6);
  txt(ctx, '[ESC] CLOSE', CLOSE_BTN.x + 35, CLOSE_BTN.y + 14.5, '#f4de9c', 11, 800, 'center');

  drawWonderPhenomenon(ctx, wonder, MODAL.x + 146, MODAL.y + 236, 110, time);

  rect(ctx, { x: MODAL.x + 278, y: MODAL.y + 114, w: 392, h: 196 }, 'rgba(12,31,30,0.88)', 'rgba(94,234,212,0.38)', 1.2, 8);
  txt(ctx, 'INSTRUMENT READOUT', MODAL.x + 296, MODAL.y + 136, '#5eead4', 12);
  let y = MODAL.y + 162;
  ctx.font = '600 13px "Segoe UI",system-ui,sans-serif';
  for (const line of wrapLines(ctx, arch.note, 356)) { txt(ctx, line, MODAL.x + 296, y, '#e2e8f0', 13, 600); y += 18; }
  y += 6;
  txt(ctx, `NEXT MOVE DELTA: ${arch.nextMoveTag}`, MODAL.x + 296, y, '#fde68a', 14);
  y += 26;
  if (wonder) {
    txt(ctx, `WONDER TIERS: RING ${wonder.ringTier} · BONUS +${wonder.bonusScore} PTS`, MODAL.x + 296, y, '#99f6e4', 12, 700);
    y += 22;
    ctx.font = '600 12px "Segoe UI",system-ui,sans-serif';
    for (const line of wrapLines(ctx, wonder.lore, 356)) { txt(ctx, line, MODAL.x + 296, y, '#cbd5e1', 12, 600); y += 17; }
  }

  drawChoiceCard(ctx, RELAY_CARD, '[1] ANCHOR AS RELAY', prev ? prev.relay.effects : ['-24% HOME CORRIDOR COST', 'REVEALS OUTER SITES', 'NO CARGO PENALTY'], '#5eead4');
  drawChoiceCard(ctx, HAUL_CARD, '[2] HAUL INTACT', prev ? prev.haul.effects : [`+${arch.baseScore} CR`, '+1t CARGO MASS', arch.nextMoveTag], '#fbbf24');
  ctx.restore();
}

export function hitTestDiscoveryModal(x, y) {
  if (inBox(x, y, RELAY_CARD)) return 'relay';
  if (inBox(x, y, HAUL_CARD)) return 'haul';
  if (inBox(x, y, CLOSE_BTN) || !inBox(x, y, MODAL)) return 'close';
  return null;
}

function drawChoiceCard(ctx, b, title, lines, acc) {
  rect(ctx, b, 'rgba(12,34,33,0.96)', acc, 1.8, 8);
  txt(ctx, title, b.x + 16, b.y + 22, acc, 14.5, 900);
  lines.slice(0, 3).forEach((l, i) => txt(ctx, `• ${l}`, b.x + 16, b.y + 46 + i * 18, '#f4e4c1', 11, 700));
}

function wrapLines(ctx, text, maxW) {
  const lines = []; let cur = '';
  for (const w of String(text || '').trim().split(/\s+/)) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width <= maxW) cur = next;
    else { if (cur) lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

function rect(ctx, b, fill, stroke, lw, r) {
  ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, r); ctx.fill(); ctx.stroke();
}

function txt(ctx, str, x, y, col, sz, w = 800, align = 'left') {
  ctx.font = `${w} ${sz}px "Segoe UI",system-ui,sans-serif`; ctx.fillStyle = col; ctx.textAlign = align; ctx.fillText(str, x, y);
}

function inBox(x, y, b) { return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }
