{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const byCode=Object.fromEntries(E.map(e=>[e.code,e]));
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const blankPage=()=>({slots:Array(10).fill(null),used:Array(10).fill(false)});
let S={inst:{name:'',cert:'',dateType:'Exp',exp:'',showName:true},stu:{name:'',grade:'',certno:'',mm:''},
  opts:{header:true,dx:0,dy:0.10,outline:false},pages:[blankPage()],cur:0,sel:0};
try{const s=JSON.parse(localStorage.getItem('cfiLabels.v2')||'null');if(s&&s.pages)S={...S,...s};
  else{const o=JSON.parse(localStorage.getItem('cfiLabels.v1')||'null');if(o&&o.pages){S.inst=o.inst||S.inst;S.pages=o.pages;S.stu={...S.stu,name:(o.stu||{}).name||'',mm:(o.stu||{}).mm||''};}}}catch(e){}
let marking=false,picking=false,query='';
const save=()=>{try{localStorage.setItem('cfiLabels.v2',JSON.stringify(S));}catch(e){}};
const page=()=>S.pages[S.cur];

// ---- form bindings
const bind=(id,obj,key,conv=v=>v,back=v=>v)=>{const el=$(id);el.value=back(S[obj][key]);el.addEventListener('input',()=>{S[obj][key]=conv(el.value);save();renderSheet();});};
bind('iName','inst','name');bind('iCert','inst','cert');bind('iType','inst','dateType');bind('iExp','inst','exp');
bind('iShow','inst','showName',v=>v==='1',v=>v===false?'0':'1');
bind('sName','stu','name');bind('sMM','stu','mm');
const syncAc=()=>window.__syncAc();
const AIRCRAFT=['Cessna 172S','Tecnam P-Mentor','Tecnam P2010','Cessna 172N','Diamond DA42 Twin Star'];
{const sel=$('sAc');sel.innerHTML='<option value="">None (leave blank)</option>'+AIRCRAFT.map(x=>`<option>${x}</option>`).join('')+'<option value="__custom">Other (type below)…</option>';
  window.__syncAc=()=>{const custom=S.stu.mm&&!AIRCRAFT.includes(S.stu.mm)||S.stu.acCustom;sel.value=custom?'__custom':(S.stu.mm||'');$('sMMwrap').hidden=!custom;};
  if(S.stu.mm===undefined||S.stu.mm===null)S.stu.mm='';__syncAc();
  sel.onchange=()=>{if(sel.value==='__custom'){S.stu.acCustom=true;S.stu.mm=AIRCRAFT.includes(S.stu.mm)?'':S.stu.mm;$('sMM').value=S.stu.mm;$('sMMwrap').hidden=false;$('sMM').focus();}
    else{S.stu.acCustom=false;S.stu.mm=sel.value;$('sMM').value='';$('sMMwrap').hidden=true;}save();};}
{const order=['auto','light','dark'],b=$('theme');let t='auto';try{t=localStorage.getItem('cfiTheme')||'auto';}catch(e){}
  const apply=()=>{if(t==='auto')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=t;b.textContent=(innerWidth<600?'◐ ':'Theme: ')+t[0].toUpperCase()+t.slice(1);};
  apply();b.onclick=()=>{t=order[(order.indexOf(t)+1)%3];try{localStorage.setItem('cfiTheme',t);}catch(e){}apply();};}
bind('oHead','opts','header',v=>v==='1',v=>v===false?'0':'1');
bind('oOut','opts','outline',v=>v==='1',v=>v?'1':'0');
if(!S.inst.cert) $('instCard').open=true;

// ---- printers
const armDel=(btn,fn)=>{if(btn.dataset.arm){delete btn.dataset.arm;btn.textContent='Remove';fn();}else{btn.dataset.arm=1;btn.textContent='Sure?';setTimeout(()=>{delete btn.dataset.arm;btn.textContent='Remove';},3000);}};
if(!Array.isArray(S.printers)||!S.printers.length){S.printers=[{name:'My printer',dx:+S.opts.dx||0,dy:S.opts.dy==null?0.1:+S.opts.dy,face:'',edge:''}];S.printer=0;}
if(!(S.printer>=0&&S.printer<S.printers.length))S.printer=0;
const pr=()=>S.printers[S.printer];
const r2=v=>Math.round(v*100)/100;
function loadHint(p){const f={up:'face UP',down:'face DOWN'}[p.face],ed={top:'top edge first',bottom:'bottom edge first'}[p.edge];
  return (f||ed)?`Load labels <b>${[f,ed].filter(Boolean).join(', ')}</b>`:'<span>Loading direction not set</span>';}
function renderPrinters(){
  const opts=S.printers.map((p,k)=>`<option value="${k}">${esc(p.name||'Printer '+(k+1))}</option>`).join('');
  $('pList').innerHTML=opts;$('pQuick').innerHTML=opts;$('pList').value=$('pQuick').value=String(S.printer);
  const p=pr();$('pName').value=p.name||'';$('oDx').value=r2(p.dx||0);$('oDy').value=r2(p.dy||0);$('pFace').value=p.face||'';$('pEdge').value=p.edge||'';
  $('pDel').disabled=S.printers.length<2;$('pHint').innerHTML=loadHint(p)+` · shift ${r2(p.dy||0)}″ down, ${r2(p.dx||0)}″ right`;
}
const pickPrinter=v=>{S.printer=+v;save();renderPrinters();flash(`Printing on ${pr().name}.`);};
$('pList').onchange=ev=>pickPrinter(ev.target.value);$('pQuick').onchange=ev=>pickPrinter(ev.target.value);
$('pName').oninput=ev=>{pr().name=ev.target.value;save();const t=esc(ev.target.value||'Printer '+(S.printer+1));$('pList').options[S.printer].innerHTML=t;$('pQuick').options[S.printer].innerHTML=t;};
$('oDx').oninput=ev=>{pr().dx=+ev.target.value||0;save();renderPrinters();};
$('oDy').oninput=ev=>{pr().dy=+ev.target.value||0;save();renderPrinters();};
$('pFace').onchange=ev=>{pr().face=ev.target.value;save();renderPrinters();};
$('pEdge').onchange=ev=>{pr().edge=ev.target.value;save();renderPrinters();};
$('pAdd').onclick=()=>{S.printers.push({name:S.printers.length===1?'Work':'Printer '+(S.printers.length+1),dx:0,dy:0.1,face:'',edge:''});S.printer=S.printers.length-1;save();renderPrinters();$('pName').focus();$('pName').select();};
$('pDel').onclick=()=>{if(S.printers.length<2)return;armDel($('pDel'),()=>{S.printers.splice(S.printer,1);S.printer=0;save();renderPrinters();flash('Printer removed.');});};
$('mApply').onclick=()=>{const g=id=>$(id).value===''?null:+$(id).value,t=g('mT'),b=g('mB'),l=g('mL'),rr=g('mR');
  if((t==null||b==null)&&(l==null||rr==null)){flash('Enter the top and bottom gaps (and/or left and right).',1);return;}
  const p=pr();let msg=[];
  if(t!=null&&b!=null){const d=(b-t)/2;p.dy=r2((p.dy||0)+d);msg.push(`${Math.abs(r2(d))}″ ${d>=0?'down':'up'}`);}
  if(l!=null&&rr!=null){const d=(rr-l)/2;p.dx=r2((p.dx||0)+d);msg.push(`${Math.abs(r2(d))}″ ${d>=0?'right':'left'}`);}
  ['mT','mB','mL','mR'].forEach(id=>$(id).value='');save();renderPrinters();flash(`${p.name}: moved ${msg.join(' and ')}. Print another test to confirm.`);};
$('oTest').onclick=()=>{if(!window.jspdf){flash('PDF library is still loading.',1);return;}
  const p=pr();savePdf(buildOrientationPdf(window.jspdf.jsPDF,p),`printer-test-${(p.name||'printer').replace(/[^\w-]+/g,'-')}.pdf`,'Test page ready. Print at 100% on plain paper.');};

// ---- saved instructors & students
if(!Array.isArray(S.cfis)){S.cfis=[];if(S.inst.name||S.inst.cert)S.cfis.push({...S.inst});}
if(!Array.isArray(S.students))S.students=[];
const setVal=(id,v)=>{$(id).value=v;};
function loadInst(p){S.inst={name:p.name||'',cert:p.cert||'',dateType:p.dateType||'Exp',exp:p.exp||'',showName:p.showName!==false};
  setVal('iName',S.inst.name);setVal('iCert',S.inst.cert);setVal('iType',S.inst.dateType);setVal('iExp',S.inst.exp);setVal('iShow',S.inst.showName?'1':'0');}
function loadStu(p){S.stu={...S.stu,name:p.name||'',mm:p.mm||'',acCustom:false};setVal('sName',S.stu.name);setVal('sMM',AIRCRAFT.includes(S.stu.mm)?'':S.stu.mm);syncAc();}
const sameInst=(a,b)=>(a.cert&&b.cert)?a.cert.trim().toLowerCase()===b.cert.trim().toLowerCase():(a.name||'').trim().toLowerCase()===(b.name||'').trim().toLowerCase();
const sameStu=(a,b)=>(a.name||'').trim().toLowerCase()===(b.name||'').trim().toLowerCase();
function renderLists(){
  const il=S.cfis.findIndex(c=>sameInst(c,S.inst)), sl=S.students.findIndex(s=>sameStu(s,S.stu));
  $('iList').innerHTML=`<option value="">${S.cfis.length?'Pick a saved instructor…':'No saved instructors yet'}</option>`+S.cfis.map((c,k)=>`<option value="${k}">${esc(c.name||'(no name)')}${c.cert?' · '+esc(c.cert):''}</option>`).join('');
  $('iList').value=il>=0?String(il):'';
  $('sList').innerHTML=`<option value="">${S.students.length?'Pick a saved student…':'No saved students yet'}</option>`+S.students.map((s,k)=>`<option value="${k}">${esc(s.name)}${s.mm?' · '+esc(s.mm):''}</option>`).join('');
  $('sList').value=sl>=0?String(sl):'';
  $('iDel').disabled=il<0;$('sDel').disabled=sl<0;
}
$('iList').onchange=ev=>{const v=ev.target.value;if(v==='')return;loadInst(S.cfis[+v]);save();renderLists();renderSheet();flash(`Instructor: ${S.inst.name||S.inst.cert}.`);};
$('sList').onchange=ev=>{const v=ev.target.value;if(v==='')return;loadStu(S.students[+v]);save();renderLists();flash(`Student: ${S.stu.name}. New labels will use this name.`);};
$('iSave').onclick=()=>{if(!S.inst.name&&!S.inst.cert){flash('Enter a name or CFI number first.',1);$('instCard').open=true;return;}
  const k=S.cfis.findIndex(c=>sameInst(c,S.inst));if(k>=0)S.cfis[k]={...S.inst};else S.cfis.push({...S.inst});
  S.cfis.sort((a,b)=>(a.name||'').localeCompare(b.name||''));save();renderLists();flash(k>=0?'Instructor updated.':'Instructor saved.');};
$('sSave').onclick=()=>{if(!S.stu.name){flash('Enter the student name first.',1);return;}
  const rec={name:S.stu.name.trim(),mm:S.stu.mm||''};const k=S.students.findIndex(s=>sameStu(s,rec));if(k>=0)S.students[k]=rec;else S.students.push(rec);
  S.students.sort((a,b)=>a.name.localeCompare(b.name));save();renderLists();flash(k>=0?'Student updated.':'Student saved.');};
$('iDel').onclick=()=>armDel($('iDel'),()=>{S.cfis=S.cfis.filter(c=>!sameInst(c,S.inst));save();renderLists();flash('Instructor removed from the list.');});
$('sDel').onclick=()=>armDel($('sDel'),()=>{S.students=S.students.filter(s=>!sameStu(s,S.stu));save();renderLists();flash('Student removed from the list.');});
['iName','iCert','sName'].forEach(id=>$(id).addEventListener('input',renderLists));
$('sAc').addEventListener('change',renderLists);


function newEntry(code){
  const st=S.stu, vals={name:st.name,mm:st.mm};
  if(st.name) vals.nameCert=`${st.name}, Pilot Certificate No. __________`;
  return {code,vals,date:'',custom:null,lim:'',title:''};
}
function nextFree(pi,from){
  for(let p=pi;p<S.pages.length;p++){const pg=S.pages[p];for(let i=(p===pi?from:0);i<10;i++) if(!pg.slots[i]&&!pg.used[i]) return [p,i];}
  S.pages.push(blankPage());return [S.pages.length-1,0];
}
function place(code){
  const pg=page();let [p,i]=(!pg.slots[S.sel]&&!pg.used[S.sel])?[S.cur,S.sel]:nextFree(S.cur,S.sel);
  S.pages[p].slots[i]=newEntry(code);S.cur=p;S.sel=i;picking=false;query='';save();renderAll();
}
function placeBundle(codes){
  let p=S.cur,i=S.sel;
  for(const c of codes){[p,i]=nextFree(p,i);S.pages[p].slots[i]=newEntry(c);}
  S.cur=p;S.sel=i;picking=false;save();renderAll();flash(`Added ${codes.join(', ')}.`);
}

// ---- editor
function renderEditor(){
  const ed=$('editor'),pg=page(),e=pg.slots[S.sel],n=S.sel+1;
  if(pg.used[S.sel]){ed.innerHTML=`<div class="slothead"><h2>Label #${n}</h2><span class="pill">Used</span></div><p class="hint">Marked as already peeled off. It won't print.</p><button id="unuse">Mark as available</button>`;
    $('unuse').onclick=()=>{pg.used[S.sel]=false;save();renderAll();};return;}
  if(!e||picking){
    const q=query.toLowerCase();
    const items=GROUPS.map(([g,gl])=>{const its=E.filter(x=>x.group===g&&(!q||(x.code+' '+x.title+' '+x.ref+' '+x.text).toLowerCase().includes(q)));
      return its.length?`<div class="grp">${esc(gl)}</div>`+its.map(x=>`<button class="item" data-c="${x.code}"><b>${x.code}</b><span>${esc(x.title)}<small>${esc(refLabel(x.ref))}</small></span></button>`).join(''):'';}).join('');
    ed.innerHTML=`<div class="slothead"><h2>Label #${n}: choose an endorsement</h2>${e?'<button class="ghost" id="cancel">Cancel</button>':''}</div>
      <button class="pri" id="customBtn" style="width:100%;margin-bottom:8px">+ Custom label (your own text)</button>
      <input id="q" type="search" placeholder="Search: solo, 61.87, tailwheel, A.6…" value="${esc(query)}" aria-label="Search endorsements">
      <div class="list" id="list">${items||'<p class="hint" style="padding:10px">No match.</p>'}</div>
      <p class="hint">Quick sets fill the next free labels from #${n}:</p>
      <div class="bund">${BUNDLES.map(([nm,cs],k)=>`<button data-b="${k}" title="${cs.join(', ')}">${esc(nm)}</button>`).join('')}</div>`;
    const qi=$('q');qi.oninput=()=>{query=qi.value;const pos=qi.selectionStart;renderEditor();const q2=$('q');q2.focus();q2.setSelectionRange(pos,pos);};
    ed.querySelectorAll('.item').forEach(b=>b.onclick=()=>place(b.dataset.c));
    ed.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>placeBundle(BUNDLES[+b.dataset.b][1]));
    $('customBtn').onclick=()=>place('CUSTOM');
    if($('cancel')) $('cancel').onclick=()=>{picking=false;renderEditor();};
    return;
  }
  const endo=endoOf(e,byCode),isC=e.code==='CUSTOM',fl=isC?[]:fields(endo.text).filter(f=>!f.optional);
  const LBL={name:'Pilot name',grade:'Certificate grade',certno:'Certificate no.',mm:'Make/model',nameCert:'Name, Pilot Certificate No.',date:'Date in text'};
  const inputs=fl.map((f,ix)=>{const id='f_'+ix,lab=LBL[f.key]||f.ph.replace(/^./,c=>c.toUpperCase());
    return `<div class="${lab.length>28?'full':''}"><label for="${id}">${esc(lab)}</label><input id="${id}" type="${f.key==='date'?'date':'text'}" ${f.key==='mm'?'list="acList"':''} data-k="${esc(f.key)}" value="${esc(e.vals[f.key]||'')}"></div>`;}).join('')+`<datalist id="acList">${AIRCRAFT.map(x=>`<option value="${x}">`).join('')}</datalist>`;
  const custBlock=isC?`<div class="full"><label for="cTitle">Title line (optional)</label><input id="cTitle" value="${esc(e.title||'')}" placeholder="e.g. Pre-solo phase check"></div>
      <div class="full"><label for="cText">Endorsement text</label><textarea id="cText" placeholder="I certify that…">${esc(e.custom||'')}</textarea></div>`:'';
  ed.innerHTML=`<div class="slothead"><h2>Label #${n}: ${isC?'Custom':endo.code}</h2><button class="ghost" id="change">Change</button></div>
    ${isC?'':`<div style="font-weight:600">${esc(endo.title)}</div><div class="hint" style="margin:0">${esc(refLabel(endo.ref))}</div>`}
    ${endo.note?`<div class="note">${esc(endo.note)}</div>`:''}
    <div class="grid2">${custBlock}${inputs}
      <div class="full"><label for="fLim">Limitations (optional)</label><input id="fLim" value="${esc(e.lim||'')}" placeholder="e.g. Winds not to exceed 10 kt, 5 kt crosswind"></div>
      <div class="full"><label for="fDate">Date signed</label><div class="row"><button id="dBlank" class="${e.date?'':'on'}">Blank</button><button id="dToday" class="${e.date&&e.date===today()?'on':''}">Today</button><input id="fDate" type="date" value="${esc(e.date||'')}" style="flex:1;width:auto"></div></div>
    </div>
    <div class="preview" id="pv"></div>
    ${isC?'':`<details style="margin-top:8px" id="wd" ${e.custom?'open':''}><summary class="hint" style="cursor:pointer">Edit wording by hand</summary>
      <textarea id="cust">${esc(e.custom||'')}</textarea><button class="ghost" id="reset">Reset to AC wording</button></details>`}
    <p class="hint">Empty blanks print as lines to write in.</p>
    <div class="row" style="margin-top:8px"><button id="dup">Copy to next free label</button><button id="del">Clear label</button></div>`;
  const upd=()=>{$('pv').textContent=resolveText(e,endo);save();renderSheet();};
  ed.querySelectorAll('[data-k]').forEach(inp=>inp.oninput=()=>{e.vals[inp.dataset.k]=inp.value;upd();});
  const setDate=v=>{e.date=v;$('fDate').value=v;$('dBlank').classList.toggle('on',!v);$('dToday').classList.toggle('on',!!v&&v===today());upd();};
  $('fDate').oninput=ev=>setDate(ev.target.value);$('dBlank').onclick=()=>setDate('');$('dToday').onclick=()=>setDate(today());
  $('fLim').oninput=ev=>{e.lim=ev.target.value;upd();};
  if(isC){$('cTitle').oninput=ev=>{e.title=ev.target.value;upd();};$('cText').oninput=ev=>{e.custom=ev.target.value;upd();};}
  else{
    const acText=()=>resolveText({...e,custom:null,lim:''},endo);
    $('wd').addEventListener('toggle',()=>{if($('wd').open&&!e.custom){e.custom=acText();$('cust').value=e.custom;upd();}});
    $('cust').oninput=ev=>{e.custom=ev.target.value||null;upd();};
    $('reset').onclick=()=>{e.custom=null;$('cust').value='';$('wd').open=false;upd();};
  }
  $('change').onclick=()=>{picking=true;renderEditor();};
  $('del').onclick=()=>{pg.slots[S.sel]=null;save();renderAll();};
  $('dup').onclick=()=>{const [p,i]=nextFree(S.cur,S.sel);S.pages[p].slots[i]=JSON.parse(JSON.stringify(e));S.cur=p;S.sel=i;save();renderAll();};
  $('pv').textContent=resolveText(e,endo);
}

