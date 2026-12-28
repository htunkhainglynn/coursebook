// Each object shares the room's 120 x 96 pixel grid.
export function room(stats,awards,books){
  const hour=new Date().getHours(),night=hour<6||hour>=19;
  const dusk=hour>=16&&hour<19;
  const colors=['#ff779c','#ffc662','#85e3cb','#a698ff','#77c9fa'];
  const growth=Math.min(5,Math.floor(Math.sqrt(stats.totalMs/600000+stats.activeDays)));
  const earned=awards.filter(a=>a.earned);
  return `<svg class="tiny-room" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 120 96" shape-rendering="crispEdges">
  <defs><linearGradient id="wall" x2="0" y2="1"><stop stop-color="${night?'#62558d':dusk?'#ffa8af':'#c6bdff'}"/><stop offset="1" stop-color="${night?'#bfa5ee':'#fff1df'}"/></linearGradient>
  <pattern id="tiles" width="12" height="6" patternUnits="userSpaceOnUse"><path fill="#fff" opacity=".25" d="M0 0h12v1H0zM0 0h1v6H0z"/></pattern></defs>
  <rect width="120" height="96" fill="url(#wall)"/>
  <path fill="#fff5" d="M0 12h120v1H0zM0 64h120v3H0z"/>
  <path fill="#efb8ab" d="M0 67h120v29H0z"/><path fill="url(#tiles)" d="M0 67h120v29H0z"/>
  <ellipse cx="60" cy="82" rx="35" ry="10" fill="#ad86cd"/><ellipse cx="60" cy="81" rx="33" ry="9" fill="#ffd3e9"/><ellipse cx="60" cy="81" rx="29" ry="7" fill="#ff99bf"/>
  <rect x="39" y="5" width="42" height="35" fill="#fff6ea"/><rect x="41" y="7" width="38" height="30" fill="${night?'#39356f':dusk?'#ff9783':'#79d4ff'}"/>
  <circle cx="68" cy="15" r="5" fill="#fff29b"/>${night?'<circle cx="70" cy="13" r="4" fill="#39356f"/>':''}
  <path fill="#fff" d="M42 20h5v-3h6v3h4v3H42zM59 7h2v30h-2zM41 25h38v2H41z"/>
  <path fill="#ff89ae" d="M36 4h48v3H36zM36 7h10v9h-3v8h-3v13h-5zM74 7h10v30h-5V24h-3z"/>
  ${Array.from({length:12},(_,i)=>`<rect x="${5+i*10}" y="${3+Math.round(5*Math.abs(Math.sin(i*.58)))}" width="3" height="3" fill="${i%2?'#fff7af':'#fff'}"/>`).join('')}
  <path fill="#975b88" d="M3 31h28v3H3zM88 31h29v3H88zM3 56h27v4H3zM6 60h3v14H6zM25 60h3v14h-3z"/>
  ${Array.from({length:books},(_,i)=>`<rect x="${5+i*4}" y="${20+i%3*2}" width="3" height="${11-i%3*2}" fill="${colors[i%5]}"/>`).join('')}
  <path fill="#fff2ce" d="M25 28h4v3h-4zM91 28h4v3h-4z"/>
  ${earned.slice(-4).map((a,i)=>`<g transform="translate(${90+i*7} 21)"><title>${a.name}</title><path fill="${i%2?'#ff87b5':'#ffb52f'}" d="M0 0h6v5H4v3h2v2H0V8h2V5H0z"/><path fill="#fff4ae" d="M1 1h2v3H1z"/></g>`).join('')}
  <rect x="5" y="40" width="20" height="14" rx="2" fill="#fff5ed"/><rect x="7" y="42" width="16" height="10" fill="#464279"/>
  <path class="terminal" fill="#74ffdb" d="M9 44h2v2h2v2h-2v2H9v-2h2v-2H9zM15 49h5v1h-5z"/><path fill="#fff" d="M9 54h14v2H9z"/>
  <path fill="#846496" d="M98 41h15v16H98zM101 57h11v2h-11z"/><path fill="#ff889a" d="M97 40h17v6H97z"/><path fill="#fff" d="M102 50h7v5h-7z"/>
  <path fill="#996297" d="M87 64h29v14H87zM113 59h4v22h-4z"/><path fill="#fff7ea" d="M89 62h23v7H89z"/><path fill="#77dacf" d="M86 63h21v11H86z"/><path fill="#fff9" d="M91 63h2v11h-2zM99 63h2v11h-2z"/>
  <g transform="translate(16 78)"><path fill="#468e79" d="M-1 0v-${6+growth*3}h2V0z"/>
  ${Array.from({length:growth+2},(_,i)=>`<path transform="translate(0 ${-3-i*3}) scale(${i%2?-1:1} 1)" fill="${i%2?'#28b49f':'#88e788'}" d="M0 0h6v-2h2v-3H2v2H0z"/>`).join('')}
  <path fill="#ff765c" d="M-7 0H7v3H5v6H-5V3h-2z"/><path fill="#ffe293" d="M-7 0H7v2H-7z"/></g>
  <g class="room-cat" fill="#fff6da"><path d="M94 87v-9h2v2h6v-2h2v5h5v4h-2v2H95zM108 85h4v-4h2v6h-6z"/><path fill="#583f6c" d="M96 83h1v2h-1zM101 83h1v2h-1z"/></g></svg>`;
}
