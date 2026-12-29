const STAGE_CSS = `
html, body { height: 100%; margin: 0; overflow: hidden; background: #000; }
#arcsync-stage { --control: 40px; container: stage / inline-size; position: fixed; inset: 0; overflow: hidden; background: #000; user-select: none; }
#arcsync-stage iframe { position: absolute; border: 0; background: #000; transform-origin: 0 0; }
#arcsync-stage.holding iframe { pointer-events: none; }
.cover { position: absolute; pointer-events: none; transform-origin: 0 0; container-type: inline-size; }
.cover.over { outline: 2px solid #fff; outline-offset: -2px; }
.lifted { z-index: 5; scale: .5; opacity: .8; }
.lifted .tools, .lifted .still-muted { display: none; }
#arcsync-stage .hint:not([hidden]) ~ .dock { opacity: 0; }
.top { position: absolute; inset: 0 0 auto; display: grid; justify-items: start; gap: 8px; padding: 8px; opacity: 0; transition: opacity var(--move); }
.near .top, .top:focus-within { opacity: 1; }
.near .top .grab, .near .tools, .top:focus-within .grab, .top:focus-within .tools { pointer-events: auto; }
.tools { display: flex; flex-wrap: wrap; gap: 8px; }
.group { display: flex; }
.grab, .top .chip:not(.on), .group, .still-muted, .said, .dock { border-radius: var(--corner); background: var(--glass); }
.top .chip:not(.on) { color: var(--text); }
.top .chip:not(.on):enabled:hover { background: var(--hover); }
#arcsync-stage .button { font-size: 14px; line-height: 20px; }
.grab { display: flex; align-items: center; gap: 8px; min-width: 112px; max-width: 100%; height: var(--control); padding: 0 16px 0 12px; font-weight: var(--bold); cursor: grab; touch-action: none; }
.grab svg { width: 16px; height: 16px; stroke-width: 4; }
.grabname { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.holding, .holding * { cursor: grabbing !important; }
.hint { position: absolute; background: rgba(255, 255, 255, .1); outline: 2px solid #fff; outline-offset: -2px; }
.waiting .tools { display: none; }
.wait { pointer-events: auto; }
.still-muted { position: absolute; right: 8px; top: 8px; display: grid; place-items: center; width: var(--control); height: var(--control); }
.near .still-muted { opacity: 0; }
.said { position: absolute; left: 50%; bottom: 72px; padding: 8px 16px; white-space: nowrap; transform: translateX(-50%); }
@container (max-width: 480px) {
  .top, .still-muted { --control: 32px; }
  #arcsync-stage .top .button, .grab { font-size: 12px; line-height: 16px; }
  .grab { gap: 4px; padding: 0 12px 0 8px; }
}
@container (max-width: 336px) {
  .top { gap: 4px; padding: 4px; }
  .tools { gap: 4px; }
  .top .chip { width: 96px; }
}
@container (max-width: 288px) { .top .tools { display: none; } }
.split { position: absolute; z-index: 4; width: 24px; margin-left: -12px; cursor: ew-resize; touch-action: none; }
.split::before { content: ''; position: absolute; left: 10px; top: 50%; width: 4px; height: 64px; border-radius: 2px; background: #fff; translate: 0 -50%; opacity: 0; transition: opacity var(--move); }
.awake .split::before, .split:focus-visible::before { opacity: .8; }
.dock, .sheet { position: absolute; left: 50%; z-index: 9; transform: translateX(-50%); opacity: 0; pointer-events: none; transition: opacity var(--move); }
.awake .dock, .awake .sheet, .dock:focus-within { opacity: 1; pointer-events: auto; }
.toast { position: absolute; left: 50%; z-index: 10; display: flex; align-items: center; gap: 8px; height: 48px; padding-left: 16px; border-radius: 8px; background: var(--accent); color: var(--on-accent); white-space: nowrap; transform: translateX(-50%); }
.toast .button, .toast .button:enabled:hover { padding: 0 16px; background: none; font-weight: 600; }
.dock { display: flex; align-items: center; gap: 8px; width: min(100% - 32px, 1280px); padding: 8px; border-radius: 28px; background: rgba(0, 0, 0, .8); }
.seek { display: flex; flex: 1; align-items: center; min-width: 160px; }
.seek .slider { margin: 0 16px; }
.seek .slider::before, .seek .fill { height: 4px; border-radius: 2px; }
.seek .slider::before { background: rgba(255, 255, 255, .3); }
.seek .thumb { width: 16px; height: 16px; margin-left: -8px; }
.seek .clock { flex: none; width: 64px; font-weight: var(--bold); text-align: right; font-variant-numeric: tabular-nums; }
.select { appearance: none; padding: 0 16px; border: 0; color: var(--text); font-family: inherit; cursor: pointer; }
.select option { background: #282828; color: #f1f1f1; }
@supports (appearance: base-select) {
  .select, .select::picker(select) { appearance: base-select; }
  .select { display: inline-flex; align-items: center; min-height: 0; }
  .select::picker-icon { display: none; }
  .select::picker(select) { margin: 8px 0; padding: 8px; border: 0; border-radius: 12px; background: #3a3a3a; }
  .select option { height: 36px; min-height: 0; background: none; padding: 0 12px 0 8px; border-radius: 8px; font-size: 14px; line-height: 20px; }
  .select option:is(:hover, :focus-visible) { outline: 0; background: rgba(255, 255, 255, .1); }
}
.speed { display: flex; border-radius: var(--corner); background: var(--on); }
.speed[inert] { opacity: .4; }
.dock .rate { width: 64px; padding: 0; font-weight: var(--bold); font-variant-numeric: tabular-nums; }
.dock .segments .button { width: 136px; }
.dock .button.bare:not(.on) { color: var(--text); }
.dock .button.bare.on:hover { background: var(--accent); color: var(--on-accent); }
@container stage (max-width: 1080px) {
  .dock { flex-wrap: wrap; justify-content: center; }
  .seek { flex: 1 0 calc(100% - 56px); }
}
@container stage (max-width: 560px) { .dock .segments .button { width: 120px; padding: 0; } }
.outside { position: absolute; inset: 0; z-index: 8; }
.sheet { --panel: #212121; --knob: #212121; width: min(100% - 32px, 960px); margin: 0; overflow: auto; overscroll-behavior: contain; }
.sheet .syncrow { grid-template-columns: 40px minmax(0, 1fr) auto; }
.sheet .syncrow > .name { align-self: center; }
.sheet .syncbar { grid-column: 2 / -1; }
.sheet .extra { display: flex; gap: 8px; }`;

