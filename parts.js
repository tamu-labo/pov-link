const NO_NAME = '名前のないチャンネル';

const setGone = (el, gone) => {
  el.classList.toggle('gone', gone);
  el.inert = gone;
};

const nameButton = (el, label) => {
  if (el.title === label) return;
  el.title = label;
  el.setAttribute('aria-label', label);
};

const makeSolo = (toggle) => {
  const el = h('button', { class: 'icon', type: 'button', onclick: toggle }, svgIcon(ICON_SOLO));
  const draw = (only, name) => {
    el.classList.toggle('on', only);
    el.setAttribute('aria-pressed', String(only));
    nameButton(el, only ? '全部の動画の音を出す' : `${name}の音だけ出す`);
  };
  return { el, draw };
};

const LEAVE_TEXT = 'リンクを外す';

const makeLeave = (leave) => {
  const el = h('button', { class: 'button leave', type: 'button', onclick: leave }, LEAVE_TEXT);
  const draw = (gone, name) => {
    setGone(el, gone);
    el.setAttribute('aria-label', `${name}：${LEAVE_TEXT}`);
  };
  return { el, draw };
};

const endText = (list) => (list.length > 1 ? 'すべてのリンクを外す' : 'マスターをやめる');

const HOLD_TEXT = { early: '開始待ち', late: '配信終了' };
const linkState = (m) => ({ text: m.master ? 'マスター' : HOLD_TEXT[m.hold] || 'リンク中', on: m.master, waiting: !!m.hold, fixed: m.master || !!m.hold });

const makeChip = (press) => {
  const now = h('span', { class: 'now' });
  const next = h('span', { class: 'next' });
  const el = h('button', { class: 'button chip', type: 'button', onclick: press }, now, next);
  const draw = ({ text, on = false, waiting = false, fixed = false, action = 'マスターに変更' }, name) => {
    now.textContent = text;
    next.textContent = action;
    el.disabled = fixed;
    el.classList.toggle('on', on);
    el.classList.toggle('waiting', waiting);
    el.setAttribute('aria-label', fixed ? `${name}：${text}` : `${name}：${action}`);
  };
  return { el, draw };
};

const makeIconSwitch = (press, icons) => {
  const el = h('button', { class: 'icon', type: 'button', onclick: press });
  let shown = null;
  const draw = (on, label) => {
    if (shown !== on) {
      shown = on;
      el.replaceChildren(svgIcon(icons[on ? 1 : 0]));
    }
    nameButton(el, label);
  };
  return { el, draw };
};

const makeMute = (toggle) => {
  const { el, draw } = makeIconSwitch(toggle, [ICON_SOUND, ICON_MUTE]);
  return { el, draw: (muted, name) => draw(muted, `${name}${muted ? 'の音を出す' : 'をミュート'}`) };
};

const makeSelect = (pick) => {
  const el = h('select', { class: 'button select', onchange: () => pick(el.value) });
  let shown = '';
  const draw = (options, value, label) => {
    const key = JSON.stringify(options);
    if (shown !== key) {
      shown = key;
      el.replaceChildren(...options.map(([v, text]) => h('option', { value: v }, text)));
    }
    if (el.value !== value) el.value = value;
    nameButton(el, label);
  };
  return { el, draw };
};

const makeSegments = (label, options, pick) => {
  const buttons = options.map(([value, text]) => h('button', { class: 'button', type: 'button', onclick: () => pick(value) }, text));
  const el = h('div', { class: 'segments', role: 'group', 'aria-label': label }, buttons);
  const draw = (value) => {
    el.classList.toggle('second', options[1][0] === value);
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(options[i][0] === value)));
  };
  return { el, draw };
};
