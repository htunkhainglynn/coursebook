// @ts-check
/** @template {HTMLElement} T @param {string} selector @returns {T} */
function one(selector) { return /** @type {T} */ (document.querySelector(selector)); }
/** @param {string} selector */
function all(selector) { return /** @type {NodeListOf<HTMLElement>} */(document.querySelectorAll(selector)); }
const tasks = /** @type {Record<string,string[]>} */ (window['courseTasks']);
import {guest} from './cloud.js';
import {base,sitePath} from './paths.js';
import { data,events,read,put,write } from './store.js';
const {course,lecture} = document.body.dataset;
if (!guest && course && lecture) write('resume',{id:course,url:location.pathname.slice(base.length)},false);
const catalogItems=window['studyCatalog'].tasks;
const checkboxes = /** @type {NodeListOf<HTMLInputElement>} */(document.querySelectorAll('input[data-task]'));
function refresh() {
  for (const box of checkboxes) {
    box.checked=!!data.completions[box.dataset.task]?.done;
    box.disabled=guest;
    const label=box.closest('.mark')?.querySelector(':scope > span');
    if (label) label.textContent=box.checked?'Completed':'Mark as complete';
  }
  for (const panel of all('[data-progress]')) {
    const id=panel.dataset.progress;
    const count=tasks[id].filter(key=>data.completions[id+':'+key]?.done).length;
    panel.querySelector('progress').value=count;
    const pct=count===tasks[id].length?100:Math.min(99,Math.round(count*100/tasks[id].length));
    panel.querySelector('.completion').textContent=pct+'%';
    panel.title=count+' of '+tasks[id].length+' study items complete';
  }
  for (const link of /** @type {NodeListOf<HTMLAnchorElement>} */(document.querySelectorAll('a[data-resume]'))) {
    const path=data.resume[link.dataset.resume]?.url;
    const prefix=link.pathname.slice(base.length).split('/lectures/')[0]+'/lectures/';
    if (path?.startsWith(prefix) && /^\d+(\.\d+)?\/$/.test(path.slice(prefix.length))) {
      link.href=sitePath(path);
      link.hidden=false;
      link.querySelector('span').textContent='Resume lecture '+Number(path.slice(prefix.length,-1));
    }
  }
}
for (const box of checkboxes) box.addEventListener('change',()=>{
  const id=box.dataset.task, t=catalogItems[id];
  write('completions',{id,done:box.checked,at:Date.now(),title:t.title,url:t.url});
  if(box.checked)events.dispatchEvent(new CustomEvent('finish',{detail:t}));
  refresh();
});
one('.mark')?.querySelector(':scope > span')?.addEventListener('click',()=>one('.mark input').click());
refresh();
document.body.dataset.progressReady='true';
events.addEventListener('change',refresh);
window.addEventListener('pageshow',refresh);

function layout(mode) {
  const list=one('#courses');
  if (!list) return;
  list.classList.toggle('grid',mode==='grid');
  for (const btn of all('[data-layout]')) btn.setAttribute('aria-pressed',String(btn.dataset.layout===mode));
}
layout(read('coursebook:v1:layout')||'list');
for (const btn of all('[data-layout]')) btn.onclick=()=>{
  put('coursebook:v1:layout',btn.dataset.layout);
  layout(btn.dataset.layout);
};

const sidebar=one('#sidebar'), menu=one('#menu'), shade=one('.scrim');
const small=matchMedia('(max-width: 800px)');
function navigation(open) {
  document.body.classList.toggle('nav-open',open);
  one('main').inert=open;
  one('header').inert=open;
  sidebar.inert=small.matches && !open;
  shade.hidden=!open;
  menu.setAttribute('aria-expanded',String(open));
  if (open) one('[data-close]').focus();
  else if (small.matches) menu.focus({preventScroll:true});
}
sidebar.inert=small.matches;
menu.onclick=()=>navigation(true);
one('[data-close]').onclick=shade.onclick=()=>navigation(false);
small.addEventListener('change',()=>navigation(false));

/** @type {HTMLDialogElement} */
const dialog=one('dialog');
/** @type {HTMLInputElement} */
const query=one('#query');
const results=one('.results');
/** @type {{title:string, label:string, url:string}[]} */
let entries=[];
function showResults() {
  const words=query.value.trim().toLowerCase().split(/\s+/);
  const matches=entries.filter(x=>words.every(w=>(x.title+' '+x.label).toLowerCase().includes(w))).slice(0,30);
  results.replaceChildren();
  for (const item of matches) {
    const a=document.createElement('a'), detail=document.createElement('small');
    a.href=sitePath(item.url);
    detail.textContent=item.label;
    a.append(detail,item.title);
    a.onclick=()=>dialog.close();
    results.append(a);
  }
  if (!matches.length) results.textContent='No matches. Try a course name or topic.';
}
async function openSearch() {
  if (document.body.classList.contains('nav-open')) navigation(false);
  dialog.showModal();
  query.value='';
  query.focus();
  if (!entries.length) {
    results.textContent='Loading…';
    try {
      const response=await fetch(sitePath('/search.json'));
      if (!response.ok) throw Error();
      entries=await response.json();
    } catch {
      results.textContent='Search is unavailable. Check your connection and reopen search.';
      return;
    }
  }
  showResults();
}
for (const button of all('[data-search]')) button.onclick=openSearch;
one('[data-dismiss]').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{ if(e.target===dialog) dialog.close(); });
query.oninput=showResults;
query.onkeydown=e=>{
  const first=results.querySelector('a');
  if(e.key==='Enter') first?.click();
  if(e.key==='ArrowDown'){e.preventDefault();first?.focus();}
};
results.onkeydown=e=>{
  const a=/** @type {HTMLElement} */(e.target);
  if(e.key==='ArrowDown'||e.key==='ArrowUp') {
    e.preventDefault();
    const move=e.key==='ArrowDown'?a.nextElementSibling:(a.previousElementSibling||query);
    if (move instanceof HTMLElement) move.focus();
  }
};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && document.body.classList.contains('nav-open')) navigation(false);
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k') {
    e.preventDefault();
    if(!dialog.open) openSearch();
    else query.focus();
  }
});
if (!/Mac|iPhone|iPad/.test(navigator.platform)) one('kbd').textContent='Ctrl K';
