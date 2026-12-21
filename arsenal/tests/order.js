// Checks lesson order: builds every visible lesson's question order with spreadQs (as startLesson does) many times
// and flags a lesson where most orders still have a long run of one question type, or the same weapon twice in a row
// although the lesson has enough other questions to keep them apart.
// Usage: node tests/order.js   (exit code 1 when a problem is found)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'..','index.html'));await p.waitForTimeout(400);
const res=await p.evaluate(()=>{const bad=[],rows=[];const R=300;
 for(const u of COURSE){ if(typeof OFF_TOPIC!=='undefined'&&OFF_TOPIC.has(u.id)) continue;
  for(const l of u.lessons){
   const n=l.qs.length, byType={}, byW={}; l.qs.forEach(q=>{byType[q.t]=(byType[q.t]||0)+1; if(q.w) byW[q.w]=(byW[q.w]||0)+1;});
   const topType=Math.max(...Object.values(byType)), topW=Math.max(0,...Object.values(byW));
   // the shortest possible longest run: the biggest type split by the questions of other types between its pieces
   const bestRun=Math.ceil(topType/(n-topType+1)), wAvoidable=topW<=n-topW+1;
   let longRuns=0, wPairs=0, worst=0;
   for(let r=0;r<R;r++){ const q=spreadQs(l.qs); let c=1,mx=1; for(let i=1;i<q.length;i++){ c=q[i].t===q[i-1].t?c+1:1; mx=Math.max(mx,c); if(q[i].w&&q[i].w===q[i-1].w) wPairs++; } worst=Math.max(worst,mx); if(mx>=Math.max(5,bestRun+2)) longRuns++; }
   rows.push(`${u.id}:${l.name} n=${n} best=${bestRun} worst=${worst}`);
   if(longRuns>R/2) bad.push(`${u.id}:${l.name}: ${longRuns}/${R} orders have a run of ${Math.max(5,bestRun+2)}+ of one type (best possible ${bestRun})`);
   if(wAvoidable&&wPairs>R*0.5) bad.push(`${u.id}:${l.name}: same weapon twice in a row ${wPairs} times in ${R} orders`);
  } }
 return {bad,count:rows.length};});
console.log('lessons checked',res.count);
if(res.bad.length||errs.length){ console.log(res.bad.join('\n')); if(errs.length) console.log('page errors:',errs); await b.close(); process.exit(1); }
console.log('all good');await b.close();})();
