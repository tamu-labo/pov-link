const root = document.querySelector('.popup');
const dark = matchMedia('(prefers-color-scheme: dark)');
const popup = { mode: 'simple', boost: false, port: null, own: null, linked: [], touched: 0, role: 'free', ready: false, waiting: false, stage: false, note: '', noted: 0 };
const rows = new Map();

const ownBox = h('div', { class: 'rows' });
const linkedBox = h('div', { class: 'rows' });
const ownPart = h('section', {}, h('h2', {}, 'このタブ'), ownBox);
const linkedTitle = h('h2', {}, 'リンク中のほかのタブ');
const linkedPart = h('section', {}, linkedTitle, linkedBox);
const empty = h('section', {}, h('p', {}, 'YouTubeの動画のタブで使えます。動画を開いているのに出ないときは、そのページを再読み込みしてください。'));
const modeBox = makeSegments('音の動かし方', [['simple', '音量と左右で動かす'], ['ears', 'LとRを別々に動かす']], (mode) => chrome.storage.local.set({ [MODE_KEY]: mode }));

const boostSwitch = h('button', {
  class: 'switch', type: 'button', role: 'switch', 'aria-labelledby': 'boost-name', 'aria-describedby': 'boost-note',
  onclick: () => {
    popup.boost = !popup.boost;
    chrome.storage.local.set({ [BOOST_KEY]: popup.boost });
    drawPopup();
  }
});
const boostBox = h('label', { class: 'boost' },
  h('span', {}, h('span', { id: 'boost-name' }, '音量を150%まで上げられるようにする'), h('span', { id: 'boost-note', class: 'note' }, '100を超えると、音が割れないように大きい音を自動で抑えます')), boostSwitch);

const modePart = h('section', {}, h('div', { class: 'how' }, h('h2', {}, '音の設定'), modeBox.el), boostBox);

const ask = (id, message) => chrome.tabs.sendMessage(id, message, { frameId: 0 }).catch(() => null);

const rowOf = (tab) => (popup.own?.tab === tab ? popup.own : popup.linked.find((m) => m.tab === tab));

const isLinked = () => popup.stage || popup.role !== 'free';

const orderTab = (tab, action, value) => {
  popup.touched = Date.now();
  if (action === 'sound') Object.assign(rowOf(tab), value);
  if (action === 'mute') rowOf(tab).muted = value;
  if (action === 'offset') rowOf(tab).offset = value;
  ask(popup.port, { type: 'order', tab, action, value });
  drawPopup();
};

const changeLink = async (tab, action) => {
  popup.touched = Date.now();
  const state = await ask(popup.port, { type: 'order', tab, action });
  popup.note = state?.note || '';
  popup.noted = Date.now();
  popup.touched = 0;
  await new Promise((done) => setTimeout(done, 250));
  look();
};

const makeTabRow = (tab) => {
  const face = h('span');
  const name = h('span', { class: 'name' });
  const chip = makeChip(() => changeLink(tab, isLinked() ? 'master' : popup.waiting ? 'join' : 'start'));
  const leave = makeLeave(() => changeLink(tab, 'leave'));
  const adjust = makeAdjust(() => rowOf(tab).offset, (value) => orderTab(tab, 'offset', value));
  const mute = makeMute(() => orderTab(tab, 'mute', !rowOf(tab).muted));
  const trouble = h('div', { class: 'trouble', role: 'status' });
  const parts = makeSound(() => rowOf(tab), (value) => {
    const { muted } = rowOf(tab);
    orderTab(tab, 'sound', value);
    if (muted) orderTab(tab, 'mute', false);
  }, () => popup.mode, () => popup.boost);
  const bars = h('div', { class: 'bars' }, adjust.el, mute.el, parts.el);
  const el = h('div', { class: 'tabrow' }, h('div', { class: 'who' }, face, name, chip.el, leave.el), bars, trouble);
  let icon = null;
  const draw = () => {
    const m = rowOf(tab);
    const linked = isLinked();
    const label = m.name || NO_NAME;
    const start = popup.waiting ? 'リンクする' : 'マスターにする';
    if (icon !== m.icon) {
      icon = m.icon;
      face.replaceChildren(avatar(icon));
    }
    name.textContent = label;
    name.title = m.title;
    chip.el.hidden = !linked && !popup.ready;
    chip.draw(linked ? linkState(m) : { text: start, action: start, on: true }, label);
    leave.el.hidden = !linked || popup.stage;
    leave.draw(m.master, label);
    bars.classList.toggle('linked', linked);
    adjust.el.hidden = !linked;
    setGone(adjust.el, m.master);
    adjust.draw();
    mute.draw(m.muted, label);
    el.classList.toggle('muted', m.muted);
    const text = (tab === popup.own?.tab && Date.now() - popup.noted < 5000 && popup.note) || m.trouble || '';
    trouble.textContent = text;
    trouble.hidden = !text;
    parts.draw(m, label);
  };
  return { el, draw };
};