const RATIO = 16 / 9;
const HIDE_MS = 4000;
const UNDO_MS = 6000;
const stage = { used: 0, look: 'even', small: 1 / 3, slots: [], gone: [], order: [], rows: new Map(), idle: null, root: null, split: null, hint: null, dock: null, sheet: null, outside: null, toast: null, undo: null, list: null, drawDock: null, open: false, main: null };

const slotOf = (m) => stage.slots.find((s) => s.tab === m.tab);
const memberOf = (slot) => sync.members.get(slot.tab);
const masterSlot = () => stage.slots.find((s) => memberOf(s)?.master) || stage.slots.find((s) => s.plan.master);

const stageClock = () => {
  const m = sync.master;
  return !m || m.waiting ? PLACE.plan.time : masterClock();
};

// マスターの広告中は止まって見えるが、終われば続きから動く
const stagePlaying = () => {
  const m = sync.master;
  return m && !m.waiting ? m.playing || m.ad : PLACE.plan.playing;
};

const mostSmall = () => 1 / Math.max(1, stage.slots.length - 1);

const gridOf = (count) => {
  const cols = Math.ceil(Math.sqrt(count));
  return { cols, lines: Math.ceil(count / cols) };
};

// orderの中のnullは、空けておく場所。nullがなければ、最後の段を中央に寄せる
const stageBoxes = (order) => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const count = stage.slots.length;
  const lay = (cells, w, tall) => {
    const size = Math.min(width / w, height / tall);
    const left = (width - w * size) / 2;
    const top = (height - tall * size) / 2;
    return cells.map(([x, y, cw]) => {
      const x0 = Math.round(left + x * size);
      const y0 = Math.round(top + y * size);
      return { left: x0, top: y0, width: Math.round(left + (x + cw * RATIO) * size) - x0, height: Math.round(top + (y + cw) * size) - y0 };
    });
  };
  if (stage.look === 'big' && count > 1) {
    const t = Math.min(stage.small, mostSmall());
    const others = [...Array(count - 1)].map((_, i) => [RATIO, (1 - (count - 1) * t) / 2 + i * t, t]);
    return lay([[0, 0, 1], ...others], (1 + t) * RATIO, 1);
  }
  const { cols, lines } = gridOf(count);
  const cells = order.map((_, i) => {
    const line = Math.floor(i / cols);
    const inLine = order.includes(null) ? cols : Math.min(cols, count - line * cols);
    return [((i % cols) + (cols - inLine) / 2) * RATIO, line, 1];
  });
  return lay(cells, cols * RATIO, lines);
};

