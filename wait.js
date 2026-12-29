// 時間外の動画にかぶせる、薄暗い表示。今の時刻と間違えないように、時計の時刻は出さず、マスターがあとどれだけ進むと始まるかで知らせる
const leftText = (seconds) => {
  const all = Math.max(0, Math.ceil(seconds));
  const days = Math.floor(all / 86400);
  const [hours, minutes, rest] = [Math.floor(all / 3600) % 24, Math.floor(all / 60) % 60, all % 60];
  const two = (n) => String(n).padStart(2, '0');
  if (days) return `${days}日と${hours}時間`;
  return hours ? `${hours}:${two(minutes)}:${two(rest)}` : `${minutes}:${two(rest)}`;
};

const makeWait = (leave) => {
  const main = h('span', { class: 'waitmain' });
  const more = h('span', { class: 'waitmore' });
  const button = h('button', { class: 'button', type: 'button', onclick: leave }, LEAVE_TEXT);
  const el = h('div', { class: 'wait', hidden: true }, main, more, button);
  const draw = (m, clock) => {
    el.hidden = !m?.hold;
    if (el.hidden) return;
    const early = m.hold === 'early';
    main.textContent = early ? 'マスターの今の場面では、まだ配信前です' : '配信が終わっています';
    more.hidden = !early;
    if (early) more.textContent = `あと ${leftText((m.start - clock) / 1000 - m.offset)} 進むと始まります`;
  };
  return { el, draw };
};

const waitBox = makeHost('arcsync-wait');
waitBox.root.classList.add('waitroot');
shield(waitBox.shadow);
const pageWait = makeWait(() => leaveSync());
waitBox.root.append(pageWait.el);
let waitTimer = null;

const drawWait = () => {
  const own = sync.role === 'follow' && sync.hold && !sync.master.waiting && !isAd() ? sync.members.get(TAB) : null;
  const player = own && document.querySelector('#movie_player');
  if (!player) {
    clearInterval(waitTimer);
    waitTimer = null;
    waitBox.el.remove();
    return;
  }
  pageWait.draw(own, masterClock());
  if (waitBox.el.parentNode !== player) player.append(waitBox.el);
  waitTimer ??= setInterval(drawWait, 250);
};
