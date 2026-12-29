const BLANK_PATH = '/robots.txt';
const STAGE_PATH = '/pov-link';
const STAGE_HASH = '#povlink=';

const stageUrl = (plan) => `${location.origin}${BLANK_PATH}${STAGE_HASH}${encodeURIComponent(JSON.stringify(plan))}`;
const PLAN_KEY = 'lastStage';
const keepPlan = (plan) => { chrome.storage?.local.set({ [PLAN_KEY]: plan }).catch(() => {}); };

// 実際にはないページなので、再読み込みすると履歴に付けた値も消える。最後の並べ方を保存から読んで開き直す
const reopenStage = async () => {
  const { [PLAN_KEY]: plan } = await chrome.storage.local.get(PLAN_KEY);
  location.replace(plan ? stageUrl({ ...plan, key: Math.random().toString(36).slice(2) }) : '/');
};

const readPlace = () => {
  const parse = (text, decode = (x) => x) => {
    try { return JSON.parse(decode(text)); } catch { return null; }
  };
  if (window === window.top) {
    if (location.pathname === STAGE_PATH) return { kind: 'detour', plan: null, key: '' };
    const isStage = location.pathname === BLANK_PATH && location.hash.startsWith(STAGE_HASH);
    const plan = isStage ? parse(location.hash.slice(STAGE_HASH.length), decodeURIComponent) : null;
    return plan ? { kind: 'stage', plan, key: String(plan.key) } : { kind: isStage ? 'none' : 'page', plan: null, key: '' };
  }
  let frame = null;
  try { frame = window.frameElement; } catch {}
  const plan = frame?.dataset.arcsyncPane ? parse(frame.dataset.arcsyncPane) : null;
  return plan ? { kind: 'pane', plan, key: String(plan.key) } : { kind: 'none', plan: null, key: '' };
};

const PLACE = readPlace();

if (PLACE.kind === 'detour') reopenStage();
if (PLACE.kind === 'stage') history.replaceState(null, '', STAGE_PATH);
if (PLACE.kind === 'stage' || PLACE.kind === 'detour') {
  const blank = document.createElement('style');
  blank.id = 'arcsync-blank';
  blank.textContent = 'html { background: #000 !important; } body { visibility: hidden; }';
  document.documentElement?.append(blank);
}
