const MODE_KEY = 'soundMode';
const BOOST_KEY = 'soundBoost';
const MAX_VOL = 1.5;

const earLevels = (vol, pan) => [vol * Math.min(1, 1 - pan), vol * Math.min(1, 1 + pan)];

const fromEars = (left, right, pan) => {
  const vol = Math.max(left, right);
  if (!vol) return { vol, pan };
  return { vol, pan: right < left ? right / left - 1 : 1 - left / right };
};

const SLIDE_KEYS = { ArrowLeft: -0.05, ArrowDown: -0.05, ArrowRight: 0.05, ArrowUp: 0.05 };

const makeSlider = (read, write, reset, scale) => {
  let mark = null;
  const fill = h('span', { class: 'fill' });
  const center = h('span', { class: 'center' });
  const thumb = h('span', { class: 'thumb' });
  const move = (e) => {
    const box = el.getBoundingClientRect();
    const x = clamp((e.clientX - box.left) / box.width, 0, 1);
    write(mark != null && Math.abs(x - mark) * box.width < 7 ? mark : x);
  };
  let held = false;
  const el = h('span', {
    class: 'slider', role: 'slider', tabindex: '0',
    onpointerdown: (e) => {
      if (e.button) return;
      held = true;
      el.setPointerCapture(e.pointerId);
      move(e);
    },
    onpointermove: (e) => { if (held) move(e); },
    onlostpointercapture: () => { held = false; },
    ondblclick: () => reset(),
    onkeydown: (e) => {
      const by = SLIDE_KEYS[e.key];
      if (!by) return;
      e.preventDefault();
      write(clamp(read() + by / scale(), 0, 1));
    }
  }, fill, center, thumb);
  const draw = (value, both, label, text) => {
    const top = scale();
    mark = both ? 0.5 : top > 1 ? 1 / top : null;
    el.classList.toggle('middle', both && Math.abs(value - 0.5) < 0.001);
    center.classList.toggle('off', mark == null);
    if (mark != null) center.style.left = `${mark * 100}%`;
    thumb.style.left = `${value * 100}%`;
    fill.style.left = both ? `${Math.min(value, 0.5) * 100}%` : '-6px';
    fill.style.width = both ? `${Math.abs(value - 0.5) * 100}%` : `calc(${value * 100}% + 6px)`;
    el.setAttribute('aria-label', label);
    el.setAttribute('aria-valuemin', both ? '-100' : '0');
    el.setAttribute('aria-valuemax', String(both ? 100 : top * 100));
    el.setAttribute('aria-valuenow', String(Math.round(both ? value * 200 - 100 : value * top * 100)));
    el.title = text;
  };
  return { el, draw };
};

const makeSound = (read, write, modeNow, boostNow) => {
  const ears = () => modeNow() === 'ears';
  const levels = () => earLevels(read().vol, read().pan);
  const top = () => (boostNow() ? MAX_VOL : 1);
  const volOf = (x) => Math.round(x * top() * 1000) / 1000;
  const change = (value) => {
    const { vol, pan } = read();
    write({ vol, pan, ...value });
  };
  const readFirst = () => Math.min(1, (ears() ? levels()[0] : read().vol) / top());
  const readSecond = () => (ears() ? Math.min(1, levels()[1] / top()) : (read().pan + 1) / 2);
  const writeFirst = (x) => change(ears() ? fromEars(volOf(x), levels()[1], read().pan) : { vol: volOf(x) });
  const writeSecond = (x) => {
    const pan = x * 2 - 1;
    change(ears() ? fromEars(levels()[0], volOf(x), read().pan) : { pan: Math.abs(pan) < 0.001 ? 0 : pan });
  };
  const first = makeSlider(readFirst, writeFirst, () => {}, top);
  const second = makeSlider(readSecond, writeSecond, () => { if (!ears()) change({ pan: 0 }); }, () => (ears() ? top() : 1));
  const firstEnd = h('span', { class: 'end lead' }, 'L');
  const secondEnd = h('span', { class: 'end' });
  const firstText = h('span', { class: 'level' });
  const secondText = h('span', { class: 'level' });
  const pair = h('div', { class: 'pair' },
    h('span', { class: 'sound' }, firstEnd, first.el, firstText), h('span', { class: 'sound' }, secondEnd, second.el, secondText));
  let shown = null;
  let shownTop = null;
  let timer = null;
  const shift = (split) => {
    if (shown !== null) {
      pair.classList.add('shift');
      clearTimeout(timer);
      timer = setTimeout(() => pair.classList.remove('shift'), 300);
    }
    shown = split;
    shownTop = top();
    pair.classList.toggle('even', split);
  };
  const number = (el, value) => {
    el.textContent = Math.round(value * 100);
    el.classList.toggle('plainvalue', value === 1);
    el.classList.toggle('over', value > 1.0001);
    el.title = value > 1.0001 ? '100を超えているので、音が割れないように大きい音を自動で抑えています' : '';
  };
  const draw = (m, label) => {
    const split = ears();
    if (shown !== split || shownTop !== top()) shift(split);
    const pan = Math.round(Math.abs(m.pan) * 100);
    first.draw(readFirst(), false, `${label}の${split ? 'Lの' : ''}音量`, '');
    second.draw(readSecond(), !split, split ? `${label}のRの音量` : `${label}の左右`, split ? '' : `${pan ? `${m.pan < 0 ? '左' : '右'}に${pan}` : '中央'}（ダブルクリックで中央に戻す）`);
    secondEnd.textContent = split ? 'R' : '左';
    number(firstText, split ? levels()[0] : m.vol);
    if (split) number(secondText, levels()[1]);
    else {
      secondText.textContent = '右';
      secondText.title = '';
      secondText.classList.remove('over', 'plainvalue');
    }
    secondText.classList.toggle('side', !split);
  };
  return { el: pair, draw };
};

