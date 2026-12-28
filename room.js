// Keep the little objects aligned with the touch areas around Bit.
export function room(stats,awards,books){
  const hour=new Date().getHours(),night=hour<6||hour>=19;
  const dusk=hour>=16&&hour<19;
  const sky=night?['#6863ae','#beb8f9']:dusk?['#efabc2','#ffe7be']:['#a3dcfa','#effaff'];
  const colors=['#9b94d7','#ffb99e','#73c5bb','#93b4ea','#ed9bb5','#f2be72'];
  const growth=Math.min(5,Math.floor(Math.sqrt(stats.totalMs/600000+stats.activeDays)));
  const earned=awards.filter(a=>a.earned);
  return `<svg class="tiny-room" aria-hidden="true" viewBox="0 0 260 205" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <defs>
      <radialGradient id="room-light">
        <stop stop-color="#e7e3ff"/><stop offset=".67" stop-color="#f4f3ff"/><stop offset="1" stop-color="#f4f3ff" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="room-floor">
        <stop stop-color="#c2bce9"/><stop offset="1" stop-color="#e3dffc" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="room-sky" x2="0" y2="1"><stop stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
      <linearGradient id="porcelain"><stop stop-color="#cbc6ed"/><stop offset=".5" stop-color="#f7f5ff"/><stop offset="1" stop-color="#b5aedf"/></linearGradient>
      <linearGradient id="wood" x2="0" y2="1"><stop stop-color="#f9e4cb"/><stop offset="1" stop-color="#e0bfa9"/></linearGradient>
      <path id="room-star" d="M0-6 2-2 6-1 3 2 4 6 0 4-4 6-3 2-6-1-2-2Z"/>
    </defs>
    <ellipse cx="130" cy="106" rx="129" ry="95" fill="url(#room-light)"/>
    <ellipse cx="130" cy="177" rx="127" ry="22" fill="url(#room-floor)"/>
    <ellipse cx="130" cy="175" rx="73" ry="13" fill="#eeecff" stroke="#d7d3f6" stroke-width="2"/>
    <ellipse cx="130" cy="175" rx="65" ry="10" stroke="white" stroke-dasharray="3 4"/>
    <g transform="translate(130 18)">
      <path d="M-31 62V31a31 31 0 0 1 62 0v31Z" fill="url(#room-sky)" stroke="#d5d2f1" stroke-width="4"/>
      <path d="M-29 61V31a29 29 0 0 1 58 0v30" stroke="white" stroke-width="3"/>
      ${night?'<path d="M12 13a9 9 0 1 0 10 12 10 10 0 0 1-10-12" fill="#fff2b3"/><use href="#room-star" transform="translate(-10 18) scale(.44)" fill="#fff"/>':
        '<circle cx="12" cy="21" r="10" fill="#ffe9ab" opacity=".5"/><circle cx="12" cy="21" r="7" fill="#ffd583"/>'}
      <path d="M-27 33h24a5 5 0 0 0-6-5 8 8 0 0 0-15 0h-3Z" fill="#fff" opacity=".85"/>
      <path d="M0 3v55M-27 39h54" stroke="white" stroke-width="3"/>
    </g>
    <g transform="translate(25 65)">
      <rect width="46" height="4" rx="2" fill="url(#wood)"/>
      <path d="M5 4v4l6-4m30 0v4l-6-4" fill="#cfaf99"/>
      <path d="M4-1h11M6-5h10" stroke="#b9b4de" stroke-width="3"/>
      ${Array.from({length:books},(_,i)=>`<rect x="${17+i*4.4}" y="${-15+i%3*2}" width="4" height="${15-i%3*2}" rx="1" fill="${colors[i%6]}"/>`).join('')}
    </g>
    <g transform="translate(189 65)">
      <rect width="46" height="4" rx="2" fill="url(#wood)"/>
      <path d="M5 4v4l6-4m30 0v4l-6-4" fill="#cfaf99"/>
      ${earned.length?earned.slice(-4).map((a,i)=>`<g transform="translate(${6+i*11} -8)"><title>${a.name}</title>
        <path d="M0 3v4m-3 0h6" stroke="#d09a59" stroke-width="2"/>
        <use href="#room-star" transform="scale(.85)" fill="${i%2?'#f99cb0':'#ffca62'}"/></g>`).join(''):
        '<rect x="13" y="-18" width="19" height="18" rx="3" fill="white" stroke="#d6cfee" stroke-width="2"/><use href="#room-star" transform="translate(22.5 -9) scale(.85)" fill="#ffd77a"/>'}
    </g>
    <g transform="translate(10 91)">
      <path d="M8 30v32m34-32v30" stroke="#d7b9a9" stroke-width="4"/>
      <rect y="27" width="50" height="5" rx="2.5" fill="url(#wood)"/>
      <rect x="17" y="20" width="17" height="7" rx="2" fill="#bbb6de"/>
      <rect x="8" width="35" height="24" rx="6" fill="url(#porcelain)" stroke="#c5c1e4"/>
      <rect x="11" y="3" width="29" height="17" rx="4" fill="#545477"/>
      <path d="m17 8 4 4-4 3" stroke="#8beddf" stroke-width="2"/>
      <path class="terminal" d="M25 15h6" stroke="#8beddf" stroke-width="2"/>
    </g>
    <g transform="translate(223 104)">
      <rect x="-18" y="12" width="36" height="5" rx="2" fill="url(#wood)"/>
      <rect x="-12" y="-15" width="24" height="27" rx="4" fill="url(#porcelain)"/>
      <rect x="-8" y="-6" width="16" height="15" rx="2" fill="#756f93"/>
      <rect x="-12" y="-15" width="24" height="9" rx="4" fill="#ffc8bb"/>
      <circle cx="6" cy="-11" r="2" fill="#fff"/>
      <path d="M4 0q6 2 0 5" stroke="white" stroke-width="1.6"/>
      <path d="M-5-1H5v4a5 5 0 0 1-10 0Z" fill="#fff"/>
    </g>
    <g transform="translate(200 143)">
      <path d="M2 3v17m44-26v26" stroke="#d8b6a4" stroke-width="5"/>
      <rect y="1" width="46" height="15" rx="5" fill="url(#wood)"/>
      <rect y="-3" width="44" height="11" rx="5" fill="#fff" stroke="#e9dfed"/>
      <rect x="27" y="-8" width="17" height="7" rx="3.5" fill="#fce0d7"/>
      <rect width="29" height="14" y="-4" rx="4" fill="#9bdad4"/>
      <path d="M20-3V9m4-12V9" stroke="#d0f6ee" stroke-width="2"/>
    </g>
    <g transform="translate(33 158)">
      <ellipse cy="21" rx="17" ry="3" fill="#e6e3f5"/>
      <path stroke="#5da598" stroke-width="2" d="M0 0v-${11+growth*4}"/>
      ${Array.from({length:growth+2},(_,i)=>`<path transform="translate(0 ${-3-i*4}) scale(${i%2?-1:1} 1)" fill="${i%2?'#68bca6':'#92d2ac'}" d="M0 0Q1-12 13-12Q14-1 0 0Z"/>`).join('')}
      <path d="M-11 1h22L9 15q-1 6-9 6t-9-6Z" fill="url(#porcelain)"/>
      <rect x="-13" y="-1" width="26" height="5" rx="2.5" fill="#b4acde"/>
      <path d="M-4 9v1m8-1v1m-6 2q2 3 4 0" stroke="#6f679c" stroke-width="1.5"/>
    </g>
    <g class="room-cat">
      <ellipse cx="220" cy="186" rx="17" ry="3" fill="#ede8f7"/>
      <path d="M228 181q9 0 8-8" stroke="#eeba90" stroke-width="4"/>
      <ellipse cx="221" cy="180" rx="10" ry="6" fill="#f6cda3"/>
      <path d="M205 177v-11l6 4h5l5-4v11q0 6-8 6t-8-6Z" fill="#ffdaaf" stroke="#efbe98"/>
      <path d="M209 175v1m8-1v1m-5 2q1 2 2 0" stroke="#634f63" stroke-width="1.5"/>
    </g>
  </svg>`;
}
