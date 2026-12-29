const EASE = 'cubic-bezier(.2, 0, 0, 1)';

const SYNC_CSS = `
.root {
  --panel: #1c1c1c; --knob: #1c1c1c; --on: #2f2f2f; --hover: #454545; --line: #343434; --rail: #606060; --glass: rgba(0, 0, 0, .6);
  --text: #f1f1f1; --sub: #aaaaaa; --accent: #f1f1f1; --on-accent: #0f0f0f; --pick: #8ccbff; --warn: #f0b35a;
  --control: 32px; --corner: 8px; --bold: 600; --move: .2s ${EASE};
  color-scheme: dark; color: var(--text); font: 400 14px/20px Roboto, Arial, "Yu Gothic UI", sans-serif; text-align: left;
}
.root[data-theme="light"] {
  --panel: #ffffff; --knob: #ffffff; --on: #f2f2f2; --hover: #d9d9d9; --line: #e5e5e5; --rail: #b9b9b9;
  --text: #0f0f0f; --sub: #606060; --accent: #0f0f0f; --on-accent: #ffffff; --pick: #065fd4; --warn: #8a5000; color-scheme: light;
}
.synclist, #arcsync-stage { --corner: 999px; --bold: 500; }
.synclist { --panel: rgba(255, 255, 255, .1); --knob: #272727; --on: rgba(255, 255, 255, .1); --hover: rgba(255, 255, 255, .2); --line: rgba(255, 255, 255, .1); --rail: rgba(255, 255, 255, .3); }
.synclist[data-theme="light"] { --panel: rgba(0, 0, 0, .05); --knob: #f2f2f2; --on: rgba(0, 0, 0, .05); --hover: rgba(0, 0, 0, .1); --line: rgba(0, 0, 0, .1); --rail: rgba(0, 0, 0, .3); }
.root *, .root *::before { box-sizing: border-box; }
[hidden] { display: none !important; }
.gone { visibility: hidden; }
:focus-visible { outline: 2px solid var(--pick); outline-offset: 2px; }
svg { display: block; flex: none; width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.av { display: block; width: 40px; height: 40px; border-radius: 50%; background: var(--line); object-fit: cover; }

button { margin: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
button:disabled { cursor: default; }
button:is(.button, .icon) { position: relative; transition: scale .1s ${EASE}; }
/* 縮んでも、端を押したカーソルが外れないように、当たる範囲だけ広げる */
button:is(.button, .icon):enabled:active::after { content: ''; position: absolute; inset: -6%; }
.button:enabled:active { scale: .97; }
.icon:enabled:active { scale: .9; }
.select:active { scale: none; }
.button { flex: none; height: var(--control); padding: 0 12px; border-radius: var(--corner); background: var(--on); font-size: 12px; line-height: 16px; white-space: nowrap; }
.button:enabled:hover { background: var(--hover); }
.button.bare { background: none; color: var(--sub); }
.button.bare:hover { background: var(--on); color: var(--text); }
.button.on { background: var(--accent); color: var(--on-accent); font-weight: var(--bold); }
.button.on:enabled:hover { opacity: .88; }
.icon { flex: none; display: grid; place-items: center; width: var(--control); height: var(--control); border-radius: var(--corner); }
.icon:enabled:hover { background: var(--hover); }
.icon:disabled { opacity: .4; }
.icon.on { background: var(--accent); color: var(--on-accent); }
.chip { width: 112px; padding: 0; }
.chip:not(.on) { color: var(--sub); }
.chip.waiting { color: var(--warn); }
.chip:not(.on):enabled:is(:hover, :focus-visible) { color: var(--text); }
.chip .next, .chip:enabled:is(:hover, :focus-visible) .now { display: none; }
.chip:enabled:is(:hover, :focus-visible) .next { display: inline; }
.segments { position: relative; display: grid; grid-template-columns: 1fr 1fr; border-radius: var(--corner); background: var(--on); }
.segments::before { content: ''; position: absolute; inset: 0 50% 0 0; border-radius: var(--corner); background: var(--hover); transition: transform var(--move); }
.segments.second::before { transform: translateX(100%); }
.segments .button, .segments .button:hover { background: none; }
.segments .button:not([aria-pressed="true"]) { color: var(--sub); }
.segments .button:hover { color: var(--text); }

.adjust { display: flex; align-items: center; }
.offset { width: 56px; font-size: 12px; font-weight: var(--bold); text-align: center; white-space: nowrap; font-variant-numeric: tabular-nums; }
.plainvalue { opacity: .6; }
.pair { display: flex; gap: 16px; min-width: 0; font-size: 12px; }
.sound { display: flex; flex: 1 1 0; align-items: center; min-width: 0; transition: flex-grow var(--move); }
.pair:not(.even) .sound:first-child { flex-grow: 2; }
.slider { position: relative; flex: 1; min-width: 40px; height: var(--control); margin: 0 8px; touch-action: none; cursor: pointer; }
.slider > *, .slider::before { position: absolute; top: 50%; translate: 0 -50%; }
.slider::before { content: ''; left: -6px; right: -6px; height: 2px; background: var(--rail); }
.fill { height: 2px; background: var(--text); }
.center { left: 50%; width: 2px; height: 20px; margin-left: -1px; background: var(--sub); transition: opacity var(--move); }
.center.off { opacity: 0; }
.thumb { width: 12px; height: 12px; margin-left: -6px; border-radius: 50%; background: var(--text); }
.middle .thumb { border: 2px solid var(--text); background: var(--knob); }
.shift .center { transition: opacity var(--move), left var(--move); }
.shift .thumb, .shift .fill { transition: left var(--move), width var(--move); }
.end { flex: none; overflow: hidden; width: 16px; color: var(--sub); text-align: center; }
.level { flex: none; width: 32px; text-align: right; font-variant-numeric: tabular-nums; }
.lead, .level { transition: width var(--move), opacity var(--move); }
.pair:not(.even) .lead { width: 0; opacity: 0; }
.level.side { width: 16px; color: var(--sub); }
.level.over { color: var(--warn); font-weight: var(--bold); }
.muted :is(.slider, .level, .end) { opacity: .4; }

.synclist { container-type: inline-size; margin-top: 12px; padding: 0 12px; border-radius: 12px; background: var(--panel); }
.syncrow { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 4px 12px; padding: 12px 0; border-top: 1px solid var(--line); }
.syncrow:first-child { border-top: 0; }
.syncface { grid-row: 1 / 3; align-self: center; }
.name { overflow: hidden; font-weight: var(--bold); text-overflow: ellipsis; white-space: nowrap; }
.syncbar { display: grid; grid-template-columns: auto 120px 64px minmax(0, 480px); align-items: center; gap: 24px; }
.role { display: flex; gap: 8px; }
.quiet { display: flex; }
.listfoot { display: flex; justify-content: space-between; margin: 0 -12px; padding-bottom: 8px; }
@container (max-width: 800px) {
  .syncbar { grid-template-columns: 64px 144px minmax(0, 1fr); gap: 8px 24px; }
  .syncbar .role { grid-column: 1 / 3; }
  .syncbar .pair { grid-column: 2 / -1; }
}
@container (max-width: 480px) {
  .syncbar { grid-template-columns: 64px minmax(0, 1fr); }
  .syncbar :is(.role, .pair) { grid-column: 1 / -1; }
  .syncbar .quiet { grid-area: 2 / 1; }
  .syncbar .pair { flex-direction: column; gap: 0; }
  .syncbar .pair .sound { flex: none; }
}

.waitroot { height: 100%; container-type: inline-size; }
.wait { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; padding: 16px; background: rgba(0, 0, 0, .8); text-align: center; font-variant-numeric: tabular-nums; cursor: default; }
.waitmain { font-size: 16px; font-weight: 600; line-height: 24px; }
.waitmore { margin-top: 4px; color: var(--sub); }
.wait .button { margin-top: 16px; border-radius: 999px; background: rgba(255, 255, 255, .2); color: #fff; }
.wait .button:hover { background: rgba(255, 255, 255, .28); }
@container (max-width: 400px) {
  .waitmain { font-size: 14px; line-height: 20px; }
  .waitmore { font-size: 12px; line-height: 16px; }
  .wait .button { margin-top: 8px; }
}

.clockroot { --control: 24px; --bold: 500; display: inline-block; margin-left: 12px; color: #eee; font-family: inherit; }
.scene { position: relative; display: flex; align-items: center; height: var(--control); border-radius: 999px; background: rgba(255, 255, 255, .2); font-size: 12px; line-height: 16px; font-variant-numeric: tabular-nums; white-space: nowrap; transition: background var(--move); }
.scene:hover, .scene.open { background: rgba(255, 255, 255, .28); }
.scene svg { width: 16px; height: 16px; }
.clockroot.big { --control: 32px; }
.big .scene { font-size: 14px; line-height: 20px; }
.big .scene svg { width: 20px; height: 20px; }
.scene :focus-visible { outline-color: #fff; outline-offset: -1px; }
.pillface { display: flex; align-items: center; height: 100%; padding: 0 8px; border-radius: 999px; }
.pillday { max-width: 48px; overflow: hidden; margin-right: 4px; transition: max-width var(--move), margin var(--move), opacity var(--move); }
.scene.open .pillday, .scene.tight .pillday { max-width: 0; margin-right: 0; opacity: 0; }
.scene.open.tighter .pillface { padding: 0 4px; }
.scene.open.tighter .pilltime { display: none; }
.scene.open.tightest > .icon { display: none; }
.scene.still, .scene.still * { transition: none; }
.scene .adjust { max-width: 0; overflow: hidden; opacity: 0; transition: max-width var(--move), opacity var(--move); }
.scene.adjusting .adjust { max-width: 136px; opacity: 1; }
.big .scene .offset { width: 64px; font-size: 14px; }
.scene .plainvalue { opacity: 1; }
.scene .icon { border-radius: 50%; }
.scene .icon:enabled:hover { background: rgba(255, 255, 255, .25); }
.scene .button { padding: 0 8px; border-radius: 999px; background: rgba(255, 255, 255, .24); font-size: inherit; line-height: inherit; }
.scene .button:enabled:hover { background: rgba(255, 255, 255, .38); }
.scene :is(.button, .icon).on { background: #fff; }
.pillnote { display: none; padding: 0 8px; color: #ffc2bd; }
.scene.noted > :not(.pillnote) { display: none; }
.scene.noted .pillnote { display: block; }
.scene.noted, .scene.noted:hover { background: rgba(0, 0, 0, .6); }
@media (prefers-reduced-motion: reduce) {
  .root *, .root *::before { transition: none !important; }
  .button, .icon { scale: none !important; }
}
`;
