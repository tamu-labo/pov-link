const isVideoId = (id) => typeof id === 'string' && /^[\w-]{11}$/.test(id);

const cleanIcon = (url) => (/^https:\/\/[\w.-]+\.(ggpht|googleusercontent)\.com\//.test(url) ? url : '');

const QUALITY = {
  highres: '4320p', hd2880: '2880p', hd2160: '2160p', hd1440: '1440p', hd1080: '1080p', hd720: '720p', large: '480p', medium: '360p', small: '240p', tiny: '144p', auto: '自動'
};

const OFFSET_KEY = 'syncOffsets';
const BEAT_MS = 5000;
const LOST_MS = 90000;
const SLEPT_MS = 70000;
const TAB = Math.random().toString(36).slice(2);

const sync = {
  role: 'free',
  id: '',
  start: 0,
  since: 0,
  master: null,
  offset: 0,
  offsets: [],
  name: '',
  title: '',
  icon: '',
  joined: 0,
  told: '',
  members: new Map(),
  hold: '',
  ad: false,
  lead: 0,
  jumped: 0,
  ordered: 0,
  asked: 0,
  hand: 0,
  held: false,
  adAt: 0,
  seeking: null,
  beat: 0,
  ticked: Date.now(),
  settling: null,
  opening: null,
  recheck: null,
  frozen: 0,
  wasPlaying: false,
  last: null,
  swapped: null,
  late: null,
  view: null,
  length: 0,
  onChange: () => {},
  onMessage: () => {}
};

const channel = new BroadcastChannel(PLACE.key ? `arcsync-stage-${PLACE.key}` : 'arcsync-sync');
const media = () => document.querySelector('#movie_player video');
const isAd = () => !!document.querySelector('#movie_player.ad-showing');
const video = () => (isAd() ? null : media());
const control = (...words) => send('arcsync-player', words.join(' '));
const run = (paused) => {
  sync.ordered = Date.now();
  control(paused ? 'pause' : 'play');
};
const post = (type, data = {}) => channel.postMessage({ type, from: TAB, ...data });

const readState = (m) => {
  const ok = m && isVideoId(m.id) && [m.time, m.at, m.rate, m.since].every(Number.isFinite) && m.rate > 0;
  return ok ? { from: String(m.from), id: m.id, time: m.time, at: m.at, rate: m.rate, since: m.since, playing: m.playing === true, fine: m.fine === true, ad: m.ad === true, seen: Date.now() } : null;
};

const readView = (v) => (v && Array.isArray(v.levels) ? {
  levels: v.levels.filter((x) => QUALITY[x]), rates: Array.isArray(v.rates) ? v.rates.filter((x) => x > 0 && x <= 16) : [], level: QUALITY[v.level] ? v.level : 'auto', captions: ['on', 'off'].includes(v.captions) ? v.captions : 'none'
} : null);

const readMember = (m) => {
  const ok = m && isVideoId(m.id) && Number.isFinite(m.offset) && Number.isFinite(m.joined) && Number.isFinite(m.start);
  return ok ? {
    tab: String(m.from), id: m.id, name: String(m.name || '').slice(0, 100), title: String(m.title || '').slice(0, 200), icon: cleanIcon(m.icon), offset: clampOffset(m.offset), joined: m.joined, start: m.start,
    vol: Number.isFinite(m.vol) ? clamp(m.vol, 0, MAX_VOL) : 1, pan: Number.isFinite(m.pan) ? clamp(m.pan, -1, 1) : 0,
    master: m.master === true, muted: m.muted === true, hold: ['early', 'late'].includes(m.hold) ? m.hold : '', view: readView(m.view), length: m.length > 0 ? m.length : 0, seen: Date.now(), edited: 0
  } : null;
};

const isNewer = (a, b) => a.since > b.since || (a.since === b.since && a.from > b.from);

const isFrozen = () => Date.now() - sync.frozen < 2000;

const isMoving = (v) => !v.paused && !v.seeking && !v.ended && v.readyState > 2;

const wantsPlay = () => {
  const v = video();
  if (isFrozen()) return sync.wasPlaying;
  return v ? !v.paused && !v.ended : isAd() && !!sync.last?.playing;
};

const noteLast = () => {
  const v = video();
  if (v && v.readyState) sync.last = { id: sync.id, time: sync.start + v.currentTime * 1000, at: Date.now(), rate: v.playbackRate, playing: !v.paused && !v.ended };
};

// マスターの広告中は、広告が始まった場面で全部が止まって待つ
const stopLast = () => {
  const { last } = sync;
  if (last.playing && last.at) last.time += (Date.now() - last.at) * last.rate;
  last.at = 0;
};

const tellState = (fine = false) => {
  const v = video();
  if (sync.role !== 'master' || isFrozen()) return;
  const wait = isAd() && sync.last?.id === sync.id;
  if (!wait && !v?.readyState) return;
  sync.beat = Date.now();
  if (wait) stopLast();
  else noteLast();
  const { time, rate } = sync.last;
  post('state', { id: sync.id, time, at: Date.now(), rate, playing: !wait && isMoving(v), since: sync.since, fine: fine && !wait, ad: wait });
};

const tellMember = (force = false) => {
  const v = media();
  if (sync.role === 'free' || !v) return;
  const data = {
    id: sync.id, name: sync.name, title: sync.title, icon: sync.icon, offset: sync.offset, joined: sync.joined, start: sync.start,
    vol: sound.vol, pan: sound.pan, master: sync.role === 'master', muted: v.muted, hold: sync.hold, view: sync.view, length: sync.length
  };
  const json = JSON.stringify(data);
  if (!force && json === sync.told) return;
  sync.told = json;
  sync.members.set(TAB, readMember({ ...data, from: TAB }));
  post('member', data);
  sync.onChange();
};

const memberList = () => [...sync.members.values()].sort((a, b) => a.joined - b.joined || (a.tab < b.tab ? -1 : 1));

const masterClock = () => {
  const m = sync.master;
  return m.time + (m.playing ? (Date.now() - m.at) * m.rate : 0);
};

const wantedPosition = () => (masterClock() - sync.start) / 1000 + sync.offset;

// 配信が始まる前なら early、終わったあとなら late、配信中なら空
const sideOf = (position, v) => {
  if (position < 0) return 'early';
  return position < v.duration - 2 * Math.max(1, v.playbackRate) ? '' : 'late';
};

const seek = (to) => {
  sync.jumped = Date.now();
  control('seek', Math.max(0, to));
};

const stopSettling = () => {
  clearTimeout(sync.settling);
  clearTimeout(sync.opening);
  sync.settling = null;
};

const LONGEST_MS = 2 ** 31 - 1;

const settle = (tries = 5, waits = 40, sought = false) => {
  stopSettling();
  const v = video();
  if (sync.role !== 'follow' || !v || sync.master.waiting) return;
  const again = (...args) => { sync.settling = setTimeout(() => settle(...args), 400); };
  const m = sync.master;
  if (!v.readyState) {
    if (waits) again(tries, waits - 1, sought);
    return;
  }
  const to = wantedPosition();
  sync.hold = sideOf(to, v);
  tellMember();
  if (sync.hold) {
    if (!v.paused) run(true);
    if (sync.hold === 'late') return;
    if (v.currentTime > 0.5) seek(0);
    if (m.playing) sync.opening = setTimeout(settle, Math.min(LONGEST_MS, (-to * 1000) / m.rate));
    return;
  }
  if (Math.abs(v.playbackRate - m.rate) > 0.001) control('rate', m.rate);
  if (v.seeking || (m.playing && !v.paused && v.readyState < 3)) {
    if (waits) again(tries, waits - 1, sought);
    return;
  }
  const late = to - v.currentTime;
  if (!m.playing) {
    if (!v.paused) run(true);
    if (Math.abs(late) > 0.05) seek(to);
    return;
  }
  if (v.paused) {
    if (Math.abs(late) > 0.08) seek(to + sync.lead);
    run(false);
    if (tries) again(tries - 1, waits, true);
    return;
  }
  if (sought) sync.lead = Math.min(1.5, Math.max(0, sync.lead + late));
  if (Math.abs(late) <= 0.08 || !tries) return;
  seek(to + sync.lead);
  again(tries - 1, waits, true);
};

const checkDrift = () => {
  const v = video();
  if (sync.role !== 'follow' || !v || sync.master.waiting || sync.settling || Date.now() - sync.asked < 1000) return;
  const to = wantedPosition();
  if (sideOf(to, v) !== sync.hold || (!sync.hold && (Math.abs(to - v.currentTime) > 0.3 || v.paused === sync.master.playing))) settle();
};

const pairKey = (master, id) => `${master}>${id}`;

// どちらがマスターだったかに関係なく、いちばん新しい補正を使う
const knownOffset = (master, id) => {
  const pair = sync.offsets.findLast(([key]) => key === pairKey(master, id) || key === pairKey(id, master));
  if (!pair) return null;
  return pair[0] === pairKey(master, id) ? pair[1] : -pair[1];
};

const savedOffset = (master, id) => {
  const direct = knownOffset(master, id);
  if (direct !== null) return direct;
  const shared = sync.offsets.flatMap(([key]) => key.split('>')).findLast((x) => knownOffset(x, id) !== null && knownOffset(x, master) !== null);
  return shared ? knownOffset(shared, id) - knownOffset(shared, master) : 0;
};

const setOffset = (value) => {
  sync.offset = clampOffset(value);
  control('offset', sync.offset);
};

const saveOffset = (master, id, value) => navigator.locks.request('arcsync-offsets', async () => {
  const saved = await chrome.storage.local.get(OFFSET_KEY);
  keepOffsets(saved[OFFSET_KEY]);
  const others = sync.offsets.filter(([key]) => key !== pairKey(master, id) && key !== pairKey(id, master));
  sync.offsets = [...others, [pairKey(master, id), value]].slice(-200);
  await chrome.storage.local.set({ [OFFSET_KEY]: sync.offsets });
}).catch(() => {});

const changeOffset = (value) => {
  if (sync.role !== 'follow') return;
  setOffset(value);
  if (sync.master.id) saveOffset(sync.master.id, sync.id, sync.offset);
  stopSettling();
  sync.settling = setTimeout(settle, 250);
  tellMember();
};

const nextMaster = () => memberList().find((m) => !m.master && !m.hold);

// 待っている動画のうち、いちばん早く始まるもの
const nextOpening = () => memberList().filter((m) => m.hold === 'early').reduce((a, b) => (a && a.start - a.offset * 1000 <= b.start - b.offset * 1000 ? a : b), null);

const leaveSync = (all = false) => {
  if (sync.role === 'free') return;
  const next = sync.role === 'master' && !all && nextMaster();
  if (next) post('handover', { to: next.tab, playing: wantsPlay() });
  else post(sync.role === 'master' ? 'bye' : 'left');
  stopSettling();
  clearTimeout(sync.recheck);
  clearTimeout(sync.seeking);
  if (sync.role === 'master') sync.members.clear();
  else sync.members.delete(TAB);
  sync.told = '';
  sync.role = 'free';
  sync.hold = '';
  setOffset(0);
  sync.onChange();
};

const becomeMaster = () => {
  sync.role = 'master';
  sync.since = Date.now();
  sync.joined = sync.since;
  sync.master = null;
  sync.members.clear();
  tellState();
  tellMember();
};

const joinMaster = (given) => {
  const v = video();
  if (!sync.master || !v) return false;
  if (given == null && !v.readyState) {
    sync.onMessage('動画を読み込んでいます');
    return false;
  }
  setOffset(given ?? savedOffset(sync.master.id, sync.id));
  sync.role = 'follow';
  sync.hold = '';
  sync.joined = Date.now();
  tellMember();
  settle();
  return true;
};

const takeOver = (force = false) => {
  if (sync.role !== 'follow' || (sync.hold && !force)) return;
  const shift = sync.offset;
  const was = `${sync.master.from}:${sync.master.since}`;
  const resume = sync.master.ad;
  if (isAd() && !sync.master.waiting) sync.last = { id: sync.id, time: sync.start + wantedPosition() * 1000, at: Date.now(), rate: sync.master.rate, playing: sync.master.playing || resume };
  stopSettling();
  sync.role = 'master';
  sync.since = Date.now();
  sync.members.forEach((m) => { m.edited = 0; });
  sync.swapped = { from: TAB, since: sync.since, was, before: shift };
  sync.master = null;
  sync.hold = '';
  setOffset(0);
  post('swap', { shift, was, since: sync.since });
  tellState();
  tellMember();
  if (resume && video()?.paused) run(false);
};

// 2つの動画が同時にマスターになろうとしたら、あとのほうに決め、補正は入れ替わる前の値から計算し直す
const giveOver = ({ from, shift, was, since }) => {
  const rival = sync.swapped?.was === was ? sync.swapped : null;
  if (rival && !isNewer({ from, since }, rival)) return;
  sync.members.forEach((m) => { m.edited = 0; });
  const before = rival ? rival.before : sync.role === 'follow' ? sync.offset : 0;
  sync.swapped = { from, since, was, before };
  const member = sync.members.get(from);
  if (member) Object.assign(member, { master: true, offset: 0 });
  if (sync.role === 'free') {
    if (PLACE.kind === 'stage' && sync.master) Object.assign(sync.master, { from, since });
    sync.onChange();
    return;
  }
  clearTimeout(sync.recheck);
  setOffset(before - shift);
  sync.role = 'follow';
  sync.hold = '';
  sync.master = { from, id: member?.id || '', time: 0, at: Date.now(), rate: 1, since, playing: false, fine: false, seen: Date.now(), waiting: true };
};

// マスターの配信が先に終わったら、まだ続いている動画に渡す。なければ、次に始まる動画の頭へ飛ぶ
const passOn = () => {
  const next = nextMaster() || nextOpening();
  if (next) post('pass', { to: next.tab });
};

const inherit = (playing, early = false) => {
  takeOver(early && sync.hold === 'early');
  if (sync.role === 'master' && playing && video()?.paused) run(false);
};

const act = (action, value) => {
  if (action === 'sound') setSound(value);
  if (action === 'offset' && Number.isFinite(value)) changeOffset(value);
  if (action === 'master') takeOver();
  if (action === 'mute') control('mute', value ? 1 : 0);
  if (action === 'quality' && QUALITY[value]) control('quality', value);
  if (action === 'captions') control('captions', value ? 1 : 0);
  if (action === 'leave' && sync.role === 'follow') leaveSync();
  if (action === 'end' && sync.role === 'master') leaveSync(true);
};

const order = (tab, action, value) => {
  const member = sync.members.get(tab);
  if (member && action === 'offset') Object.assign(member, { offset: clampOffset(value), edited: Date.now() });
  if (member && action === 'mute') Object.assign(member, { muted: value === true, edited: Date.now() });
  if (member && action === 'sound') Object.assign(member, { ...value, edited: Date.now() });
  if (member?.view && action === 'quality') Object.assign(member, { view: { ...member.view, level: value }, edited: Date.now() });
  if (member?.view && action === 'captions') Object.assign(member, { view: { ...member.view, captions: value ? 'on' : 'off' }, edited: Date.now() });
  if (tab === TAB) act(action, value);
  else if (member) post('do', { to: tab, action, value });
  sync.onChange();
};

const isSolo = (tab) => sync.members.size > 1 && [...sync.members.values()].every((m) => m.muted === (m.tab !== tab));

const soloTab = (tab) => {
  const all = isSolo(tab);
  sync.members.forEach((m) => order(m.tab, 'mute', !all && m.tab !== tab));
};

const loseMaster = () => {
  sync.master = null;
  [...sync.members.keys()].forEach((tab) => { if (tab !== TAB) sync.members.delete(tab); });
  if (sync.role === 'follow') leaveSync();
  else sync.onChange();
};

channel.onmessage = ({ data }) => {
  if (!data || data.from === TAB) return;
  if (data.type === 'ask') {
    tellState();
    tellMember(true);
  }
  if (data.type === 'do' && data.to === TAB) act(data.action, data.value);
  if (data.type === 'swap' && [data.shift, data.since].every(Number.isFinite)) giveOver(data);
  if (data.type === 'left' && sync.members.delete(data.from)) sync.onChange();
  const member = data.type === 'member' && readMember(data);
  if (member) {
    const old = sync.members.get(member.tab);
    if (old && Date.now() - old.edited < 600) {
      // 動かしている途中は手元の値を見せ、落ち着いたら本当の値を聞き直す
      clearTimeout(sync.late);
      sync.late = setTimeout(() => post('ask'), 700);
      Object.assign(member, { offset: old.offset, vol: old.vol, pan: old.pan, muted: old.muted, view: old.view, edited: old.edited });
    }
    sync.members.set(member.tab, member);
    if (member.master && sync.master?.from === member.tab) sync.master.seen = Date.now();
    sync.onChange();
  }
  if (data.type === 'handover') {
    sync.members.delete(data.from);
    if (sync.master?.from === data.from) sync.master.seen = Date.now();
    if (data.to === TAB) inherit(data.playing === true);
    sync.onChange();
  }
  if (data.type === 'pass' && data.to === TAB) inherit(true, true);
  if (data.type === 'back') comeBack(data);
  if (data.type === 'keep' && sync.role !== 'free') post('home', { key: data.key });
  if (data.type === 'bye' && sync.master?.from === data.from) loseMaster();
  if (data.type === 'play' && sync.role === 'master') control('play');
  if (data.type === 'pause' && sync.role === 'master') control('pause');
  if (data.type === 'seek' && sync.role === 'master' && Number.isFinite(data.time)) seekAll(data);
  if (data.type === 'rate' && sync.role === 'master' && data.rate > 0) control('rate', data.rate);
  if (data.type === 'noseek' && data.to === TAB && sync.role === 'follow') {
    sync.onMessage(data.ad ? 'マスターが広告中です' : 'マスターの配信時間の外です');
    settle();
  }
  const state = data.type === 'state' && readState(data);
  if (!state) return;
  if (sync.role === 'master') {
    if (isNewer({ from: TAB, since: sync.since }, state)) {
      tellState();
      return;
    }
    leaveSync(true);
  }
  if (sync.master && sync.master.from !== state.from) {
    if (!isNewer(state, sync.master)) return;
    loseMaster();
  }
  const old = sync.master;
  sync.master = state;
  if (!old || old.waiting) sync.onChange();
  if (sync.role !== 'follow') return;
  if (old?.waiting) tellMember();
  const jump = !old || old.waiting || old.playing !== state.playing || old.rate !== state.rate || Math.abs(old.time + (old.playing ? (state.at - old.at) * old.rate : 0) - state.time) > 300;
  if (jump || (state.fine && !sync.settling)) settle();
  else checkDrift();
};

const onMedia = (e) => {
  if (isAd()) sync.adAt = Date.now();
  const v = video();
  if (!v || e.target !== v || sync.role === 'free' || isFrozen()) return;
  if (e.type === 'volumechange') {
    tellMember();
    return;
  }
  if (sync.role === 'master') {
    if (v.ended && e.type === 'pause') passOn();
    tellState();
    clearTimeout(sync.recheck);
    sync.recheck = setTimeout(() => tellState(true), 1000);
    return;
  }
  if (e.type === 'seeking' && !sync.master.waiting && Math.abs(wantedPosition() - v.currentTime) > 0.5) {
    if (isByHand() && Date.now() - sync.jumped > 300) askSeek();
    else if (Date.now() - sync.jumped > 1500) settle();
  }
  if (e.type === 'ratechange' && Math.abs(v.playbackRate - sync.master.rate) > 0.001) {
    if (isByHand()) post('rate', { rate: v.playbackRate });
    else settle();
  }
  if (e.type === 'playing') checkDrift();
  if (e.type !== 'play' && e.type !== 'pause') return;
  if (sync.hold) {
    if (!v.paused) run(true);
    return;
  }
  if (sync.master.ad && !v.paused) {
    run(true);
    sync.onMessage('マスターが広告中です');
    return;
  }
  if (Date.now() - sync.ordered < 500) return;
  if (Date.now() - sync.adAt < 3000 && !isHandNear()) {
    settle();
    return;
  }
  const paused = v.paused;
  if (paused === sync.master.playing) sync.asked = Date.now();
  setTimeout(() => {
    if (sync.role !== 'follow' || sync.hold || isAd() || v.ended || v.paused !== paused) return;
    if (paused === sync.master.playing) post(paused ? 'pause' : 'play');
  }, 100);
};

const noteHand = (e) => {
  if (e.type === 'pointerup' || e.type === 'pointercancel') {
    if (sync.held) sync.hand = Date.now();
    sync.held = false;
    return;
  }
  const el = e.composedPath()[0];
  if (el.id?.startsWith?.('arcsync-') || el.closest?.('.ytp-ad-module, [class*="ytp-skip-ad"], [class*="ytp-ad-skip"]')) return;
  sync.hand = Date.now();
  sync.held = e.type === 'pointerdown';
};

const isHandNear = () => sync.held || Date.now() - sync.hand < 1500;

const isByHand = () => isHandNear() && Date.now() - sync.adAt > 3000;

const askSeek = () => {
  clearTimeout(sync.seeking);
  stopSettling();
  sync.asked = Date.now();
  sync.seeking = setTimeout(() => {
    const v = video();
    if (sync.role !== 'follow' || !v) return;
    sync.asked = Date.now();
    post('seek', { time: sync.start + (v.currentTime - sync.offset) * 1000 });
  }, 200);
};

const seekAll = (data) => {
  const v = video();
  const to = (data.time - sync.start) / 1000;
  if (v && !sideOf(to, v)) control('seek', to);
  else post('noseek', { to: data.from, ad: isAd() });
};

const MEDIA_EVENTS = ['play', 'pause', 'playing', 'waiting', 'seeking', 'seeked', 'ratechange', 'ended', 'volumechange'];
const HAND_EVENTS = ['pointerdown', 'pointerup', 'pointercancel', 'keydown'];

const channelIcon = () => cleanIcon(document.querySelector('ytd-watch-metadata #owner #avatar img')?.src);

const setSyncVideo = (b) => {
  if ((b?.id || '') !== sync.id) {
    leaveSync();
    sync.frozen = 0;
    sync.id = b?.id || '';
    if (b) post('ask');
  }
  sync.start = b?.start || 0;
  sync.name = b?.name || '';
  sync.title = b?.title || '';
  sync.icon = b ? channelIcon() || cleanIcon(PLACE.plan?.icon) : '';
  sync.length = b?.length || 0;
  tellMember();
};

const afterAd = () => {
  const ended = sync.ad && !isAd();
  const began = !sync.ad && isAd();
  sync.ad = isAd();
  if (sync.ad || ended) sync.adAt = Date.now();
  if (began) tellState();
  if (!ended) return;
  if (sync.role === 'master') tellState(true);
  else settle();
};

// パソコンのスリープなどで自分も止まっていたら、ほかのタブが返事をするまで待ち直す
const noteSleep = () => {
  const now = Date.now();
  if (now - sync.ticked > SLEPT_MS) {
    if (sync.master) sync.master.seen = now;
    sync.members.forEach((m) => { m.seen = now; });
  }
  sync.ticked = now;
};

const tickSync = () => {
  noteSleep();
  afterAd();
  const silent = sync.master ? Date.now() - sync.master.seen : 0;
  if (silent > LOST_MS && sync.role === 'follow' && nextMaster()?.tab === TAB) {
    sync.members.delete(sync.master.from);
    inherit(false);
  }
  if (silent > LOST_MS + 2 * BEAT_MS) loseMaster();
  if (sync.role === 'master' && Date.now() - sync.beat >= BEAT_MS) tellState();
  sync.members.forEach((m) => {
    if (m.tab !== TAB && Date.now() - m.seen > LOST_MS) {
      sync.members.delete(m.tab);
      sync.onChange();
    }
  });
  if (Date.now() - (sync.members.get(TAB)?.seen || 0) >= BEAT_MS) tellMember(true);
  const v = video();
  if (sync.role === 'follow' && !sync.master.waiting && v && sideOf(wantedPosition(), v) !== sync.hold) settle();
  // 最後まで流すと次の動画へ進んでしまうことがあるので、終わる少し前に渡す
  if (sync.role === 'master' && v && isMoving(v) && sideOf(v.currentTime, v)) passOn();
};

const onPageHide = () => leaveSync();

// 「戻る」でそのまま表示し直されたページは、離れている間のことを知らない
const onPageShow = (e) => {
  if (!e.persisted || sync.role !== 'free') return;
  loseMaster();
  if (sync.id) post('ask');
};

const onNavigateStart = () => {
  sync.wasPlaying = wantsPlay();
  sync.frozen = Date.now();
};

const keepOffsets = (list) => {
  if (Array.isArray(list)) sync.offsets = list.filter((x) => Array.isArray(x) && typeof x[0] === 'string' && Number.isFinite(x[1]));
};

const startSync = () => {
  chrome.storage.local.get(OFFSET_KEY).then((v) => keepOffsets(v[OFFSET_KEY]));
  MEDIA_EVENTS.forEach((t) => document.addEventListener(t, onMedia, true));
  HAND_EVENTS.forEach((t) => window.addEventListener(t, noteHand, { capture: true, passive: true }));
  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('pageshow', onPageShow);
  document.addEventListener('yt-navigate-start', onNavigateStart);
};

const stopSync = () => {
  clearTimeout(sync.late);
  leaveSync();
  channel.close();
  MEDIA_EVENTS.forEach((t) => document.removeEventListener(t, onMedia, true));
  HAND_EVENTS.forEach((t) => window.removeEventListener(t, noteHand, true));
  window.removeEventListener('pagehide', onPageHide);
  window.removeEventListener('pageshow', onPageShow);
  document.removeEventListener('yt-navigate-start', onNavigateStart);
};