// ---- sheet
function labelHTML(pg,i){
  const col=i%2,row=Math.floor(i/2),pos=`left:${AV.left+col*AV.colPitch}in;top:${AV.top+row*AV.rowPitch}in`,sel=i===S.sel?' sel':'';
  if(pg.used[i]) return `<div class="lbl used${sel}" data-i="${i}" style="${pos}"><span class="num">#${i+1}</span>Used</div>`;
  const e=pg.slots[i];
  if(!e) return `<div class="lbl empty${sel}" data-i="${i}" style="${pos}"><span class="num">#${i+1}</span>Label #${i+1} · empty</div>`;
  const endo=endoOf(e,byCode),hd=headLine(endo);
  return `<div class="lbl${sel}" data-i="${i}" style="${pos}"><span class="num">#${i+1}</span>
    ${S.opts.header!==false&&hd?`<div class="lh">${esc(hd)}</div>`:''}
    <div class="lb">${esc(resolveText(e,endo))}</div>
    <div class="lf"><div class="sig">Signature<i></i>Date<span class="d">${e.date?esc(fmtDate(e.date)):'&nbsp;'}</span></div><div>${esc(footWho(S.inst))}</div></div></div>`;
}
function fit(){
  document.querySelectorAll('.lbl').forEach(l=>{const h=l.querySelector('.lh'),b=l.querySelector('.lb');if(!b)return;
    const fitBody=()=>{let fs=9.5;b.style.fontSize=fs+'pt';while(b.scrollHeight>b.clientHeight+1&&fs>4.5){fs-=.25;b.style.fontSize=fs+'pt';}return fs;};
    if(!h){fitBody();return;}
    let hs=8.5;h.style.fontSize=hs+'pt';while(h.scrollWidth>h.clientWidth+1&&hs>5.5){hs-=.25;h.style.fontSize=hs+'pt';}
    let bs=fitBody();
    while(bs<7&&hs>6.3){hs=Math.max(6.3,hs-.5);h.style.fontSize=hs+'pt';bs=fitBody();}
  });
}
function renderSheet(){
  const pg=page(),st=$('stage');
  st.innerHTML=`<div class="sheet" id="sheet">${pg.slots.map((_,i)=>labelHTML(pg,i)).join('')}</div>`;
  scale();fit();
  st.querySelectorAll('.lbl').forEach(l=>l.onclick=()=>{const i=+l.dataset.i;
    if(marking){if(pg.slots[i]&&!pg.used[i]){flash(`Label #${i+1} has an endorsement on it. Clear it first.`,1);return;}pg.used[i]=!pg.used[i];}
    else{S.sel=i;picking=false;if(innerWidth<900)setTimeout(()=>$('editor').scrollIntoView({behavior:'smooth',block:'start'}),50);}
    save();renderAll();});
}
function scale(){const st=$('stage'),sh=$('sheet');if(!sh)return;const k=Math.min(1,st.clientWidth/(8.5*96));sh.style.transform=`scale(${k})`;st.style.height=(11*96*k)+'px';}
const ro=new ResizeObserver(scale);ro.observe($('stage'));
function renderTabs(){
  $('tabs').innerHTML=S.pages.map((p,k)=>`<button class="${k===S.cur?'cur':''}" data-p="${k}">Sheet ${k+1}</button>`).join('')+`<button data-p="new" title="Add sheet">+</button>`+(S.pages.length>1?`<button data-p="del" title="Remove this sheet">−</button>`:'');
  $('tabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{const v=b.dataset.p;
    if(v==='new'){S.pages.push(blankPage());S.cur=S.pages.length-1;S.sel=0;}
    else if(v==='del'){S.pages.splice(S.cur,1);S.cur=Math.max(0,S.cur-1);S.sel=0;}
    else{S.cur=+v;S.sel=0;}picking=false;save();renderAll();});
}
function renderAll(){renderTabs();renderSheet();renderEditor();$('mark').classList.toggle('on',marking);}
let ft;function flash(t,err){const m=$('msg');m.textContent=t;m.className='msg'+(err?' err':'');clearTimeout(ft);ft=setTimeout(()=>{m.textContent='';},5000);}

