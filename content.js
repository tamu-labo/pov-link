const CUT_MS = 90000;

const pageStyle = h('style', { id: 'arcsync-page-style' }, `
#arcsync-clock { display: inline; }
#arcsync-wait { position: absolute; inset: 0; z-index: 50; }`);

let broadcast = null;
let timer = null;

const parseBroadcast = (json) => {
  let b = null;
  try { b = JSON.parse(json); } catch {}
  if (!b || !isVideoId(b.id) || !(b.start > 0)) return null;
  return {
    id: b.id, name: String(b.name || '').slice(0, 100), title: String(b.title || '').slice(0, 200),
    start: b.start, end: b.end > b.start ? b.end : 0, live: b.live === true, length: Number(b.length) || 0, view: readView(b.view), second: b.second > 0 ? b.second : 0
  };
};

const hasClock = (b) => !!b && b.end > 0 && !b.live && Math.abs(b.end - b.start - b.length * 1000) < CUT_MS;

const secondClock = (time) => {
  const d = new Date(time);
  return [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':');
};

const draw = () => {
  if (!pageStyle.isConnected) document.head.append(pageStyle);
  const b = hasClock(broadcast) ? broadcast : null;
  sync.view = b?.view || null;
  setSyncVideo(b);
  if (PLACE.kind === 'pane') {
    startPane(b);
    return;
  }
  renderPill(b?.second ? secondClock(b.second) : '', b?.second);
  drawWait();
  renderList(document.documentElement.hasAttribute('dark') ? 'dark' : 'light');
};

const onBroadcast = (e) => {
  broadcast = parseBroadcast(e.detail);
  draw();
};

const stop = () => {
  clearInterval(timer);
  document.removeEventListener('arcsync-broadcast', onBroadcast);
  stopSync();
  resetSound();
  [clockBox, waitBox, listBox].forEach((x) => x.el.remove());
  pageStyle.remove();
};

const pageName = () => {
  const channel = document.querySelector('ytd-watch-metadata ytd-channel-name a')?.textContent.trim();
  return channel || document.title.replace(/^\(\d+\)\s*/, '').replace(/ - YouTube$/, '');
};

const lookForPopup = () => {
  const own = media()?.currentSrc ? { ...ownRow(), ...sync.members.get(TAB) } : null;
  if (own) Object.assign(own, { name: own.name || pageName(), title: own.title || document.title, icon: own.icon || channelIcon(), trouble: sound.trouble });
  return { own, linked: sync.role === 'free' && PLACE.kind !== 'stage' ? [] : memberList(), stage: PLACE.kind === 'stage', role: sync.role, ready: !!sync.id, waiting: !!sync.master };
};

const POPUP_ORDERS = ['sound', 'mute', 'offset', 'master', 'leave', 'end'];

const obeyPopup = ({ tab, action, value }) => {
  if (POPUP_ORDERS.includes(action)) order(tab, action, value);
  if (PLACE.kind !== 'page' || sync.role !== 'free' || !sync.id || (action !== 'start' && action !== 'join')) return '';
  if (!video()) return '広告が終わってから押してください。';
  if (action === 'join' && !video().readyState) return '動画を読み込んでいます。少し待ってから押してください。';
  if (action === 'start') becomeMaster();
  if (action === 'join') joinMaster();
  return '';
};

const listenPopup = () => {
  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (message?.type !== 'look' && message?.type !== 'order') return;
    const note = message.type === 'order' ? obeyPopup(message) : '';
    reply({ ...lookForPopup(), note });
  });
};

const listenStorage = () => {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes[OFFSET_KEY]) keepOffsets(changes[OFFSET_KEY].newValue);
    if (changes[MODE_KEY]) setSoundMode(changes[MODE_KEY].newValue);
    if (changes[BOOST_KEY]) setSoundBoost(changes[BOOST_KEY].newValue);
  });
  chrome.storage.local.get([MODE_KEY, BOOST_KEY]).then((v) => {
    setSoundMode(v[MODE_KEY]);
    sound.boost = v[BOOST_KEY] === true;
    sync.onChange();
  });
};

const startPage = () => {
  startSync();
  document.addEventListener('arcsync-broadcast', onBroadcast);
  send('arcsync-request');
  timer = setInterval(() => {
    if (!chrome.runtime?.id) {
      stop();
      return;
    }
    tickSync();
    keepSound();
    draw();
  }, 1000);
};

if (PLACE.kind === 'none' || PLACE.kind === 'detour') channel.close();
else listenStorage();
if (PLACE.kind === 'page') {
  listenPopup();
  startPage();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && sync.role !== 'free') post('look'); });
}
if (PLACE.kind === 'pane') {
  startPaneEvents();
  startPage();
}
if (PLACE.kind === 'stage') {
  listenPopup();
  startStage();
  post('ask');
  timer = setInterval(tickSync, 1000);
}
