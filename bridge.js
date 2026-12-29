(() => {
  const isPane = () => {
    try { return !!window.frameElement?.dataset.arcsyncPane; } catch { return false; }
  };
  if (window !== window.top && !isPane()) return;

  const isWatchPage = () => /^\/(watch|live\/)/.test(location.pathname);

  let offset = 0;

  document.addEventListener('arcsync-player', (e) => {
    const [action, value] = String(e.detail).split(' ');
    const number = Number(value);
    const player = document.querySelector('#movie_player');
    if (action === 'offset' && Number.isFinite(number)) offset = number;
    if (!player || !isWatchPage()) return;
    if (action === 'seek' && number >= 0) player.seekTo?.(number, true);
    if (action === 'play') player.playVideo?.();
    if (action === 'pause') player.pauseVideo?.();
    if (action === 'rate' && number > 0) player.setPlaybackRate?.(number);
    if (action === 'mute') player[number ? 'mute' : 'unMute']?.();
    if (action === 'wake') player.wakeUpControls?.();
    if (action === 'quality') player.setPlaybackQualityRange?.(value, value);
    if (action === 'captions' && player.isSubtitlesOn?.() !== (number === 1)) player.toggleSubtitles?.();
  });

  // 並べて見る画面の枠でだけ使う、画質と字幕の今の状態
  const readView = (player, res) => ({
    levels: player.getAvailableQualityLevels?.() ?? [],
    level: player.getPreferredQuality?.() ?? 'auto',
    rates: player.getAvailablePlaybackRates?.() ?? [],
    captions: !res?.captions?.playerCaptionsTracklistRenderer?.captionTracks?.length ? 'none' : player.isSubtitlesOn?.() ? 'on' : 'off'
  });

  let lastRead = null;
  let lastTime = 0;

  const readNow = () => {
    const id = document.querySelector('ytd-watch-flexy')?.getAttribute('video-id');
    const player = document.querySelector('#movie_player');
    if (!id || !player || !isWatchPage()) return null;
    const ad = player.classList.contains('ad-showing');
    if (ad && lastRead?.id === id) return { ...lastRead, second: 0 };
    const res = player.getPlayerResponse?.();
    const info = res?.videoDetails;
    const times = res?.microformat?.playerMicroformatRenderer?.liveBroadcastDetails;
    if (info?.videoId !== id || !info.isLiveContent || !times?.startTimestamp) return null;
    const start = Date.parse(times.startTimestamp);
    const position = ad ? -1 : player.getCurrentTime?.() ?? -1;
    lastRead = {
      id,
      name: info.author || '',
      title: info.title || '',
      start,
      end: Date.parse(times.endTimestamp) || 0,
      live: times.isLiveNow === true,
      length: Number(info.lengthSeconds) || 0,
      view: isPane() ? readView(player, res) : null,
      second: position < 0 ? 0 : Math.floor(start / 1000 + position - offset) * 1000
    };
    return lastRead;
  };

  // 広告の前後などで一瞬だけ読めなくなっても、同じ動画のままなら待つ
  const readBroadcast = () => {
    const now = readNow();
    if (now) {
      lastTime = Date.now();
      return now;
    }
    const same = lastRead && isWatchPage() && location.href.includes(lastRead.id) && Date.now() - lastTime < 3000;
    return same ? { ...lastRead, second: 0 } : null;
  };

  let lastBroadcast = 'null';
  const sendBroadcast = (force) => {
    const json = JSON.stringify(readBroadcast());
    if (!force && json === lastBroadcast) return;
    lastBroadcast = json;
    document.dispatchEvent(new CustomEvent('arcsync-broadcast', { detail: json }));
  };

  document.addEventListener('arcsync-request', () => sendBroadcast(true));
  setInterval(() => sendBroadcast(false), 200);
})();
