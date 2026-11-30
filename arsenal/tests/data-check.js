// Checks course data: weapon and part references, question settings the app does not support
// (spec/rank/vs kinds, filters too narrow to fill a question, flags), and drawings.
// Usage: node tests/data-check.js   (exit code 1 when a problem is found)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://'+require('path').resolve(__dirname,'..','index.html'));await p.waitForTimeout(400);
const res=await p.evaluate(()=>{const bad=[];
 COURSE.forEach(u=>u.lessons.forEach((l,i)=>l.qs.forEach(q=>{
  if(q.w&&!WMAP[q.w]) bad.push(u.id+':'+i+' no weapon '+q.w);
  else if(q.w&&["part","miss","label","peek"].includes(q.t)&&!PARTS[WMAP[q.w].sil]) bad.push(u.id+':'+i+' no PARTS '+q.w);
  else if(q.p&&q.w&&!PARTS[WMAP[q.w].sil][q.p]) bad.push(u.id+':'+i+' bad p '+q.w+'.'+q.p);
  if(q.t==="miss"&&q.w&&Object.keys(PARTS[WMAP[q.w].sil]).length<4) bad.push('miss<4 '+q.w);
  if(q.t==="mc"&&(!q.a||q.c>=q.a.length)) bad.push('mc bad '+q.q);
  if(q.t==="spec"&&q.k&&q.w&&WMAP[q.w]&&SPEC_KINDS[q.k]&&!SPEC_KINDS[q.k].ok(WMAP[q.w])) bad.push(u.id+':'+i+' spec '+q.k+' falls back for '+q.w);
  if(q.t==="spec"&&q.k&&!SPEC_KINDS[q.k]) bad.push('unknown spec kind '+q.k);
  if(q.t==="flag"&&q.w&&WMAP[q.w]&&!FLAGS[WMAP[q.w].country]) bad.push(u.id+':'+i+' flag falls back for '+q.w);
  if(q.t==="rank"){ if(q.k&&!RANK_KINDS[q.k]) bad.push('unknown rank kind '+q.k); let mn=9; for(let r=0;r<200;r++){ const c={...q}; buildRank(c); mn=Math.min(mn,c.items.length);} if(mn<(q.n||4)) bad.push(u.id+':'+i+' rank '+q.k+' '+(q.f||'')+' only '+mn+' items'); }
  if(q.t==="vs"&&q.k){ if(!VS_KINDS[q.k]) bad.push('unknown vs kind '+q.k); else { const K=VS_KINDS[q.k]; const pool=WEAPONS.filter(w=>!w.gen&&K.get(w)!==null&&(!q.f||w.type.startsWith(q.f))); let pairs=0; for(const a of pool)for(const b of pool){ if(a===b)continue; const x=K.get(a),y=K.get(b); if(K.gap?Math.abs(x-y)>=K.gap:Math.max(x,y)/Math.min(x,y)>=K.ratio) pairs++; } if(pairs<6) bad.push(u.id+':'+i+' vs '+q.k+' '+(q.f||'')+' pairs '+pairs); } }
 })));
 WEAPONS.forEach(w=>{if(!SIL[w.sil]) bad.push('no SIL '+w.id)});
 // a part whose centre lies inside a later part's box cannot be tapped: the later box sits on top
 for(const [sil,parts] of Object.entries(PARTS)){const ks=Object.keys(parts);ks.forEach((k,i)=>{const [,x,y,w,h]=parts[k],cx=x+w/2,cy=y+h/2;ks.slice(i+1).forEach(k2=>{const [,x2,y2,w2,h2]=parts[k2];if(cx>=x2&&cx<=x2+w2&&cy>=y2&&cy<=y2+h2)bad.push('part '+sil+'.'+k+' hidden under '+k2);});});}
 return bad.length?bad.join('\n'):'all good';});
// a caliber like 7.62×39 inside Hebrew text shows reversed (39×7.62) unless wrapped in LRI…PDI (U+2066/U+2069); SVG lines set direction themselves
const src=require('fs').readFileSync(require('path').resolve(__dirname,'..','index.html'),'utf8');const calBad=[];
src.split('\n').forEach((line,n)=>{if(line.includes('<svg')||line.includes('direction="ltr"'))return;for(const m of line.matchAll(/(?<![\d.])\d[\d.]*×\d+/g)){if(line[m.index-1]!=='\u2066')calBad.push('line '+(n+1)+': caliber '+m[0]+' not wrapped in LRI/PDI');}});
const out=calBad.length?(res==='all good'?'':res+'\n')+calBad.join('\n'):res;console.log(out);await b.close();process.exit(out==='all good'?0:1);})();