const endAll = h('button', { class: 'button', type: 'button', onclick: () => {
  const main = [popup.own, ...popup.linked].find((m) => m?.master);
  if (main) changeLink(main.tab, 'end');
} });
const endPart = h('section', {}, endAll);

const fillBox = (box, list) => {
  list.forEach((m, i) => {
    if (!rows.has(m.tab)) rows.set(m.tab, makeTabRow(m.tab));
    const row = rows.get(m.tab);
    if (box.children[i] !== row.el) box.insertBefore(row.el, box.children[i] || null);
    row.draw();
  });
  while (box.children.length > list.length) box.lastChild.remove();
};

const drawPopup = () => {
  const others = popup.linked.filter((m) => m.tab !== popup.own?.tab);
  root.dataset.theme = dark.matches ? 'dark' : 'light';
  fillBox(ownBox, popup.own ? [popup.own] : []);
  fillBox(linkedBox, others);
  boostSwitch.setAttribute('aria-checked', String(popup.boost));
  modeBox.draw(popup.mode);
  linkedTitle.textContent = popup.stage ? '並べて見ている動画' : 'リンク中のほかのタブ';
  const parts = [modePart, popup.own && ownPart, others.length && linkedPart, !popup.own && !others.length && empty, popup.role !== 'free' && !popup.stage && endPart].filter(Boolean);
  endAll.textContent = endText(popup.linked);
  if (parts.length !== root.children.length || parts.some((el, i) => root.children[i] !== el)) root.replaceChildren(...parts);
};

const look = async () => {
  const started = Date.now();
  const [active] = await chrome.tabs.query({ active: true, currentWindow: true });
  let port = active?.id;
  let state = port == null ? null : await ask(port, { type: 'look' });
  const own = state?.own || null;
  if (!own && !state?.linked.length) {
    const tabs = await chrome.tabs.query({});
    const answers = await Promise.all(tabs.map(async (t) => ({ id: t.id, state: await ask(t.id, { type: 'look' }) })));
    const found = answers.find((x) => x.state?.linked.length);
    port = found?.id;
    state = found?.state;
  }
  if (popup.touched >= started - 400) return;
  Object.assign(popup, { port, own, linked: state?.linked || [], stage: state?.stage === true, role: state?.role || 'free', ready: state?.ready === true, waiting: state?.waiting === true });
  drawPopup();
};

document.head.append(h('style', {}, SYNC_CSS));
dark.addEventListener('change', drawPopup);
chrome.storage.onChanged.addListener((changes) => {
  if (changes[BOOST_KEY]) popup.boost = changes[BOOST_KEY].newValue === true;
  if (changes[MODE_KEY]) popup.mode = changes[MODE_KEY].newValue === 'ears' ? 'ears' : 'simple';
  drawPopup();
});
chrome.storage.local.get([MODE_KEY, BOOST_KEY]).then(async (v) => {
  popup.boost = v[BOOST_KEY] === true;
  popup.mode = v[MODE_KEY] === 'ears' ? 'ears' : 'simple';
  await look();
  setInterval(look, 500);
});
