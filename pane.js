const PANE_CSS = `
html, body { overflow: hidden !important; background: #000 !important; }
[data-arcsync-hidden] { display: none !important; }
#movie_player { position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important; z-index: 2020 !important; border-radius: 0 !important; background: #000 !important; }
#movie_player .html5-video-container { width: 100% !important; height: 100% !important; }
#movie_player video { left: 0 !important; top: 0 !important; width: 100vw !important; height: 100vh !important; object-fit: contain !important; }
.ytp-size-button, .ytp-miniplayer-button, .ytp-next-button, .ytp-prev-button, .ytp-autonav-toggle, .ytp-cards-button, .ytp-cards-teaser, .ytp-ce-element, .ytp-endscreen-content, .ytp-suggested-action { display: none !important; }`;

const paneStyle = h('style', { id: 'arcsync-pane-style' }, PANE_CSS);
const PANE_WAIT_MS = 60000;
const pane = { ready: false, near: 0, opened: Date.now() };

// ミニプレーヤーや検索など、押すと枠の中の動画が消えるYouTubeのキー
const PANE_KEYS = ['i', 't', '/'];

const KEEP = 'script, style, link, template, ytd-popup-container';

const hideAround = () => {
  const player = document.querySelector('#movie_player');
  if (!player) return;
  document.querySelectorAll('[data-arcsync-hidden]').forEach((el) => { if (el.contains(player)) el.removeAttribute('data-arcsync-hidden'); });
  for (let el = player; el !== document.body && el.parentElement; el = el.parentElement) {
    [...el.parentElement.children].forEach((x) => { if (x !== el && !x.matches(KEEP)) x.setAttribute('data-arcsync-hidden', ''); });
  }
};

const tellStage = (type, detail) => window.parent.document.dispatchEvent(new CustomEvent(type, { detail }));

const enterPane = () => {
  const { plan } = PLACE;
  pane.ready = true;
  control('mute', plan.muted ? 1 : 0);
  if (plan.vol !== 1 || plan.pan) setSound({ vol: plan.vol, pan: plan.pan });
};

const startPane = (b) => {
  const { plan } = PLACE;
  const v = video();
  if (!paneStyle.isConnected) {
    document.documentElement.append(paneStyle);
    window.dispatchEvent(new Event('resize'));
  }
  hideAround();
  // マスターが決まるまでは、先に読み込めた動画が勝手に進まないように止めておく
  if (!pane.ready && v && !v.paused && Date.now() - pane.opened < PANE_WAIT_MS) run(true);
  if (pane.ready || !b || b.id !== plan.id || !v || v.readyState < 1) return;
  if (plan.master && !sync.master) {
    enterPane();
    becomeMaster();
    control('seek', Math.max(0, (plan.time - b.start) / 1000));
    control('rate', plan.rate);
    run(!plan.playing);
  } else if (sync.master && !sync.master.waiting) {
    enterPane();
    joinMaster(plan.offset);
  }
};

const startPaneEvents = () => {
  document.addEventListener('pointermove', () => {
    if (Date.now() - pane.near < 100) return;
    pane.near = Date.now();
    tellStage('arcsync-near', PLACE.plan.slot);
  }, { capture: true, passive: true });
  document.addEventListener('dblclick', (e) => {
    if (!e.target.closest?.('#movie_player') || e.target.closest('.ytp-chrome-bottom, button')) return;
    e.stopImmediatePropagation();
    tellStage('arcsync-full');
  }, true);
  // 枠の中では全画面にできないので、並べて見る画面のほうを全画面にする
  window.addEventListener('click', (e) => {
    if (!e.target.closest?.('.ytp-fullscreen-button')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    tellStage('arcsync-full');
  }, true);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') tellStage('arcsync-escape');
    const key = e.key.toLowerCase();
    const moves = PANE_KEYS.includes(key) || (e.shiftKey && (key === 'n' || key === 'p'));
    if ((key !== 'f' && !moves) || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.composedPath()[0].closest?.('input, textarea, [contenteditable]:not([contenteditable="false"])')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (key === 'f' && !e.repeat) tellStage('arcsync-full');
  }, true);
  window.addEventListener('ended', (e) => {
    if (e.target === media()) e.stopImmediatePropagation();
  }, true);
  sync.onMessage = (text) => post('note', { text });
  sync.onChange = () => {};
};
