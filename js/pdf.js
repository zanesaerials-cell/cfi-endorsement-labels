// Shared helpers: placeholder resolution + PDF builder (Avery 8163: 2" x 4", 10 per letter sheet)
const AV = {top:0.5, left:0.15625, w:4, h:2, colPitch:4.1875, rowPitch:2};
function phKey(ph){
  const l=ph.toLowerCase().trim();
  if(l.includes('pilot certificate no')) return 'nameCert';
  if(l.startsWith('first name, mi, last name')||l==='pilot name') return 'name';
  if(l==='grade of pilot certificate'||l==='pilot certificate') return 'grade';
  if(l==='certificate number'||l==='') return 'certno';
  if(l==='m/m'||l.startsWith('make and model')) return 'mm';
  if(l==='date') return 'date';
  return 'x:'+l;
}
function isOptional(ph){return /list any applicable|list all conditions|^optional$/i.test(ph.trim());}
function fields(text){
  const out=[],seen=new Set();
  for(const m of text.matchAll(/\[([^\[\]]*)\]/g)){const k=phKey(m[1]);if(!seen.has(k)){seen.add(k);out.push({key:k,ph:m[1],optional:isOptional(m[1])});}}
  return out;
}
function fmtDate(iso){if(!iso)return '';const [y,m,d]=iso.split('-');return `${m}/${d}/${y}`;}
function limText(e){return (e.lim||'').trim().replace(/\.$/,'');}
function resolveText(e, endo){
  const lim=limText(e);
  if(e.custom!=null && e.custom!==''){
    let t=e.custom.trim();
    if(lim && !t.includes(lim)) t+=(/[.!?]$/.test(t)?' ':'. ')+'Limitations: '+lim+'.';
    return t;
  }
  let usedLim=false;
  let t=endo.text.replace(/\[([^\[\]]*)\]/g,(all,ph,off,src)=>{
    const k=phKey(ph);
    if(isOptional(ph)){ if(lim){usedLim=true;return (/:\s*$/.test(src.slice(0,off))?'':'Limitations: ')+lim+'.';} return ''; }
    let v=(e.vals[k]||'').trim();
    if(k==='date'&&v&&/^\d{4}-\d\d-\d\d$/.test(v)) v=fmtDate(v);
    return v||'__________';
  });
  t=t.replace(/(following conditions|Limitations):\s*(\.|$)/g,'$1: None.');
  t=t.replace(/\s+\./g,'.').replace(/\.\./g,'.').replace(/\s{2,}/g,' ').trim();
  if(lim && !usedLim) t+=(/[.!?]$/.test(t)?' ':'. ')+'Limitations: '+lim+'.';
  return t;
}
function refLabel(ref){return /^(SFAR|FAA|49)/.test(ref)?ref:'14 CFR '+ref;}
function headLine(endo){if(endo.code==='CUSTOM')return endo.title||'';return `${endo.code}  ${endo.title}  ·  ${refLabel(endo.ref)}`;}
function endoOf(e,byCode){return e.code==='CUSTOM'?{code:'CUSTOM',title:(e.title||'').trim(),ref:'',text:'',note:''}:byCode[e.code];}
function footWho(inst){
  const p=[];
  if(inst.showName!==false && inst.name) p.push(inst.name);
  p.push('CFI '+(inst.cert||'__________'));
  p.push((inst.dateType||'Exp')+' '+(inst.exp?fmtDate(inst.exp):'__________'));
  return p.join('  ·  ');
}
function pdfSafe(s){return s.replace(/[–—]/g,'-').replace(/≤/g,'<=').replace(/≥/g,'>=').replace(/[“”]/g,'"').replace(/[‘’]/g,"'");}

