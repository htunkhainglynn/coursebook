import { events } from './store.js';
import { readyVideo,stopVideo,videoState } from './video.js';
(() => {
  const container = /** @type {HTMLElement} */ (document.querySelector('.player'));
  const original = container.querySelector('iframe');
  const youtube = original.src;
  const help = /** @type {HTMLDetailsElement} */ (document.getElementById('playback-help'));
  const status = document.getElementById('player-status');
  const alternate = /** @type {HTMLButtonElement} */ (document.querySelector('[data-panopto]'));
  const mode = document.getElementById('youtube-mode');
  const retry = document.getElementById('retry');
  let standard = true;
  let cmu = false;
  let frame = original;
  let player;
  events.addEventListener('rest',()=>{if(!cmu)player?.pauseVideo?.()});

  function watchErrors() {
    if (cmu || !window['YT']?.Player || player) return;
    const current = frame;
    player = new window['YT'].Player(current, {events: {
      onReady(event) { if(current===frame)readyVideo(event.target); },
      onError(event) {
        if (current !== frame) return;
        stopVideo();
        status.textContent = event.data === 153
          ? 'YouTube could not verify the referring site. Open this page in a browser that sends the site origin.'
          : 'YouTube could not play this lecture here. Check the message in the player.';
        help.open = true;
      },
      onStateChange(event) {
        if(current===frame)videoState(event.target,event.data);
        if (current === frame && event.data === 1) status.textContent = '';
      }
    }});
  }

  function reload(focus = true) {
    stopVideo();
    const next = /** @type {HTMLIFrameElement} */ (original.cloneNode(false));
    next.removeAttribute('id');
    const src = new URL(youtube);
    src.hostname = standard ? 'www.youtube.com' : 'www.youtube-nocookie.com';
    src.searchParams.set('origin', location.origin);
    next.src = cmu ? alternate.dataset.panopto : src.href;
    next.title = container.dataset.title + (cmu ? ' on CMU Panopto' : ' on YouTube');
    frame = next;
    player?.destroy();
    player = null;
    container.replaceChildren(frame);
    status.textContent = '';
    help.open = false;
    mode.textContent = standard ? 'Use privacy-enhanced YouTube' : 'Use standard YouTube';
    mode.hidden = cmu;
    if (alternate) alternate.textContent = cmu ? 'Use YouTube player' : 'Use CMU player';
    watchErrors();
    if (focus) {
      frame.focus({preventScroll:true});
      container.scrollIntoView({block:'nearest'});
    }
  }

  if (alternate) {
    alternate.hidden = false;
    const preference = 'segfault:cmu:' + document.body.dataset.course;
    try { cmu = sessionStorage.getItem(preference) === '1'; } catch { /* Storage is optional. */ }
    if (cmu) reload(false);
    alternate.onclick = () => {
      cmu = !cmu;
      try { sessionStorage.setItem(preference,cmu?'1':'0'); } catch { /* Keep the switch usable. */ }
      reload();
    };
  }
  mode.onclick = () => { standard = !standard; reload(); };
  retry.onclick = () => reload();
  retry.parentElement.hidden = false;
  window['onYouTubeIframeAPIReady'] = watchErrors;
  watchErrors();
  const api = document.createElement('script');
  api.src = 'https://www.youtube.com/iframe_api';
  document.head.append(api);
})();
