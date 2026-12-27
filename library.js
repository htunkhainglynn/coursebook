import {user,client} from './cloud.js';
import {data,write,remove,events,sync} from './store.js';
import {sitePath} from './paths.js';
import {$,h,tasks,names} from './timer.js';

const path=id=>user.id+'/'+id+'.pdf';
const bucket=()=>client.storage.from('coursebook-pdf');
const documents=()=>Object.values(data.documents).filter(d=>!d.deleted);
async function parse(bytes){
  const src='./pdf.min.mjs';
  const pdf=await import(src);
  pdf.GlobalWorkerOptions.workerSrc=new URL('./pdf.worker.min.mjs',import.meta.url).href;
  return pdf.getDocument({data:bytes,isEvalSupported:false,disableAutoFetch:true,useWorkerFetch:false,isOffscreenCanvasSupported:false}).promise;
}
const openUrl=(id,task='')=>sitePath('/library/?book='+id+'&task='+encodeURIComponent(task));
export function library(){
  if(!user)return;
  const root=$('#private-library');
  function links(){
    for(const el of document.querySelectorAll('[data-book]')){
      const task=el.getAttribute('data-book');
      const m=data.mappings[task];
      if(m&&!m.deleted&&documents().some(d=>d.id===m.document)){
        el.innerHTML=`<a href="${openUrl(m.document,task)}">Open my PDF · pp. ${m.page}–${m.end}</a>`;
      }else el.innerHTML=`<a href="${sitePath('/library/?task='+encodeURIComponent(task))}">Link private PDF</a>`;
    }
  }
  links();events.addEventListener('change',links);
  if(!root)return;
  const params=new URLSearchParams(location.search);
  const task=tasks[params.get('task')];
  const id=params.get('book');
  const doc=documents().find(d=>d.id===id);
  root.innerHTML=`<p class="study-caption">Private to this account · PDF up to 50 MB. Only upload materials you may store here.</p>
   <label>Upload a PDF <input type="file" accept="application/pdf,.pdf"></label>
   <p role="status"></p><div class="library-list"></div><section class="pdf-reader"></section>`;
  const status=$('[role=status]',root);
  const list=$('.library-list',root);
  const input=$('input',root);
  const renderList=()=>{
    list.innerHTML=`${task?`<h2>${h(task.title)}</h2><p>Choose your edition. Check the printed page numbers before saving a range.</p>`:''}
      ${documents().map(d=>`<p><a href="${openUrl(d.id,task?.task)}">${h(d.title)}</a> · ${d.pages} pages</p>`).join('')}`;
  };
  renderList();events.addEventListener('change',renderList);
  input.onchange=async()=>{
    const file=input.files[0];if(!file)return;
    input.disabled=true;
    try{
      if(file.size>50000000)throw Error('The free upload limit is 50 MB. The file was left unchanged.');
      const bytes=await file.arrayBuffer();
      if(new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')throw Error('Choose a PDF file.');
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
      if(documents().some(d=>d.id===hash)){status.textContent='This PDF is already in your library.';return}
      status.textContent='Checking pages…';
      const pdf=await parse(bytes);const pages=pdf.numPages;await pdf.destroy();
      status.textContent='Uploading privately…';
      const {error}=await bucket().upload(path(hash),file,{upsert:false,contentType:'application/pdf',cacheControl:'0'});
      if(error&&String(error.statusCode)!=='409')throw error;
      write('documents',{id:hash,title:file.name.slice(0,300),pages,size:file.size});
      status.textContent=await sync()?'Saved privately.':'Uploaded. Metadata queued for sync.';
    }catch(e){status.textContent=e.message}finally{input.disabled=false;input.value=''}
  };
  if(!doc)return;
  const reader=$('.pdf-reader');
  const mapping=data.mappings[task?.task];
  const mapped=mapping&&!mapping.deleted&&mapping.document===id;
  const bookKey=task?id+':'+task.task:id;
  const start=mapped?mapping.page:1,end=mapped?mapping.end:doc.pages;
  const position=data.books[bookKey]?.page;
  reader.innerHTML=`<h2>${h(doc.title)}</h2>
    <div class="tools"><button data-prev>Previous</button><label>PDF page <input type="number" min="1" max="${doc.pages}" value="${start}"> / ${doc.pages}</label><button data-next>Next</button>
    ${task?`<button class="plain" data-time="${h(task.task)}">Time reading</button>`:''}</div>
    ${mapped?`<button data-jump class="plain">Assigned pages ${start}–${end}</button>`:''}
    <canvas aria-label="Private PDF page"></canvas>
    <details ${task&&!mapped?'open':''}><summary>Map assigned pages</summary>
    <form><select aria-label="Assigned reading">${Object.values(tasks).filter(t=>['readings','papers'].includes(t.kind)).map(t=>`<option value="${t.task}" ${task?.task===t.task?'selected':''}>${h(names[t.course]+' · '+t.title)}</option>`).join('')}</select>
    <label>First PDF page <input name="first" type="number" min="1" max="${doc.pages}" value="${start}" required></label>
    <label>Last PDF page <input name="last" type="number" min="1" max="${doc.pages}" value="${end}" required></label>
    <label><input type="checkbox" required> I checked both printed page numbers in this edition.</label>
    <button class="action">Save mapping</button></form></details><button class="plain" data-remove>Delete this PDF</button>`;
  const number=$('input',reader),canvas=$('canvas',reader);
  const form=$('form',reader);
  form.onsubmit=e=>{
    e.preventDefault();const taskId=$('select',form).value;
    const page=Number(form.elements.first.value),end=Number(form.elements.last.value);
    if(end<page){status.textContent='The last page must follow the first.';return}
    write('mappings',{id:taskId,document:id,page,end,verified:true});
    location.assign(openUrl(id,taskId));
  };
  $('[data-remove]',reader).onclick=async()=>{
    if(!confirm('Delete this PDF and its saved mappings?'))return;
    const {error}=await bucket().remove([path(id)]);
    if(error){status.textContent=error.message;return}
    for(const m of Object.values(data.mappings))if(m.document===id)remove('mappings',m.id);
    for(const key of Object.keys(data.books))if(key.startsWith(id))remove('books',key);
    remove('documents',id);await sync();location.assign(sitePath('/library/'));
  };
  async function open(){
    status.textContent='Opening private PDF…';
    const {data:file,error}=await bucket().download(path(id),{},{cache:'no-store'});
    if(error)throw error;
    const pdf=await parse(await file.arrayBuffer());
    status.textContent='';
    let busy=false;
    async function show(n){
      if(busy)return;
      busy=true;
      try{
        n=Math.min(doc.pages,Math.max(1,Math.floor(n)||1));number.value=n;
        const page=await pdf.getPage(n);
        const v=page.getViewport({scale:1});
        const viewport=page.getViewport({scale:Math.min(2.4,2200/Math.max(v.height,v.width))});
        canvas.width=viewport.width;canvas.height=viewport.height;
        await page.render({canvas,canvasContext:canvas.getContext('2d'),viewport}).promise;
        write('books',{id:bookKey,page:n});
      }catch(e){status.textContent=e.message}finally{busy=false}
    }
    $('[data-prev]',reader).onclick=()=>show(number.valueAsNumber-1);
    $('[data-next]',reader).onclick=()=>show(number.valueAsNumber+1);
    number.onchange=()=>show(number.valueAsNumber);
    if(mapped)$('[data-jump]',reader).onclick=()=>show(start);
    await show(position>=start&&position<=end?position:start);
    addEventListener('pagehide',()=>{canvas.width=0;pdf.destroy()},{once:true});
  }
  addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
  open().catch(e=>{status.textContent=e.message});
}
