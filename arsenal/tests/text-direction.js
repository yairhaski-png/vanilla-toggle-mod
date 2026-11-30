// Checks text direction: renders every course string and weapon fact in an RTL box like the app's and flags Latin/number runs that come out
// in reverse order (e.g. 7.62×39 shown as 39×7.62). Usage: node tests/text-direction.js (exit code 1 on a problem)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:360,height:740}});
await p.goto('file://'+require('path').resolve(__dirname,'..','index.html'));await p.waitForTimeout(500);
const out=await p.evaluate(()=>{const strs=new Map();
 const add=(s,where)=>{if(typeof s==='string'&&/[0-9A-Za-z]/.test(s)&&!strs.has(s))strs.set(s,where);};
 COURSE.forEach(u=>u.lessons.forEach((l,i)=>l.qs.forEach(q=>{const w=u.id+':'+i;add(q.q,w);add(q.e,w);add(q.s,w);add(q.x,w);
  (q.a||[]).forEach(a=>add(a,w));(Array.isArray(q.p)?q.p:[]).forEach(pr=>Array.isArray(pr)&&pr.forEach(x=>add(x,w)));(q.items||[]).forEach(x=>add(x,w));})));
 WEAPONS.forEach(w=>{add(w.fact,w.id);add(w.n,w.id);});
 const box=document.createElement('div');box.dir='rtl';box.style.cssText='position:fixed;top:0;right:0;width:330px;font:16px sans-serif';document.body.appendChild(box);
 const bad=[];
 for(const [s,where] of strs){box.textContent=s;const t=box.firstChild;
  const xs=[];for(let i=0;i<s.length;i++){const r=document.createRange();r.setStart(t,i);r.setEnd(t,i+1);const q=r.getBoundingClientRect();xs.push([q.left,q.top,q.width]);}
  const re=/[0-9A-Za-z.×,:\-\/]+/g;let m;
  while((m=re.exec(s))){const lead=m[0].match(/^[-.,:\/]*/)[0].length,core=m[0].replace(/^[-.,:\/]+|[-.,:\/]+$/g,'');
   for(let i=m.index+lead+1;i<m.index+lead+core.length;i++){const a=xs[i-1],c=xs[i];if(!c[2]||!a[2])continue;if(Math.abs(a[1]-c[1])<2&&c[0]<a[0]-0.5){bad.push({where,run:core,s:s.slice(0,90)});break;}}}}
 return {n:strs.size,bad};});
console.log('strings',out.n,'bad',out.bad.length);out.bad.forEach(x=>console.log(JSON.stringify(x)));await b.close();process.exit(out.bad.length?1:0);})();
