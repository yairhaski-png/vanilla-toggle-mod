// Plays every country drill and every era drill from the armory, answering correctly,
// and checks that each one finishes and that a perfect country drill is recorded.
// Usage: node tests/practice-drills.js   (exit code 1 when a problem is found)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:400,height:820},reducedMotion:'reduce'});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'..','index.html'));
await p.evaluate(()=>localStorage.setItem('arsenal-v1',JSON.stringify({onboarded:1,hearts:5,gems:999})));await p.reload();await p.waitForTimeout(300);
const problems=[];
async function answer(){
  const st=await p.evaluate(()=>{if(!L)return null;const q=L.qs[L.i];return {s:L.state,t:q&&q.t};});
  if(!st) return 'closed';
  if(['screens','done','teach','moving','checked'].includes(st.s)){await p.click('#go').catch(()=>{});await p.waitForTimeout(60);return 'next';}
  const t=st.t;
  if(t==='part'){const k=await p.evaluate(()=>L.part);await p.click(`.hot[data-p="${k}"]`,{force:true});await p.click('#go');}
  else if(t==='order'||t==='label'||t==='rank'){const n=await p.evaluate(()=>L.qs[L.i].t==='label'?L.lab.length:L.qs[L.i].items.length);for(let i=0;i<n;i++)await p.click(`#obank .tile[data-o="${i}"]`);await p.click('#go');}
  else if(t==='type'){const nm=await p.evaluate(()=>WMAP[L.qs[L.i].w].n);await p.fill('#typeIn',nm);await p.click('#go');}
  else{const v=await p.evaluate(()=>{const q=L.qs[L.i];return L.cur?L.cur.c:q.t==='gap'?q.c:q.t==='mc'?q.c:(q.c?1:0)});await p.click(`.opts .opt[data-a="${v}"]`);await p.click('#go');}
  const ok=await p.evaluate(()=>document.querySelector('#foot').className.includes('ok'));
  if(!ok) problems.push('wrong answer accepted as wrong: '+t);
  await p.click('#go');await p.waitForTimeout(40);return 'next';
}
async function play(label,start){
  await p.evaluate(start);await p.waitForTimeout(150);
  await p.evaluate(()=>{const s=document.querySelector('.splash');if(s)s.click();});await p.waitForTimeout(100);
  let g=0;while(g++<120){const r=await answer();if(r==='closed')break;}
  if(g>=120) problems.push('did not finish: '+label);
  await p.evaluate(()=>{S.hearts=5;});
}
const countries=await p.evaluate(()=>countryList().map(([c])=>c));
for(const c of countries) await play('country '+c,`startCountryDrill(${JSON.stringify(c)})`);
const eras=await p.evaluate(()=>ERAS.length);
for(let i=0;i<eras;i++) await play('era '+i,`startEraDrill(${i})`);
const perfect=await p.evaluate(()=>(S.ctyPerfect||[]).length);
if(perfect!==countries.length) problems.push(`perfect countries recorded ${perfect} of ${countries.length}`);
const badge=await p.evaluate(()=>earned(BADGES.find(b=>b.n==="מכיר את כל המדינות")));
if(!badge) problems.push('all-countries badge not earned');
console.log(JSON.stringify({countries:countries.length,eras,perfect,badge,problems,errs}));
await b.close();process.exit(problems.length||errs.length?1:0);})();
