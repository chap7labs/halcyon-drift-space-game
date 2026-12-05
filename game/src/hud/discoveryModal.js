// discoveryModal.js — High-Impact FOUND Discovery & Wonder Inspection Overlay

import { drawWonderPhenomenon } from '../render/planetPainter.js';
import { getPendingDecisionPreview } from '../mechanics/relayOrHaul.js';
import { getDiscoveryArchetype, getWonderById } from '../discoveries/discoveryCatalog.js';
import { inBox, rr, txt } from '../render/drawPrimitives.js';

export function renderDiscoveryModal(ctx, state, time = 0) {
  const id = state.pendingDecisionSiteId || state.lockedSiteId || state.selectedSiteId;
  const site = (state.sites || []).find((s) => s.id === id);
  if (!site) return;

  const L = computeDiscoveryModalLayout(1024, 640);
  const arch = getDiscoveryArchetype(site.discoveryId);
  const wonder = getWonderById(site.wonderId);
  const prev = getPendingDecisionPreview(state, site);
  const stage = resolveWonderStage(wonder, site, state);

  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(4,12,12,0.8)';
  ctx.fillRect(0, 0, 1024, 640);
  box(ctx, L.modal, '#091b1a', '#d8b168', 2, 12);
  const hdr = wonder ? `FOUND · WONDER STAGE ${stage} OF 3 · ${wonder.name.toUpperCase()}` : `FOUND · ${arch.category.toUpperCase()}`;
  txt(ctx, hdr, L.modal.x + 28, L.modal.y + 30, '#5eead4', 12);
  txt(ctx, arch.name, L.modal.x + 28, L.modal.y + 62, '#f4e4c1', 22);
  txt(ctx, `${site.name.toUpperCase()} · RING ${site.ring} · ×${(prev?.haul?.multiplier || 1).toFixed(1)} YIELD`, L.modal.x + 28, L.modal.y + 88, '#fbbf24', 12);

  box(ctx, L.closeBtn, 'rgba(12,31,30,0.95)', 'rgba(216,177,104,0.6)', 1.2, 6);
  txt(ctx, '[ESC] CLOSE', L.closeBtn.x + L.closeBtn.w * 0.5, L.closeBtn.y + 14.5, '#f4de9c', 11, 800, 'center');
  drawWonderPhenomenon(ctx, wonder, L.modal.x + 144, L.modal.y + 236, 118, time);

  box(ctx, L.readout, 'rgba(12,31,30,0.88)', 'rgba(94,234,212,0.38)', 1.2, 8);
  txt(ctx, 'INSTRUMENT READOUT', L.readout.x + 18, L.readout.y + 22, '#5eead4', 12);
  let y = L.readout.y + 46;
  ctx.font = '600 13px sans-serif';
  for (const line of wrapLines(ctx, arch.note, L.readout.w - 36)) { txt(ctx, line, L.readout.x + 18, y, '#e2e8f0', 13, 600); y += 18; }
  y += 6;
  txt(ctx, `NEXT MOVE DELTA: ${arch.nextMoveTag}`, L.readout.x + 18, y, '#fde68a', 14);
  y += 24;
  if (wonder) {
    txt(ctx, `WONDER TIERS: RING ${wonder.ringTier} · BONUS +${wonder.bonusScore} PTS`, L.readout.x + 18, y, '#99f6e4', 12, 700);
    y += 20;
    ctx.font = '600 12px sans-serif';
    for (const line of wrapLines(ctx, wonder.lore, L.readout.w - 36)) {
      if (y <= L.readout.y + L.readout.h - 14) txt(ctx, line, L.readout.x + 18, y, '#cbd5e1', 12, 600);
      y += 17;
    }
  }

  drawChoiceCard(ctx, L.relayCard, '[1] ANCHOR AS RELAY', prev.relay.effects, '#5eead4');
  drawChoiceCard(ctx, L.haulCard, '[2] HAUL INTACT', prev.haul.effects, '#fbbf24');
  ctx.restore();
}

export function hitTestDiscoveryModal(x, y, w = 1024, h = 640) {
  const L = computeDiscoveryModalLayout(w, h);
  if (inBox(x, y, L.relayCard)) return 'relay';
  if (inBox(x, y, L.haulCard)) return 'haul';
  if (inBox(x, y, L.closeBtn) || !inBox(x, y, L.modal)) return 'close';
  return null;
}

export function computeDiscoveryModalLayout(w = 1024, h = 640) {
  const mx = Math.round((w - 700) * 0.5), my = Math.round((h - 468) * 0.5);
  return {
    modal: { x: mx, y: my, w: 700, h: 468 }, readout: { x: mx + 278, y: my + 114, w: 394, h: 198 },
    relayCard: { x: mx + 30, y: my + 328, w: 306, h: 98 }, haulCard: { x: mx + 364, y: my + 328, w: 306, h: 98 },
    closeBtn: { x: mx + 602, y: my + 18, w: 80, h: 28 },
  };
}

function resolveWonderStage(wonder, site, state) {
  if (!wonder) return 1;
  const idx = String(wonder.ringTier || '1-4-7').split('-').map(Number).indexOf(Number(site.ring));
  return idx >= 0 ? idx + 1 : Math.min(3, (state?.wonderStages?.[String(wonder.id)]?.length || 0) + 1);
}

function drawChoiceCard(ctx, b, title, lines, acc) {
  box(ctx, b, 'rgba(12,34,33,0.96)', acc, 2, 8);
  txt(ctx, title, b.x + 16, b.y + 22, acc, 15, 900);
  lines.slice(0, 3).forEach((l, i) => txt(ctx, `• ${l}`, b.x + 16, b.y + 47 + i * 18, '#f4e4c1', 11.5, 700));
}

function wrapLines(ctx, text, maxW) {
  const lines = [];
  let cur = '';
  for (const w of String(text || '').trim().split(/\s+/)) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width <= maxW) cur = next; else { if (cur) lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

function box(ctx, b, fill, stroke, lw, r) { rr(ctx, b.x, b.y, b.w, b.h, r, fill, stroke, lw); }