const MAX_OFFSET = 60;

// 補正はマスターを替えると足し合わさるので、手で動かせる幅の2倍まで持てるようにする
const clampOffset = (value, max = MAX_OFFSET * 2) => Math.round(clamp(value, -max, max) * 10) / 10;

const offsetLabel = (value) => `${value > 0 ? '+' : value < 0 ? '−' : '±'}${Math.abs(value).toFixed(1)}秒`;

const holdButton = (icon, label, action) => {
  let timer = null;
  let count = 0;
  const stop = () => clearTimeout(timer);
  const repeat = (wait) => {
    if (!el.isConnected || el.closest('[inert]')) return;
    action(count > 14 ? 5 : 1);
    count += 1;
    timer = setTimeout(() => repeat(70), wait);
  };
  const el = h('button', {
    class: 'icon', type: 'button', title: label, 'aria-label': label,
    onpointerdown: (e) => {
      if (e.button) return;
      count = 0;
      repeat(400);
    },
    onpointerup: stop, onpointerleave: stop, onpointercancel: stop,
    onclick: (e) => { if (!e.detail) action(1); }
  }, svgIcon(icon));
  return el;
};

const makeAdjust = (read, write) => {
  const text = h('span', { class: 'offset' });
  const step = (by) => write(clampOffset(read() + by / 10, Math.max(MAX_OFFSET, Math.abs(read()))));
  const el = h('span', { class: 'adjust' },
    holdButton(ICON_MINUS, '補正を0.1秒戻す', (n) => step(-n)), text, holdButton(ICON_PLUS, '補正を0.1秒進める', (n) => step(n)));
  const draw = () => {
    text.textContent = offsetLabel(read());
    text.classList.toggle('plainvalue', !read());
  };
  return { el, draw };
};

const MIN_RATE = 0.25;

// 速度の表示。押すと1倍に戻り、− ＋ で0.1倍ずつ、上でホイールを回すと0.01倍ずつ変わる。ホイールは速く回せるので細かくする
const PRESS_RATE = 0.1;
const ROLL_RATE = 0.01;

const makeRate = (read, write, top) => {
  let goal = 1;
  let until = 0;
  let rolled = 0;
  let rolledAt = 0;
  const now = () => (Date.now() < until ? goal : read());
  const go = (value) => {
    goal = Math.round(clamp(value, MIN_RATE, top()) * 100) / 100;
    until = Date.now() + 1000;
    write(goal);
    draw();
  };
  const roll = (e) => {
    e.preventDefault();
    if (Date.now() - rolledAt > 300) rolled = 0;
    rolledAt = Date.now();
    rolled -= e.deltaMode ? e.deltaY * 33 : e.deltaY;
    if (Math.abs(rolled) < 50) return;
    go(now() + Math.sign(rolled) * ROLL_RATE);
    rolled = 0;
  };
  const text = h('button', { class: 'button bare rate', type: 'button', onclick: () => go(1) });
  const el = h('span', { class: 'speed', role: 'group', 'aria-label': '再生速度' },
    holdButton(ICON_MINUS, `${PRESS_RATE}倍遅くする`, () => go(now() - PRESS_RATE)), text, holdButton(ICON_PLUS, `${PRESS_RATE}倍速くする`, () => go(now() + PRESS_RATE)));
  el.addEventListener('wheel', roll, { passive: false });
  const draw = () => {
    text.textContent = `${now().toFixed(2)}倍`;
    nameButton(text, `再生速度 ${text.textContent}。ホイールで${ROLL_RATE}倍ずつ変わり、押すと1倍に戻ります`);
  };
  return { el, draw };
};