const slideFrom = (slot, old) => {
  const now = slot.box;
  if (!old || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (old.left === now.left && old.top === now.top && old.width === now.width) return;
  const from = `translate(${old.left - now.left}px, ${old.top - now.top}px) scale(${old.width / now.width}, ${old.height / now.height})`;
  [slot.frame, slot.cover].forEach((el) => el.animate([{ transform: from }, { transform: 'none' }], { duration: 200, easing: EASE }));
};

// 動画の下に余白があればそこへ、なければYouTubeの操作に重ならない高さへ置く
const placeDock = () => {
  const spare = window.innerHeight - Math.max(...stage.slots.map((s) => s.box.top + s.box.height));
  const height = stage.dock.offsetHeight;
  const bottom = spare >= height + 8 ? Math.round((spare - height) / 2) : spare + 72;
  stage.dock.style.bottom = `${bottom}px`;
  // 知らせは画面の下に出す。操作バーが下にあるときは、その上に出して設定を持ち上げる
  const above = bottom + height + 8;
  const under = bottom >= stage.toast.offsetHeight + 24;
  const sheet = under || stage.toast.hidden ? above : above + stage.toast.offsetHeight + 8;
  stage.toast.style.bottom = `${under ? 16 : above}px`;
  stage.sheet.style.bottom = `${sheet}px`;
  stage.sheet.style.maxHeight = `${window.innerHeight - sheet - 16}px`;
};

const setBox = (el, box) => Object.entries(box).forEach(([k, v]) => { el.style[k] = `${v}px`; });

const placeStage = (slide = false, order = stage.order, lifted = null) => {
  const main = masterSlot();
  const list = stage.look === 'big' ? [main, ...order.filter((s) => s && s !== main)] : order;
  const boxes = stageBoxes(list);
  stage.hint.hidden = !lifted;
  list.forEach((slot, i) => {
    if (!slot) return;
    if (slot === lifted) {
      setBox(stage.hint, boxes[i]);
      return;
    }
    const old = slot.box;
    slot.box = boxes[i];
    [slot.frame, slot.cover].forEach((el) => setBox(el, slot.box));
    if (slide) slideFrom(slot, old);
  });
  stage.split.hidden = stage.look !== 'big' || list.length < 2;
  placeDock();
  Object.assign(stage.split.style, { left: `${boxes[0].left + boxes[0].width}px`, top: `${boxes[0].top}px`, height: `${boxes[0].height}px` });
};

const wakeStage = (near) => {
  stage.root.classList.add('awake');
  if (near !== undefined) stage.slots.forEach((s) => s.cover.classList.toggle('near', s === near));
  clearTimeout(stage.idle);
  stage.idle = setTimeout(() => {
    if (stage.open || stage.root.matches('.holding') || stage.root.querySelector('.dock:hover, .top :hover, select:focus')) {
      wakeStage();
      return;
    }
    stage.root.classList.remove('awake');
    stage.slots.forEach((s) => s.cover.classList.remove('near'));
  }, HIDE_MS);
};

const toggleFull = () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else stage.root.requestFullscreen().catch(() => {});
};

const makeSlot = (plan, i) => {
  const slot = { plan, index: i, tab: '', box: null };
  const name = () => memberOf(slot)?.name || plan.name || NO_NAME;
  const act = (action, value) => { if (slot.tab) order(slot.tab, action, value); };
  const label = h('span', { class: 'grabname' });
  const grab = h('span', { class: 'grab', title: 'つかんで動かすと、場所を選べます' }, svgIcon(ICON_GRIP), label);
  const chip = makeChip(() => act('master'));
  const adjust = makeAdjust(() => memberOf(slot)?.offset ?? plan.offset, (value) => act('offset', value));
  const fix = h('span', { class: 'group' }, adjust.el);
  const solo = makeSolo(() => { if (slot.tab) soloTab(slot.tab); });
  const mute = makeMute(() => act('mute', !memberOf(slot)?.muted));
  const quiet = h('span', { class: 'still-muted', title: 'ミュート中' }, svgIcon(ICON_MUTE));
  const said = h('span', { class: 'said', role: 'status', hidden: true });
  const wait = makeWait(() => cutSlot(slot));
  wait.el.addEventListener('dblclick', (e) => { if (!e.target.closest('button')) toggleFull(); });
  slot.cover = h('div', { class: 'cover' }, wait.el, h('div', { class: 'top' }, grab, h('div', { class: 'tools' }, chip.el, fix, h('span', { class: 'group' }, solo.el, mute.el))), quiet, said);
  slot.frame = h('iframe', {
    allow: "autoplay; fullscreen 'none'", title: plan.name,
    'data-arcsync-pane': JSON.stringify({ ...plan, slot: i, key: PLACE.key, time: PLACE.plan.time, playing: PLACE.plan.playing, rate: PLACE.plan.rate })
  });
  slot.frame.addEventListener('load', () => { if (document.activeElement === document.body) masterSlot().frame.focus(); });
  slot.frame.src = `/watch?v=${plan.id}&t=${Math.floor(clamp(plan.second, 0, plan.length > 5 ? plan.length - 5 : Infinity))}s`;
  let timer = null;
  slot.say = (text) => {
    said.textContent = text;
    said.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { said.hidden = true; }, 2500);
  };
  slot.drawWait = () => {
    const m = memberOf(slot);
    wait.draw(m, stageClock());
    slot.cover.classList.toggle('waiting', !!m?.hold);
  };
  slot.draw = () => {
    const m = memberOf(slot);
    const main = masterSlot() === slot;
    const muted = m ? m.muted : plan.muted;
    label.textContent = name();
    chip.draw(main || m ? linkState({ master: main, hold: m?.hold }) : { text: '読み込み中', fixed: true }, name());
    fix.hidden = main;
    adjust.draw();
    solo.draw(!!slot.tab && isSolo(slot.tab), name());
    mute.draw(muted, name());
    quiet.hidden = !muted;
    slot.drawWait();
  };
  grabSlot(slot, grab);
  return slot;
};

const isInside = (e, b) => e.clientX >= b.left && e.clientX < b.left + b.width && e.clientY >= b.top && e.clientY < b.top + b.height;

// つかんだ動画を置ける場所と、そこへ置いたときの並び
const placesFor = (slot) => {
  const { order } = stage;
  const { cols, lines } = gridOf(stage.slots.length);
  const last = (lines - 1) * cols;
  const swap = (list, j) => {
    const next = [...list];
    const i = next.indexOf(slot);
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  };
  const places = stageBoxes(order).map((box, j) => ({ box, order: swap(order, j) }));
  if (order.length < cols * lines) {
    const wide = [...order, ...Array(cols * lines - order.length).fill(null)];
    stageBoxes(wide).forEach((box, j) => { if (j >= last) places.push({ box, order: swap(wide, j) }); });
  } else if (order.includes(null)) {
    const others = order.filter((s) => s && s !== slot);
    if (others.length === last) places.push({ box: stageBoxes([...others, slot])[last], order: [...others, slot] });
  }
  return places;
};