$('mark').onclick=()=>{marking=!marking;renderAll();flash(marking?'Click the labels already used on your sheet, then click "Mark used labels" again.':'');};
$('clr').onclick=()=>{const b=$('clr');if(b.dataset.arm){S.pages[S.cur]=blankPage();S.sel=0;delete b.dataset.arm;b.textContent='Clear sheet';save();renderAll();}
  else{b.dataset.arm=1;b.textContent='Tap again to clear';setTimeout(()=>{delete b.dataset.arm;b.textContent='Clear sheet';},3000);}};

let dl=null;
(async()=>{try{if(window.claude&&claude.use) dl=await claude.use('downloads');}catch(e){}})();
async function savePdf(doc,name,okMsg){
  const blob=doc.output('blob');
  try{
    if(dl){await dl.save({filename:name,data:blob});flash(okMsg);return;}
    const url=URL.createObjectURL(blob);const w=window.open(url,'_blank');
    if(!w){const a=document.createElement('a');a.href=url;a.download=name;a.click();}
    flash(okMsg);
  }catch(err){flash(err&&err.code==='declined'?'Download cancelled.':'This view could not save the file. Open the page full screen and try again.',1);}
}
$('pdf').onclick=async()=>{
  if(!window.jspdf){flash('PDF library is still loading. Try again in a moment.',1);return;}
  const p=pr(),o={...S.opts,dx:p.dx||0,dy:p.dy||0};
  const {doc,count}=buildPdf(window.jspdf.jsPDF,S.pages,S.inst,o,byCode);
  if(!count&&!S.opts.outline){flash('No endorsements placed yet.',1);return;}
  const f={up:'face up',down:'face down'}[p.face],ed={top:'top edge first',bottom:'bottom edge first'}[p.edge];
  await savePdf(doc,`endorsement-labels-${today()}.pdf`,`PDF ready for ${p.name}: ${count} label${count===1?'':'s'}. Print at 100%.${(f||ed)?' Load the sheet '+[f,ed].filter(Boolean).join(', ')+'.':''}`);
};
renderAll();renderLists();renderPrinters();
document.fonts&&document.fonts.ready.then(fit);
}
