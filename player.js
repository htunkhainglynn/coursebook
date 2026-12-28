import { events } from './store.js';
import { readyVideo,stopVideo,videoState } from './video.js';
(() => {
  const container = /** @type {HTMLElement} */ (document.querySelector('.player'));
  const original = container.querySelector('iframe');
  const youtube = original.src;
  const help = /** @type {HTMLDetailsElement} */ (document.getElementById('playback-help'));
  const status = document.getElementById('player-status');
  const retry = document.getElementById('retry');
  let frame = original;
  let player;
  events.addEventListener('rest',()=>{player?.pauseVideo?.()});

  function watchErrors() {
    if (!window['YT']?.Player || player) return;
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

  retry.onclick = () => {
    stopVideo();
    const next = /** @type {HTMLIFrameElement} */ (original.cloneNode(false));
    next.removeAttribute('id');
    const src = new URL(youtube);
    src.searchParams.set('origin', location.origin);
    next.src = src.href;
    frame = next;
    player?.destroy();
    player = null;
    container.replaceChildren(frame);
    status.textContent = '';
    help.open = false;
    watchErrors();
    frame.focus({preventScroll:true});
    container.scrollIntoView({block:'nearest'});
  };
  retry.parentElement.hidden = false;
  window['onYouTubeIframeAPIReady'] = watchErrors;
  watchErrors();
  const api = document.createElement('script');
  api.src = 'https://www.youtube.com/iframe_api';
  document.head.append(api);
})();