const nearest = (places, e) => {
  const far = ({ box }) => Math.hypot(e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2);
  return places.reduce((a, b) => (far(b) < far(a) - 1 ? b : a));
};

// 置ける場所の中央に近づくほど、強く引き寄せる
const pullTo = (box, e) => {
  const at = { x: e.clientX, y: e.clientY };
  if (!box) return at;
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const far = Math.hypot(at.x - x, at.y - y) / (box.height * 0.4);
  return far < 1 ? { x: x + (at.x - x) * far ** 2, y: y + (at.y - y) * far ** 2 } : at;
};

const grabSlot = (slot, grab) => {
  const els = [slot.frame, slot.cover];
  let from = null;
  let places = null;
  let goal = null;
  const under = (e) => stage.slots.find((s) => s !== slot && isInside(e, s.box));
  const lift = () => {
    els.forEach((el) => el.classList.add('lifted'));
    places = stage.look === 'even' ? placesFor(slot) : null;
  };
  grab.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    from = { x: e.clientX, y: e.clientY };
    goal = null;
    grab.setPointerCapture(e.pointerId);
    stage.root.classList.add('holding');
  });
  grab.addEventListener('pointermove', (e) => {
    if (!from) return;
    wakeStage();
    if (!slot.cover.classList.contains('lifted')) {
      if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < 4) return;
      lift();
    }
    const to = places ? nearest(places, e) : under(e);
    // 半分の大きさにして、カーソルを中心に持つ
    const { x, y } = pullTo(to?.box, e);
    from.left = x - slot.box.width / 4;
    from.top = y - slot.box.height / 4;
    els.forEach((el) => { el.style.translate = `${from.left - slot.box.left}px ${from.top - slot.box.top}px`; });
    if (to === goal) return;
    goal = to;
    if (places) placeStage(true, to.order, slot);
    else stage.slots.forEach((s) => s.cover.classList.toggle('over', s === to));
  });
  grab.addEventListener('lostpointercapture', () => {
    if (!from) return;
    const { left, top } = from;
    const lifted = slot.cover.classList.contains('lifted');
    from = null;
    stage.root.classList.remove('holding');
    stage.slots.forEach((s) => s.cover.classList.remove('over'));
    els.forEach((el) => {
      el.style.translate = '';
      el.classList.remove('lifted');
    });
    if (!lifted) return;
    const now = slot.box;
    slot.box = { left, top, width: now.width / 2, height: now.height / 2 };
    if (places) stage.order = goal.order;
    else if (goal) {
      const main = masterSlot();
      if (goal === main || slot === main) {
        const next = goal === main ? slot : goal;
        if (next.tab) order(next.tab, 'master');
      } else {
        const a = stage.order.indexOf(slot);
        const b = stage.order.indexOf(goal);
        [stage.order[a], stage.order[b]] = [stage.order[b], stage.order[a]];
      }
    }
    placeStage(true);
    keepPlace();
  });
};

const openSheet = (open) => {
  stage.open = open;
  stage.sheet.hidden = !open;
  stage.outside.hidden = !open;
  stage.list.setAttribute('aria-expanded', String(open));
  stage.list.classList.toggle('on', open);
  drawStage();
  placeDock();
  wakeStage();
};

const hideToast = () => {
  clearTimeout(stage.undo);
  stage.toast.hidden = true;
  placeDock();
};

const showToast = (text, undo) => {
  const wait = () => {
    clearTimeout(stage.undo);
    stage.undo = setTimeout(() => (stage.toast.matches(':hover, :focus-within') ? wait() : hideToast()), UNDO_MS);
  };
  stage.toast.replaceChildren(h('span', {}, text), h('button', { class: 'button', type: 'button', onclick: () => {
    hideToast();
    undo();
  } }, '元に戻す'));
  stage.toast.hidden = false;
  placeDock();
  wait();
};

// 外した動画を開き直す。外したあとに並べ方が変わっていなければ、元の場所に入れる
const bringBack = ({ slot, was, order, small, cut, offsets }) => {
  const base = offsets.get(masterSlot().tab) ?? 0;
  const offset = clampOffset(was.offset - base);
  const plan = { ...slot.plan, vol: was.vol, pan: was.pan, muted: was.muted, master: false, offset, second: (stageClock() - slot.plan.start) / 1000 + offset };
  const back = makeSlot(plan, slot.index);
  const same = stage.order.length === cut.order.length && stage.order.every((s, i) => s === cut.order[i]);
  stage.root.insertBefore(back.frame, stage.slots[0].cover);
  stage.root.insertBefore(back.cover, stage.split);
  stage.slots.push(back);
  stage.gone = stage.gone.filter((id) => id !== plan.id);
  stage.order = same ? order.map((s) => (s === slot ? back : s)) : [...stage.order.filter(Boolean), back];
  if (stage.small === cut.small) stage.small = small;
  drawStage();
  placeStage(true);
  keepPlace();
};

