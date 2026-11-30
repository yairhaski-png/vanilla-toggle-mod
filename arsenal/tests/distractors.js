// Checks generated questions for wrong answers that are also right, by building each kind many times:
//  spec  - "what caliber / who designed / which country": 3 wrong options, none sharing a caliber, a designer's name or a country with the answer
//  odd   - "which one is not X": the odd one out must not fit X (a heavy machine gun is still a machine gun; Russia = Soviet Union)
//  flag  - no option is the weapon's own country, or Russia/Soviet Union for each other
//  vs    - the two weapons are clearly apart (no near-ties), and both have one clear value
//  rank  - every neighbour pair in the order is clearly apart
// Usage: node tests/distractors.js   (exit code 1 when a problem is found)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:360,height:740}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'..','index.html'));await p.waitForTimeout(400);
const res=await p.evaluate(()=>{['onb','gate'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove();});
 const bad=new Set(),add=s=>bad.add(s),runs={};
 startLesson({u:COURSE[0],ui:0,n:{t:"practice",name:"t"},key:"practice"},[{t:"tf",q:"x",c:true}]);
 const russia=c=>/רוסיה|ברית המועצות/.test(c);
 // spec: same selection as renderSpec, 30 times per weapon and kind
 runs.spec=0;
 for(const w of WEAPONS) for(const k of Object.keys(SPEC_KINDS)){ const K=SPEC_KINDS[k]; if(!K.ok(w)||k==="mag") continue;
  for(let r=0;r<30;r++){ runs.spec++; const seen=new Set([K.key(w[k])]); const wrong=[];
   for(const x of shuffle(WEAPONS)){ const kk=K.key(x[k]); if(!x[k]||seen.has(kk)||(K.skip&&K.skip(x,w))||(K.clash&&[w[k],...wrong].some(y=>K.clash(x[k],y)))) continue; seen.add(kk); wrong.push(x[k]); if(wrong.length===3) break; }
   if(wrong.length<3){ add(`spec ${w.id}.${k}: only ${wrong.length} wrong options`); break; }
   if(K.clash&&wrong.some(v=>K.clash(v,w[k]))) add(`spec ${w.id}.${k}: wrong option overlaps the answer`); } }
 // odd one out, through the real renderer
 runs.odd=2000;
 for(let r=0;r<runs.odd;r++){ renderOdd({t:"odd"},"",0); const out=WEAPONS.find(w=>w.n===L.cur.a[0]); const title=document.querySelector('.l-title').textContent;
  const fam=title.match(/^איזה מהם הוא לא (.+)\?$/), cty=title.match(/לא מגיע מ(.+)\?$/);
  if(fam){ const types=FAMILIES[fam[1]]||[]; if(types.includes(out.type)||out.type.startsWith(fam[1])) add(`odd "${title}" -> ${out.n} (${out.type})`); }
  else if(cty){ const c=cty[1]; if(out.country.split(/ ו(?=\S)/).includes(c)||(russia(c)&&russia(out.country))) add(`odd "${title}" -> ${out.n} (${out.country})`); } }
 // flags
 runs.flag=1500;
 for(let r=0;r<runs.flag;r++){ renderFlag({t:"flag"},"",0); const [right,...wrong]=L.cur.a; if(wrong.some(c=>c===right||(russia(c)&&russia(right)))) add(`flag ${right}: option ${wrong.join("/")}`); }
 // vs: every kind on its own, plus every vs question written in the course
 const vsQs=[...Object.keys(VS_KINDS).map(k=>({t:"vs",k})),...COURSE.flatMap(u=>u.lessons.flatMap(l=>l.qs)).filter(q=>q.t==="vs"&&q.k)];
 runs.vs=0;
 for(const q of vsQs) for(let r=0;r<200;r++){ runs.vs++; renderVs(q,"",0); const K=VS_KINDS[q.k]; const [A,B]=L.cur.a.map(n=>WEAPONS.find(w=>w.n===n)); const x=K.get(A),y=K.get(B);
  if(x===null||y===null||!(K.gap?Math.abs(x-y)>=K.gap:Math.max(x,y)/Math.min(x,y)>=K.ratio)) add(`vs ${q.k}${q.f?" "+q.f:""}: ${A.id} ${x} / ${B.id} ${y}`); }
 // rank: every rank question written in the course
 const rkQs=COURSE.flatMap(u=>u.lessons.flatMap(l=>l.qs)).filter(q=>q.t==="rank");
 runs.rank=0;
 for(const q of rkQs) for(let r=0;r<200;r++){ runs.rank++; const c={...q}; buildRank(c); const k=RANK_KINDS[q.k]?q.k:null; if(!k) continue; const K=RANK_KINDS[k];
  const v=c.items.map(n=>K.get(WEAPONS.find(w=>w.n===n)));
  for(let i=1;i<v.length;i++){ const ok=k==="year"?v[i]-v[i-1]>=(q.era!=null?3:8):v[i]/v[i-1]>=1.25; if(!ok){ add(`rank ${k}${q.f?" "+q.f:""}: ${c.items.join(" < ")} (${v.join(", ")})`); break; } } }
 return {runs,bad:[...bad]};});
console.log(JSON.stringify(res.runs));
if(res.bad.length||errs.length){ console.log(res.bad.slice(0,40).join('\n')); if(errs.length) console.log('page errors:',errs); await b.close(); process.exit(1); }
console.log('all good');await b.close();})();