function buildPdf(jsPDF, pages, inst, opts, byCode){
  const doc=new jsPDF({unit:'in',format:'letter',orientation:'portrait'});
  const pad=0.11, small=6.3, lh=f=>f*1.18/72;
  let first=true, count=0;
  for(const pg of pages){
    if(!pg.slots.some((s,i)=>s&&!pg.used[i]) && !opts.outline) continue;
    if(!first) doc.addPage('letter','portrait'); first=false;
    for(let i=0;i<10;i++){
      const col=i%2,row=Math.floor(i/2);
      const x=AV.left+col*AV.colPitch+(+opts.dx||0), y=AV.top+row*AV.rowPitch+(+opts.dy||0);
      if(opts.outline){doc.setDrawColor(170);doc.setLineWidth(0.005);doc.roundedRect(x,y,AV.w,AV.h,0.06,0.06);}
      const e=pg.slots[i]; if(!e||pg.used[i]) continue;
      const endo=endoOf(e,byCode); if(!endo) continue; count++;
      const ix=x+pad, iw=AV.w-pad*2; let top=y+pad; const bottom=y+AV.h-pad;
      doc.setTextColor(0);
      const hd=pdfSafe(headLine(endo));
      // footer
      doc.setFont('helvetica','normal');doc.setFontSize(small);
      const whoY=bottom-lh(small);
      doc.text(pdfSafe(footWho(inst)),ix,whoY,{baseline:'top'});
      const sigY=whoY-0.05;
      doc.text('Signature',ix,sigY,{baseline:'bottom'});
      const dateStr=fmtDate(e.date);
      const dW=0.95, dX=ix+iw-dW;
      doc.text('Date',dX,sigY,{baseline:'bottom'});
      doc.setLineWidth(0.006);doc.setDrawColor(0);
      const sx=ix+doc.getTextWidth('Signature')+0.05;
      doc.line(sx,sigY-0.01,dX-0.1,sigY-0.01);
      const dx2=dX+doc.getTextWidth('Date')+0.05;
      doc.line(dx2,sigY-0.01,ix+iw,sigY-0.01);
      if(dateStr) doc.text(dateStr,dx2+0.04,sigY-0.025,{baseline:'bottom'});
      const bodyBottom=sigY-lh(small)-0.07;
      const text=pdfSafe(resolveText(e,endo));
      const showHead=opts.header!==false && hd;
      // header: largest size (8.5 -> 5.5) that fits one line
      let hs=8.5;
      if(showHead){doc.setFont('helvetica','bold');for(;hs>5.5;hs-=0.25){doc.setFontSize(hs);if(doc.getTextWidth(hd)<=iw)break;}}
      const fitBody=h=>{const t0=top+(showHead?lh(h)+0.03:0),avail=bodyBottom-t0;doc.setFont('helvetica','normal');let fs=9.5,ls;
        for(;fs>=4.5;fs-=0.25){doc.setFontSize(fs);ls=doc.splitTextToSize(text,iw);if(ls.length*lh(fs)<=avail)break;}return {fs,ls,t0};};
      let r=fitBody(hs);
      while(showHead&&r.fs<7&&hs>6.3){hs=Math.max(6.3,hs-0.5);r=fitBody(hs);}
      if(showHead){doc.setFont('helvetica','bold');doc.setFontSize(hs);let ht=hd;while(doc.getTextWidth(ht)>iw&&ht.length>4)ht=ht.slice(0,-2);doc.text(ht,ix,top,{baseline:'top'});}
      const lines=r.ls,availTop=r.t0;doc.setFont('helvetica','normal');doc.setFontSize(r.fs);
      doc.text(lines,ix,availTop,{baseline:'top',lineHeightFactor:1.18});
    }
  }
  return {doc,count};
}
function buildOrientationPdf(jsPDF,pr){
  const doc=new jsPDF({unit:'in',format:'letter',orientation:'portrait'});
  const dx=+pr.dx||0,dy=+pr.dy||0;
  doc.setDrawColor(160);doc.setLineWidth(0.01);
  for(let i=0;i<10;i++){const col=i%2,row=Math.floor(i/2),x=AV.left+col*AV.colPitch+dx,y=AV.top+row*AV.rowPitch+dy;
    doc.roundedRect(x,y,AV.w,AV.h,0.06,0.06);doc.setTextColor(200);doc.setFont('helvetica','bold');doc.setFontSize(40);doc.text(String(i+1),x+AV.w/2,y+AV.h/2,{align:'center',baseline:'middle'});}
  doc.setTextColor(0);doc.setDrawColor(0);doc.setFillColor(0);
  // top arrow
  doc.triangle(4.25,0.08,4.0,0.38,4.5,0.38,'F');
  doc.setFont('helvetica','bold');doc.setFontSize(13);doc.text('TOP',4.62,0.3);
  doc.setFont('helvetica','normal');doc.setFontSize(9);
  doc.text('Printer: '+pdfSafe(pr.name||''),0.2,0.25);
  // instructions box in label 5-6 row middle
  const bx=0.9,by=4.75,bw=6.7,bh=1.5;doc.setFillColor(255);doc.setDrawColor(0);doc.setLineWidth(0.015);doc.roundedRect(bx,by,bw,bh,0.08,0.08,'FD');
  doc.setFont('helvetica','bold');doc.setFontSize(12);doc.text('Orientation & alignment test',bx+0.2,by+0.32);
  doc.setFont('helvetica','normal');doc.setFontSize(9.5);
  const L=['Printed on the same side as your X  ->  load label sheets FACE UP. Other side  ->  FACE DOWN.',
    'TOP arrow at the X end  ->  TOP edge goes in first. At the other end  ->  BOTTOM edge first.',
    'Alignment: hold this page over a label sheet against a light. The boxes should sit on the stickers.',
    'Print at 100% / Actual size. Set the results under Printers & alignment.'];
  L.forEach((t,k)=>doc.text(t,bx+0.2,by+0.62+k*0.22));
  doc.setFont('helvetica','bold');doc.setFontSize(13);doc.text('BOTTOM',4.25,10.85,{align:'center'});
  return doc;
}
if(typeof module!=='undefined') module.exports={buildOrientationPdf,endoOf,buildPdf,resolveText,fields,phKey,AV,headLine,footWho,fmtDate,refLabel};