const cutSlot = (slot) => {
  if (slot === masterSlot()) return;
  const { order, small } = stage;
  const was = { ...slot.plan, ...memberOf(slot) };
  const offsets = new Map([...sync.members].map(([tab, m]) => [tab, m.offset]));
  stage.gone.push(slot.plan.id);
  stage.slots = stage.slots.filter((s) => s !== slot);
  stage.order = stage.order.filter((s) => s && s !== slot);
  stage.small = Math.min(stage.small, mostSmall());
  slot.frame.remove();
  slot.cover.remove();
  sync.members.delete(slot.tab);
  drawStage();
  placeStage(true);
  keepPlace();
  showToast('リンクを外しました', () => bringBack({ slot, was, order, small, cut: { order: stage.order, small: stage.small }, offsets }));
};

const makeStageRow = (tab) => {
  const view = () => sync.members.get(tab)?.view;
  const captions = h('button', { class: 'icon', type: 'button', onclick: () => order(tab, 'captions', view()?.captions !== 'on') }, svgIcon(ICON_CAPTIONS));
  const quality = makeSelect((value) => order(tab, 'quality', value));
  const extra = {
    el: h('span', { class: 'extra' }, captions, quality.el),
    draw: (m, name) => {
      const v = m.view;
      const on = v?.captions === 'on';
      captions.disabled = !v || v.captions === 'none';
      captions.classList.toggle('on', on);
      captions.setAttribute('aria-pressed', String(on));
      nameButton(captions, captions.disabled ? `${name}に字幕はありません` : `${name}の字幕を${on ? '消す' : '出す'}`);
      quality.el.disabled = !v?.levels.length;
      quality.draw((v?.levels.length ? v.levels : ['auto']).map((x) => [x, x === 'auto' ? '画質：自動' : QUALITY[x]]), v?.level || 'auto', `${name}の画質`);
    }
  };
  return makeRow(tab, { cut: () => cutSlot(stage.slots.find((s) => s.tab === tab)), extra });
};

const live = () => sync.master && !sync.master.waiting && !sync.master.ad;

const makeSeek = () => {
  const thumb = h('span', { class: 'thumb' });
  const fill = h('span', { class: 'fill' });
  const clock = h('span', { class: 'clock' });
  let held = false;
  let goal = null;
  const range = () => {
    const m = memberOf(masterSlot());
    return m?.length ? { start: m.start, length: m.length * 1000 } : null;
  };
  const go = (time) => {
    const now = range();
    goal = null;
    if (!now || !live()) return;
    goal = { time: clamp(time, now.start, now.start + now.length - 3000), until: Date.now() + 1500 };
    draw();
  };
  const move = (e) => {
    const box = el.getBoundingClientRect();
    const now = range();
    if (now) go(now.start + clamp((e.clientX - box.left) / box.width, 0, 1) * now.length);
  };
  const el = h('span', {
    class: 'slider', role: 'slider', tabindex: '0', 'aria-label': '再生位置', 'aria-valuemin': '0',
    onpointerdown: (e) => {
      if (e.button) return;
      held = true;
      el.setPointerCapture(e.pointerId);
      stage.root.classList.add('holding');
      move(e);
    },
    onpointermove: (e) => { if (held) move(e); },
    onlostpointercapture: () => {
      held = false;
      stage.root.classList.remove('holding');
      if (goal) post('seek', { time: goal.time });
    },
    onkeydown: (e) => {
      const by = { ArrowLeft: -5000, ArrowRight: 5000 }[e.key];
      if (!by) return;
      e.preventDefault();
      go((goal && Date.now() < goal.until ? goal.time : stageClock()) + by);
      if (goal) post('seek', { time: goal.time });
    }
  }, fill, thumb);
  const draw = () => {
    const now = range();
    const time = goal && (held || Date.now() < goal.until) ? goal.time : stageClock();
    const part = now ? clamp((time - now.start) / now.length, 0, 1) * 100 : 0;
    thumb.style.left = `${part}%`;
    fill.style.left = '-6px';
    fill.style.width = `calc(${part}% + 6px)`;
    clock.textContent = secondClock(time);
    el.setAttribute('aria-valuemax', String(now ? Math.round(now.length / 1000) : 0));
    el.setAttribute('aria-valuenow', String(now ? Math.round((time - now.start) / 1000) : 0));
    el.setAttribute('aria-valuetext', clock.textContent);
  };
  clock.title = 'この場面が配信された時刻';
  return { el: h('span', { class: 'seek' }, clock, el), draw };
};

const makeSplit = () => {
  const resize = (small) => {
    stage.small = clamp(small, 0.12, mostSmall());
    placeStage();
  };
  const smallAt = (x) => {
    const main = window.innerHeight * RATIO;
    return x < main ? window.innerWidth / x - 1 : 1 - (2 * x - window.innerWidth) / main;
  };
  let on = false;
  let off = 0;
  return h('div', {
    class: 'split', role: 'separator', 'aria-orientation': 'vertical', 'aria-label': 'マスターの大きさ', tabindex: '0', title: 'つかんで、マスターの大きさを変える',
    onpointerdown: (e) => {
      if (e.button) return;
      on = true;
      off = e.clientX - parseFloat(e.currentTarget.style.left);
      e.currentTarget.setPointerCapture(e.pointerId);
      stage.root.classList.add('holding');
    },
    onpointermove: (e) => {
      if (!on) return;
      wakeStage();
      resize(smallAt(Math.max(1, e.clientX - off)));
    },
    onlostpointercapture: () => {
      on = false;
      stage.root.classList.remove('holding');
    },
    ondblclick: () => {
      stage.small = Math.min(mostSmall(), stage.slots.length === 2 ? 1 / 3 : 1);
      placeStage(true);
    },
    onkeydown: (e) => {
      const by = { ArrowLeft: -0.02, ArrowRight: 0.02 }[e.key];
      if (!by) return;
      e.preventDefault();
      resize(1 / (1 / (1 + Math.min(stage.small, mostSmall())) + by) - 1);
    }
  });
};

