const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const h = (tag, props = {}, ...children) => {
  const el = document.createElement(tag);
  Object.entries(props).forEach(([k, v]) => {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else if (v != null) el.setAttribute(k, v);
  });
  el.append(...children.flat().filter((c) => c != null));
  return el;
};

const svgIcon = (d) => {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', d);
  svg.append(p);
  return svg;
};

const ICON_LINK = 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7';
const ICON_MINUS = 'M6 12h12';
const ICON_PLUS = 'M6 12h12M12 6v12';
const ICON_SOUND = 'M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11';
const ICON_MUTE = 'M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM16 9.5l5 5M21 9.5l-5 5';
const ICON_SOLO = 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H5.5A1.5 1.5 0 0 1 4 18.5zM20 14h-3v6h1.5a1.5 1.5 0 0 0 1.5-1.5z';
const ICON_PLAY = 'M8 5v14l11-7z';
const ICON_PAUSE = 'M8 5v14M16 5v14';
const ICON_FULL = 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5';
const ICON_SHRINK = 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5';
const ICON_GRIP = 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01';
const ICON_CAPTIONS = 'M4 5h16v14H4zM7 15h4M14 15h3M7 11h3M13 11h4';

const avatar = (icon) => (icon ? h('img', { class: 'av', src: icon, alt: '', draggable: 'false' }) : h('span', { class: 'av' }));

const send = (type, detail) => document.dispatchEvent(new CustomEvent(type, { detail }));

const makeHost = (id) => {
  const el = document.createElement('div');
  el.id = id;
  const shadow = el.attachShadow({ mode: 'closed' });
  const root = h('div', { class: 'root' });
  shadow.append(h('style', {}, SYNC_CSS), root);
  ['keydown', 'keyup', 'keypress'].forEach((t) => shadow.addEventListener(t, (e) => e.stopPropagation()));
  return { el, shadow, root };
};

// プレーヤーの上に置いた部品を押しても、動画の再生や全画面が切り替わらないようにする
const shield = (shadow) => {
  ['click', 'dblclick', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend'].forEach((t) => {
    shadow.addEventListener(t, (e) => e.stopPropagation());
  });
};
