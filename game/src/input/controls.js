/**
 * controls.js — Keyboard & Scaled 1024x640 Canvas Pointer Input Dispatcher
 * Primary domain exports sit at the top; coordinate & key normalization helpers sit below.
 */

export function bindGameControls(canvas, state, cb = {}) {
  const input = ensureInput(state);
  const keyMap = {
    '1': 'onRelayChoice', '2': 'onHaulChoice', l: 'onLandRover', f: 'onFireScan',
    g: 'onToggleRouteKind', b: 'onReturnBeacon', r: 'onRestart', m: 'onToggleMute',
  };

  const onKeyDown = (e) => {
    const code = e.code || '';
    const key = String(e.key || '').toLowerCase();
    if (isGameKey(code, key)) e.preventDefault();
    setMove(input, code, key, true);
    if (e.repeat) return;
    if (keyMap[key] && cb[keyMap[key]]) cb[keyMap[key]]();
    else if (code === 'Tab' && cb.onToggleCodex) cb.onToggleCodex();
    else if (code === 'Escape' && cb.onEscape) cb.onEscape();
    else if (code === 'Space' && cb.onSpacePress) cb.onSpacePress();
  };

  const onKeyUp = (e) => setMove(input, e.code || '', String(e.key || '').toLowerCase(), false);
  const onMove = (e) => {
    const p = mapPt(canvas, e);
    input.mouseX = p.x; input.mouseY = p.y;
    if (cb.onHover) cb.onHover(p.x, p.y);
  };
  const onDown = (e) => {
    const p = mapPt(canvas, e);
    input.mouseX = p.x; input.mouseY = p.y; input.mouseDown = true;
    if (e.button === 2) input.rightClick = true;
    if (cb.onClick) cb.onClick(p.x, p.y, e.button);
  };
  const onUp = (e) => { input.mouseDown = false; if (e.button === 2) input.rightClick = false; };
  const onLeave = () => { if (cb.onHover) cb.onHover(-1, -1); };
  const onCtx = (e) => e.preventDefault();

  const win = typeof globalThis.window !== 'undefined' ? globalThis.window : null;
  if (win) { win.addEventListener('keydown', onKeyDown); win.addEventListener('keyup', onKeyUp); }
  if (canvas?.addEventListener) {
    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('mousedown', onDown);
    canvas.addEventListener('mouseup', onUp);
    canvas.addEventListener('mouseleave', onLeave);
    canvas.addEventListener('contextmenu', onCtx);
  }

  return {
    input,
    destroy() {
      if (win) { win.removeEventListener('keydown', onKeyDown); win.removeEventListener('keyup', onKeyUp); }
      if (canvas?.removeEventListener) {
        canvas.removeEventListener('mousemove', onMove);
        canvas.removeEventListener('mousedown', onDown);
        canvas.removeEventListener('mouseup', onUp);
        canvas.removeEventListener('mouseleave', onLeave);
        canvas.removeEventListener('contextmenu', onCtx);
      }
    },
  };
}

function ensureInput(state) {
  if (!state.input) {
    state.input = { up: false, down: false, left: false, right: false, space: false, drill: false, rightClick: false, mouseDown: false, mouseX: 512, mouseY: 320 };
  }
  return state.input;
}

function setMove(input, code, key, active) {
  if (key === 'w' || code === 'ArrowUp') input.up = active;
  if (key === 's' || code === 'ArrowDown') input.down = active;
  if (key === 'a' || code === 'ArrowLeft') input.left = active;
  if (key === 'd' || code === 'ArrowRight') input.right = active;
  if (code === 'Space') { input.space = active; input.drill = active; }
}

function isGameKey(code, key) {
  return code === 'Space' || code === 'Tab' || code.startsWith('Arrow') || key === 'w' || key === 'a' || key === 's' || key === 'd';
}

function mapPt(canvas, e) {
  if (!canvas?.getBoundingClientRect) return { x: e.clientX || 0, y: e.clientY || 0 };
  const r = canvas.getBoundingClientRect();
  return {
    x: Math.round((e.clientX - r.left) * (r.width > 0 ? 1024 / r.width : 1) * 10) / 10,
    y: Math.round((e.clientY - r.top) * (r.height > 0 ? 640 / r.height : 1) * 10) / 10,
  };
}
