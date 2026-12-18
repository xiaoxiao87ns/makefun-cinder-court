// Pointer and keyboard input. Coordinates are mapped from the displayed
// canvas back into the 1280x800 logical court; renderers register the
// clickable regions each frame and input resolves hits against them.
// Classic script (not a module) so the game also runs from file://;
// shared names live on the CC namespace, loaded in order by index.html.
globalThis.CC = globalThis.CC || {};
(() => {
  'use strict';
  const { VIEW_W, VIEW_H } = globalThis.CC;
function toLogical(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW_W / rect.width),
    y: (event.clientY - rect.top) * (VIEW_H / rect.height),
  };
}

function regionAt(G, point) {
  // Later regions draw on top, so search back to front.
  for (let i = G.regions.length - 1; i >= 0; i--) {
    const r = G.regions[i];
    if (point.x >= r.x && point.x <= r.x + r.w && point.y >= r.y && point.y <= r.y + r.h) return r;
  }
  return null;
}

function attachInput(canvas, getG, handlers) {
  const G = () => getG();
  canvas.addEventListener('mousemove', (event) => {
    G().mouse = toLogical(canvas, event);
  });
  canvas.addEventListener('click', (event) => {
    const point = toLogical(canvas, event);
    G.mouse = point;
    const region = regionAt(G(), point);
    if (region) handlers.onAction(region.action, region.data, point);
  });
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    const point = toLogical(canvas, event);
    const region = regionAt(G(), point);
    if (region && region.action === 'handCard') handlers.onBurnCard(region.data, point);
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    handlers.onKey(event.key.toLowerCase());
  });
}
  Object.assign(globalThis.CC, { toLogical, regionAt, attachInput });
})();