const setLook = (look) => {
  // 選ばれている「同じ大きさ」をもう一度押すと、空けた場所を詰める
  if (look === 'even' && stage.look === 'even') stage.order = stage.order.filter(Boolean);
  stage.look = look;
  stage.drawDock();
  placeStage(true);
  keepPlace();
};

// 元のタブとの行き来。戻し方によらず、あとから使ったほうの場面を、もう片方が引き継ぐ
const home = { channel: null, state: null, members: new Map(), used: 0, sent: 0, left: false, playing: false, shown: '', reply: () => {} };

const isGoing = (state) => !!state && (state.playing || state.ad);
const isReady = () => !!sync.master && !sync.master.waiting;

const tellHome = (type, data = {}) => {
  home.sent = Date.now();
  home.channel.postMessage({ type, from: TAB, ...data });
};

const sendScene = (playing, more = {}) => {
  const panes = stage.slots.map((s) => ({ ...s.plan, ...memberOf(s) }));
  tellHome('back', {
    key: PLACE.key, master: masterSlot().plan.id, time: stageClock(), playing, rate: sync.master?.rate || PLACE.plan.rate, gone: [], ...more,
    panes: panes.map((m) => ({ id: m.id, offset: m.offset ?? 0, vol: m.vol ?? 1, pan: m.pan ?? 0, muted: m.muted === true }))
  });
};

const takeHome = () => {
  const { state } = home;
  const main = stage.slots.find((s) => s.plan.id === state.id);
  if (!main?.tab) return;
  const change = main !== masterSlot();
  stage.used = Date.now();
  if (change) order(main.tab, 'master');
  setTimeout(() => {
    if (masterSlot() !== main) return;
    home.members.forEach((m) => {
      const slot = stage.slots.find((s) => s.plan.id === m.id);
      const mine = slot && memberOf(slot);
      if (!mine) return;
      if (slot !== main && mine.offset !== m.offset) order(slot.tab, 'offset', m.offset);
      if (mine.vol !== m.vol || mine.pan !== m.pan) order(slot.tab, 'sound', { vol: m.vol, pan: m.pan });
      if (mine.muted !== m.muted) order(slot.tab, 'mute', m.muted);
    });
    post('rate', { rate: state.rate });
    post('seek', { time: state.time + (state.playing ? (Date.now() - state.at) * state.rate : 0) });
  }, change ? 500 : 0);
};

const isHomeNewer = () => !!home.state && (isGoing(home.state) || home.used > stage.used);

const hearHome = ({ data }) => {
  if (!data || data.from === TAB) return;
  const quiet = Date.now() - home.sent < 2500;
  if (data.type === 'home' && data.key === PLACE.key) home.reply();
  if (data.type === 'left') home.members.delete(data.from);
  if (data.type === 'bye') {
    home.members.clear();
    home.state = null;
  }
  if (data.type === 'look' && isReady() && !isHomeNewer()) sendScene(false);
  const member = data.type === 'member' && readMember(data);
  if (member) {
    const old = home.members.get(member.tab);
    home.members.set(member.tab, member);
    const same = old && old.id === member.id && old.master === member.master;
    if (same && !quiet && ['offset', 'vol', 'pan', 'muted'].some((k) => old[k] !== member[k])) home.used = Date.now();
  }
  const state = data.type === 'state' && readState(data);
  if (!state || !stage.slots.some((s) => s.plan.id === state.id)) return;
  const old = home.state;
  home.state = state;
  const moved = old && old.id === state.id && Math.abs(old.time - state.time) > 500;
  if (isGoing(state) || isGoing(old) || (moved && !quiet)) home.used = Date.now();
  // 元のタブで再生が押されたら、こちらの場面を渡して止まる
  if (isGoing(state) && !isGoing(old) && isReady() && stagePlaying()) {
    sendScene(true);
    post('pause');
  }
};

const watchUse = () => {
  if (!isReady()) return;
  const playing = stagePlaying();
  const parts = stage.slots.map((s) => memberOf(s)).map((m) => m && [m.id, m.offset, m.vol, m.pan, m.muted, m.master]);
  const shown = JSON.stringify([parts, sync.master.rate, playing ? 0 : Math.round(sync.master.time / 500)]);
  const newer = isHomeNewer();
  if (playing || shown !== home.shown) stage.used = Date.now();
  if (playing && !home.playing) {
    if (newer) takeHome();
    if (isGoing(home.state)) tellHome('pause');
  }
  home.playing = playing;
  home.shown = shown;
};

const startHome = () => {
  home.channel = new BroadcastChannel('arcsync-sync');
  home.channel.onmessage = hearHome;
  home.channel.postMessage({ type: 'ask', from: TAB });
  stage.used = Date.now();
  setInterval(watchUse, 250);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && isReady() && isHomeNewer() && !isGoing(home.state) && !stagePlaying()) takeHome();
  });
  window.addEventListener('pagehide', () => {
    keepPlace();
    if (!home.left && isReady() && !isHomeNewer()) sendScene(false, { gone: stage.gone });
  });
};

