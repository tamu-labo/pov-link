const listBox = makeHost('arcsync-list');
const rowsByTab = new Map();
listBox.root.classList.add('synclist');

const ownRow = () => ({
  tab: TAB, name: sync.name, title: sync.title, icon: sync.icon, offset: 0, master: false, hold: '',
  muted: media()?.muted === true, vol: sound.vol, pan: sound.pan
});

const rowOf = (tab) => sync.members.get(tab) || ownRow();

const makeRow = (tab, { cut = () => order(tab, 'leave'), extra = null } = {}) => {
  const face = h('span', { class: 'syncface' });
  const name = h('span', { class: 'name' });
  const chip = makeChip(() => order(tab, 'master'));
  const leave = makeLeave(cut);
  const adjust = makeAdjust(() => rowOf(tab).offset, (value) => order(tab, 'offset', value));
  const solo = makeSolo(() => soloTab(tab));
  const mute = makeMute(() => order(tab, 'mute', !rowOf(tab).muted));
  const parts = makeSound(() => rowOf(tab), (value) => {
    const { muted } = rowOf(tab);
    order(tab, 'sound', value);
    if (muted) order(tab, 'mute', false);
  }, () => sound.mode, () => sound.boost);
  const el = h('div', { class: 'syncrow' }, face, name, extra?.el, h('div', { class: 'syncbar' },
    h('span', { class: 'role' }, chip.el, leave.el), adjust.el, h('span', { class: 'quiet' }, solo.el, mute.el), parts.el));
  let icon = null;
  const draw = () => {
    const m = rowOf(tab);
    const label = m.name || NO_NAME;
    if (icon !== m.icon) {
      icon = m.icon;
      face.replaceChildren(avatar(icon));
    }
    name.textContent = label;
    name.title = m.title;
    chip.draw(linkState(m), label);
    leave.draw(m.master, label);
    setGone(adjust.el, m.master);
    adjust.draw();
    setGone(solo.el, sync.members.size < 2);
    solo.draw(isSolo(tab), label);
    mute.draw(m.muted, label);
    el.classList.toggle('muted', m.muted);
    parts.draw(m, label);
    extra?.draw(m, label);
  };
  return { el, draw };
};

const endAll = h('button', { class: 'button bare', type: 'button', onclick: () => {
  const main = memberList().find((m) => m.master);
  if (main) order(main.tab, 'end');
} });
const toStage = h('button', { class: 'button bare', type: 'button', onclick: () => openStage() }, '1つの画面に並べて見る');
const listFoot = h('div', { class: 'listfoot' }, endAll, toStage);

const drawRows = (box, rows, tabs, make) => {
  rows.forEach((row, tab) => {
    if (tabs.includes(tab)) return;
    row.el.remove();
    rows.delete(tab);
  });
  tabs.forEach((tab, i) => {
    if (!rows.has(tab)) rows.set(tab, make(tab));
    const row = rows.get(tab);
    if (box.children[i] !== row.el) box.insertBefore(row.el, box.children[i] || null);
    row.draw();
  });
};

const drawList = () => {
  const list = sync.role !== 'free' ? memberList() : [];
  drawRows(listBox.root, rowsByTab, list.map((m) => m.tab), (tab) => makeRow(tab));
  endAll.textContent = endText(list);
  toStage.hidden = list.length < 2;
  if (listBox.root.lastChild !== listFoot) listBox.root.append(listFoot);
  const title = list.length && document.querySelector('ytd-watch-metadata #title');
  if (!title) listBox.el.remove();
  else if (listBox.el.parentNode !== title.parentNode) title.after(listBox.el);
};

const renderList = (theme) => {
  listBox.root.dataset.theme = theme;
  drawList();
};
