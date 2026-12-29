const LIMIT = { threshold: -3, knee: 0, ratio: 20, attack: 0.002, release: 0.15 };
const LIMIT_POST = 0.821;

const sound = { vol: 1, pan: 0, mode: 'simple', boost: false, plain: null, limited: null, trouble: '', waiting: false, retried: false, el: null, context: null, gains: null };

const soundGains = () => {
  const [left, right] = earLevels(sound.vol, sound.pan).map((x) => x * x);
  if (sound.mode === 'ears') return [left, 0, 0, right];
  const toLeft = Math.max(0, -sound.pan);
  const toRight = Math.max(0, sound.pan);
  return [left / (1 + toLeft), (right * toRight) / (1 + toRight), (left * toLeft) / (1 + toLeft), right / (1 + toRight)];
};

const openContext = async () => {
  if (!sound.context) {
    sound.context = new AudioContext();
    sound.context.addEventListener('statechange', () => {
      if (sound.context.state !== 'running') sound.context.resume();
    });
  }
  if (sound.context.state !== 'running') await Promise.race([sound.context.resume(), new Promise((done) => setTimeout(done, 800))]);
  return sound.context.state === 'running';
};

const failSound = (text) => {
  sound.trouble = text;
  sync.onMessage(text);
};

const pressTargets = () => (PLACE.kind === 'pane' ? [window, window.parent] : [window]);

const onPress = () => {
  sound.waiting = false;
  pressTargets().forEach((w) => w.removeEventListener('pointerdown', onPress, true));
  setSound({ vol: sound.vol, pan: sound.pan });
};

const waitForPress = () => {
  sound.waiting = true;
  pressTargets().forEach((w) => w.addEventListener('pointerdown', onPress, true));
};

// ほかの枠が押されたときも音を出せるようになるので、一度だけ試し直す
const retrySound = () => {
  if (!sound.waiting || sound.retried || !pressTargets().some((w) => w.navigator.userActivation?.hasBeenActive)) return;
  sound.retried = true;
  onPress();
};

const connectSound = async () => {
  const el = media();
  if (!el) return false;
  if (sound.el === el) return true;
  if (!(await openContext())) {
    failSound('画面を一度押してください');
    waitForPress();
    return true;
  }
  if (sound.el === el) return true;
  let source = null;
  try {
    source = sound.context.createMediaElementSource(el);
  } catch {
    failSound('ほかの拡張機能が音を使用中');
    return false;
  }
  const splitter = sound.context.createChannelSplitter(2);
  const merger = sound.context.createChannelMerger(2);
  const stereo = new GainNode(sound.context, { channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers' });
  source.connect(stereo);
  stereo.connect(splitter);
  sound.gains = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([from, to]) => {
    const gain = sound.context.createGain();
    gain.gain.value = from === to ? 1 : 0;
    splitter.connect(gain, from);
    gain.connect(merger, 0, to);
    return gain;
  });
  const limiter = new DynamicsCompressorNode(sound.context, LIMIT);
  sound.plain = new GainNode(sound.context, { gain: 1 });
  sound.limited = new GainNode(sound.context, { gain: 0 });
  merger.connect(sound.plain);
  merger.connect(limiter);
  limiter.connect(sound.limited);
  sound.plain.connect(sound.context.destination);
  sound.limited.connect(sound.context.destination);
  sound.el = el;
  setTimeout(() => (sync.role === 'master' ? tellState(true) : settle()), 600);
  return true;
};

const turnGains = () => {
  if (!sound.gains) return;
  soundGains().forEach((level, i) => sound.gains[i].gain.setTargetAtTime(level, sound.context.currentTime, 0.015));
  const over = sound.vol > 1;
  sound.plain.gain.setTargetAtTime(over ? 0 : 1, sound.context.currentTime, 0.015);
  sound.limited.gain.setTargetAtTime(over ? LIMIT_POST : 0, sound.context.currentTime, 0.015);
};

const setSound = async (value) => {
  if (!value || !Number.isFinite(value.vol) || !Number.isFinite(value.pan)) return;
  sound.vol = clamp(value.vol, 0, MAX_VOL);
  sound.pan = clamp(value.pan, -1, 1);
  tellMember();
  if (await connectSound()) {
    if (sound.el === media()) sound.trouble = '';
    turnGains();
    return;
  }
  sound.vol = 1;
  sound.pan = 0;
  tellMember();
  sync.onChange();
};

const resetSound = () => {
  sound.vol = 1;
  sound.pan = 0;
  turnGains();
};

const keepSound = () => {
  retrySound();
  const el = media();
  if (sound.gains && el && sound.el !== el && (sound.vol !== 1 || sound.pan)) setSound({ vol: sound.vol, pan: sound.pan });
};

const setSoundMode = (mode) => {
  sound.mode = mode === 'ears' ? 'ears' : 'simple';
  turnGains();
  sync.onChange();
};

const setSoundBoost = (on) => {
  sound.boost = on === true;
  if (!sound.boost && sound.vol > 1) setSound({ vol: 1, pan: sound.pan });
  sync.onChange();
};