const goBack = () => {
  if (home.left) return;
  const main = masterSlot().plan;
  const second = Math.max(0, Math.floor((stageClock() - main.start) / 1000));
  home.left = true;
  const timer = setTimeout(() => { location.href = `/watch?v=${main.id}&t=${second}s`; }, 1200);
  home.reply = () => {
    clearTimeout(timer);
    window.close();
    // アドレスから開いたタブは閉じられないことがあるので、そのときは止めて残す
    setTimeout(() => {
      home.left = false;
      post('pause');
    }, 500);
  };
  // 元のタブのほうをあとで使っていたら、その場面を残して閉じるだけにする
  if (!stagePlaying() && isHomeNewer()) tellHome('keep', { key: PLACE.key });
  else sendScene(stagePlaying(), { gone: stage.gone });
};

const makeDock = () => {
  const play = makeIconSwitch(() => { if (live()) post(stagePlaying() ? 'pause' : 'play'); }, [ICON_PLAY, ICON_PAUSE]);
  const seek = makeSeek();
  const given = () => memberOf(masterSlot())?.view?.rates || [];
  const rate = makeRate(() => sync.master?.rate || PLACE.plan.rate, (value) => { if (live()) post('rate', { rate: value }); }, () => Math.max(2, ...given()));
  const looks = makeSegments('並べ方', [['even', '同じ大きさ'], ['big', 'マスターを大きく']], setLook);
  const full = makeIconSwitch(toggleFull, [ICON_FULL, ICON_SHRINK]);
  stage.list = h('button', { class: 'button bare', type: 'button', title: '音量、左右、補正、画質、字幕を動画ごとに変える', onclick: () => openSheet(!stage.open) }, '動画ごとの設定');
  stage.sheet = h('div', { class: 'synclist sheet', hidden: true });
  // 設定の外側を押したら、しまうだけにする。下の動画までは押さない
  stage.outside = h('div', { class: 'outside', hidden: true, onclick: () => openSheet(false) });
  stage.dock = h('div', { class: 'dock' }, play.el, seek.el, rate.el, stage.list, looks.el, full.el,
    h('button', { class: 'button bare', type: 'button', onclick: goBack }, '元のタブに戻す'));
  stage.drawDock = () => {
    play.el.disabled = !live();
    rate.el.inert = !live();
    play.draw(stagePlaying(), stagePlaying() ? '全部を一時停止' : '全部を再生');
    seek.draw();
    rate.draw();
    looks.draw(stage.look);
    full.draw(!!document.fullscreenElement, document.fullscreenElement ? '全画面をやめる（F）' : '全画面にする（F）');
  };
};

const drawStage = () => {
  sync.members.forEach((m) => {
    if (slotOf(m)) return;
    const slot = stage.slots.find((s) => s.plan.id === m.id && !sync.members.has(s.tab));
    if (slot) slot.tab = m.tab;
  });
  stage.slots.forEach((s) => s.draw());
  if (stage.open) drawRows(stage.sheet, stage.rows, stage.slots.filter(memberOf).map((s) => s.tab), makeStageRow);
  stage.drawDock();
  const main = masterSlot();
  if (stage.main === main) return;
  const moved = !!stage.main;
  stage.main = main;
  placeStage(moved);
};

// まだ一度も入っていない動画は、開くときに渡した値を使う
const keepPlace = () => {
  if (!sync.master || sync.master.waiting || !stage.slots.every((s) => memberOf(s) || !s.tab)) return;
  const time = Math.round(stageClock());
  const { plan } = PLACE;
  const panes = stage.order.filter(Boolean).map((s) => {
    const m = memberOf(s) || s.plan;
    return { ...s.plan, offset: m.offset, vol: m.vol, pan: m.pan, muted: m.muted, master: s === masterSlot(), second: (time - s.plan.start) / 1000 + m.offset };
  });
  keepPlan({ ...plan, time, playing: stagePlaying(), rate: sync.master.rate, panes, gone: stage.gone, look: stage.look, small: stage.small, empty: stage.order.flatMap((s, i) => (s ? [] : [i])) });
};

const readOrder = (empty) => {
  const order = [...stage.slots];
  const { cols, lines } = gridOf(order.length);
  if (!Array.isArray(empty) || !empty.length || order.length + empty.length !== cols * lines) return order;
  empty.forEach((i) => order.splice(i, 0, null));
  return order;
};

const isPlan = (plan) => Number.isFinite(plan.time) && plan.rate > 0 && Array.isArray(plan.panes) && plan.panes.length > 0
  && plan.panes.every((p) => isVideoId(p.id) && [p.start, p.second, p.offset, p.vol, p.pan].every(Number.isFinite));

