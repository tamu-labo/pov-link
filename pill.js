const clockBox = makeHost('arcsync-clock');
clockBox.root.classList.add('clockroot');
shield(clockBox.shadow);

let pillOpen = false;
let fitted = '';
let shutTimer = null;
let noteTimer = null;

const pillDay = h('span', { class: 'pillday' });
const pillTime = h('span', { class: 'pilltime' });
const pillFace = h('button', { class: 'pillface', type: 'button', onclick: () => openPill(!pillOpen) }, pillDay, pillTime);
const pillNote = h('span', { class: 'pillnote', role: 'status' });

const pillAdjust = makeAdjust(() => sync.offset, (value) => {
  order(TAB, 'offset', value);
  touchPill();
});

const pillAct = h('button', { class: 'button', type: 'button', onclick: () => {
  if (sync.master) {
    if (joinMaster()) openPill(true);
  } else {
    openPill(false);
    becomeMaster();
  }
} });

const pillLink = h('button', {
  class: 'icon on', type: 'button', title: 'リンク中。押すとずれを直せます', 'aria-label': 'リンク中',
  onclick: () => openPill(!pillOpen)
}, svgIcon(ICON_LINK));

const pill = h('div', { class: 'scene' }, pillFace, pillAdjust.el, pillAct, pillLink, pillNote);
clockBox.root.append(pill);

const isPillBusy = () => pill.matches(':hover') || !!clockBox.shadow.activeElement?.matches(':focus-visible');

const touchPill = () => {
  clearTimeout(shutTimer);
  if (!pillOpen || sync.role !== 'follow') return;
  shutTimer = setTimeout(() => {
    if (isPillBusy()) touchPill();
    else openPill(false);
  }, 4000);
};

const leavePill = (e) => {
  if (!e.composedPath().includes(clockBox.el)) openPill(false);
};

const openPill = (open) => {
  pillOpen = open;
  document[open ? 'addEventListener' : 'removeEventListener']('pointerdown', leavePill, true);
  drawPill();
  touchPill();
};

const drawPill = () => {
  const { role, master } = sync;
  const follow = role === 'follow';
  const main = role === 'master';
  const label = main ? 'マスター' : master ? 'リンクする' : 'マスターにする';
  const act = !follow && (pillOpen || main || !!master);
  if (pillAct.textContent !== label) pillAct.textContent = label;
  pillAct.title = label === 'リンクする' ? 'マスターにリンクして、同じ時刻で再生する' : main ? 'この動画がマスターです。やめるときは、動画の下の一覧から' : label;
  pillAct.classList.toggle('on', main);
  pillAct.disabled = main;
  pillFace.disabled = main;
  pillAct.hidden = !act;
  pillLink.hidden = !follow;
  pillAdjust.el.inert = !(follow && pillOpen);
  pillAdjust.draw();
  pill.classList.toggle('open', pillOpen);
  pill.classList.toggle('adjusting', follow && pillOpen);
  pillFace.setAttribute('aria-expanded', String(pillOpen));
  pillFace.title = follow ? 'この場面が配信された時刻。押すとずれを直せます' : 'この場面が配信された時刻';
  fitPill();
};

const pillWidth = () => {
  pill.classList.add('still');
  const width = pill.getBoundingClientRect().width;
  pill.classList.remove('still');
  return width;
};

const fitPill = () => {
  const right = clockBox.el.isConnected && document.querySelector('#movie_player .ytp-right-controls');
  if (!right) return;
  const over = () => pill.getBoundingClientRect().left + pillWidth() > right.getBoundingClientRect().left - 28;
  pill.classList.remove('tight', 'tighter', 'tightest');
  if (over()) pill.classList.add('tight');
  if (over()) pill.classList.add('tighter');
  if (over()) pill.classList.add('tightest');
};

const showNote = (text) => {
  control('wake');
  pillNote.textContent = text;
  pill.classList.add('noted');
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => {
    pill.classList.remove('noted');
    pillNote.textContent = '';
  }, 2000);
};

const renderPill = (scene, second) => {
  const time = scene && document.querySelector('#movie_player .ytp-left-controls .ytp-time-contents');
  if (!time) {
    if (pillOpen) openPill(false);
    clockBox.el.remove();
    return;
  }
  const day = new Date(second);
  pillDay.textContent = `${day.getMonth() + 1}/${day.getDate()}`;
  pillTime.textContent = scene;
  // ほかの拡張機能が右側にボタンを足すこともあるので、その幅も見る
  const widths = ['#movie_player', '#movie_player .ytp-right-controls'].map((s) => document.querySelector(s)?.clientWidth).join();
  // 全画面ではYouTubeの操作が大きくなるので、同じだけ大きくする
  const big = time.clientHeight >= 44;
  if (clockBox.el.parentNode === time && widths === fitted && big === clockBox.root.classList.contains('big')) return;
  fitted = widths;
  if (clockBox.el.parentNode !== time) time.append(clockBox.el);
  clockBox.root.classList.toggle('big', big);
  drawPill();
};

sync.onChange = () => {
  if (sync.role !== 'follow' && pillOpen) openPill(false);
  else drawPill();
  drawWait();
  drawList();
};
sync.onMessage = showNote;