const startStage = () => {
  const { plan } = PLACE;
  if (!isPlan(plan)) {
    document.querySelector('#arcsync-blank')?.remove();
    return;
  }
  keepPlan(plan);
  document.title = 'POV Link - 並べて見る';
  document.head.append(h('style', {}, SYNC_CSS + STAGE_CSS));
  stage.slots = plan.panes.map(makeSlot);
  stage.order = readOrder(plan.empty);
  stage.split = makeSplit();
  stage.hint = h('div', { class: 'hint', hidden: true });
  stage.toast = h('div', { class: 'toast', role: 'status', hidden: true });
  makeDock();
  if (Array.isArray(plan.gone)) stage.gone = plan.gone.filter(isVideoId);
  if (stage.slots.length > 2) stage.small = mostSmall();
  stage.root = h('div', { id: 'arcsync-stage', class: 'root' }, stage.hint, stage.slots.map((s) => s.frame), stage.slots.map((s) => s.cover), stage.split, stage.outside, stage.sheet, stage.dock, stage.toast);
  sync.onChange = drawStage;
  document.body.replaceChildren(stage.root);
  drawStage();
  if (Number.isFinite(plan.small)) stage.small = clamp(plan.small, 0.12, mostSmall());
  stage.look = ['even', 'big'].includes(plan.look) ? plan.look : stage.slots.length === 4 ? 'even' : 'big';
  drawStage();
  placeStage();
  document.querySelector('#arcsync-blank')?.remove();
  channel.addEventListener('message', ({ data }) => {
    if (data?.type === 'note') stage.slots.find((s) => s.tab === data.from)?.say(String(data.text || ''));
  });
  document.addEventListener('arcsync-near', (e) => wakeStage(stage.slots.find((s) => s.index === e.detail)));
  document.addEventListener('arcsync-full', toggleFull);
  document.addEventListener('pointermove', (e) => {
    const on = (el) => e.target instanceof Node && el.contains(e.target);
    if (on(stage.dock) || on(stage.sheet) || on(stage.toast)) wakeStage(null);
    else wakeStage(stage.slots.find((s) => on(s.cover)) || stage.slots.find((s) => isInside(e, s.box)) || null);
  });
  document.addEventListener('focusin', () => wakeStage());
  // キーの操作がいつも動画に届くように、押し終わったらマスターの枠へ戻す
  document.addEventListener('click', (e) => { if (e.detail && !e.target.closest('select')) masterSlot().frame.focus(); });
  document.addEventListener('change', (e) => { if (e.target.matches('select')) masterSlot().frame.focus(); });
  const isPicking = () => CSS.supports('selector(:open)') && !!stage.sheet.querySelector('select:open');
  const escape = () => { if (stage.open) openSheet(false); };
  document.addEventListener('arcsync-escape', escape);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !isPicking()) escape();
    if (!e.repeat && e.key.toLowerCase() === 'f' && !e.ctrlKey && !e.altKey && !e.metaKey && !e.target.matches('select')) toggleFull();
  });
  document.addEventListener('fullscreenchange', () => {
    stage.drawDock();
    placeStage();
  });
  window.addEventListener('resize', () => placeStage());
  startHome();
  setInterval(keepPlace, 5000);
  setInterval(() => {
    stage.drawDock();
    stage.slots.forEach((s) => s.drawWait());
  }, 250);
  wakeStage(null);
};

const openStage = () => {
  const list = memberList();
  const v = video();
  const m = sync.master;
  const master = sync.role === 'master';
  if (list.length < 2) return;
  if (master ? !v : m.waiting || m.ad) {
    sync.onMessage('広告が終わってから押してください');
    return;
  }
  const time = master ? sync.start + v.currentTime * 1000 : masterClock();
  const plan = {
    key: Math.random().toString(36).slice(2), time: Math.round(time), playing: master ? !v.paused : m.playing, rate: master ? v.playbackRate : m.rate,
    panes: list.map((x) => ({ id: x.id, name: x.name, icon: x.icon, start: x.start, length: x.length, second: (time - x.start) / 1000 + x.offset, offset: x.offset, vol: x.vol, pan: x.pan, muted: x.muted, master: x.master }))
  };
  if (!window.open(stageUrl(plan), '_blank')) {
    sync.onMessage('新しいタブを開けません');
    return;
  }
  if (master) run(true);
  else post('pause');
};

const comeBack = (data) => {
  if (Array.isArray(data.gone) && data.gone.includes(sync.id)) {
    setTimeout(() => leaveSync(), 400);
    return;
  }
  const mine = Array.isArray(data.panes) && data.panes.find((p) => p?.id === sync.id);
  if (sync.role === 'free' || !mine || !Number.isFinite(data.time)) return;
  post('home', { key: data.key });
  if (data.master === sync.id) takeOver(true);
  if (mine.vol !== sound.vol || mine.pan !== sound.pan) setSound({ vol: mine.vol, pan: mine.pan });
  control('mute', mine.muted ? 1 : 0);
  setTimeout(() => {
    if (sync.id !== mine.id) return;
    if (!Number.isFinite(mine.offset)) return;
    // 替えたマスターのタブが閉じられていたら、今のマスターからの補正に直す
    const main = data.panes.find((p) => p?.id === sync.master?.id);
    const offset = clampOffset(mine.offset - (Number.isFinite(main?.offset) ? main.offset : 0));
    if (sync.role === 'follow' && offset !== sync.offset) changeOffset(offset);
    if (sync.role !== 'master') return;
    const to = Math.max(0, (data.time - sync.start) / 1000 + mine.offset);
    if (data.playing || Math.abs(to - (video()?.currentTime ?? -9)) > 0.05) control('seek', to);
    if (data.rate > 0) control('rate', data.rate);
    run(data.playing !== true);
  }, 400);
};
