// Renders every question of the visible course on a 360px phone screen and reports
// elements that stick out of the screen or buttons whose text is clipped.
// Usage: node tests/question-overflow.js   (exit code 1 when a problem is found)
const {chromium}=require('playwright');
(async()=>{
  const b=await chromium.launch(); const errs=[];
  const p=await b.newPage({viewport:{width:360,height:740}});
  p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+require('path').resolve(__dirname,'..','index.html'));
  await p.waitForTimeout(500);
  const n=await p.evaluate(()=>{
    ['onb','gate'].forEach(i=>{const e=document.getElementById(i); if(e) e.remove();});
    window.__qs=COURSE.flatMap(u=>u.lessons.flatMap((l,li)=>l.qs.map((q,qi)=>({q,tag:u.id+':'+li+':'+qi}))));
    return __qs.length;
  });
  const bad=[]; let measured=0;
  for(let i=0;i<n;i++){
    const r=await p.evaluate(async i=>{
      const {q,tag}=__qs[i]; S.hearts=5;
      try{ startLesson({u:COURSE[0],ui:0,n:{t:"practice",name:"t"},key:"practice"},[q]); }catch(e){ return {tag,err:e.message}; }
      await new Promise(r=>setTimeout(r,60));
      const sp=document.querySelector('.splash'); if(sp) sp.click();
      if(L&&L.state==='teach'&&window.teachDone) teachDone();
      await new Promise(r=>setTimeout(r,450));
      const W=document.documentElement.clientWidth, out=[];
      const btns=document.querySelectorAll('#lesson .opt, #lesson button').length;
      document.querySelectorAll('#lesson *').forEach(e=>{
        const r=e.getBoundingClientRect();
        if(r.width>0&&(r.right>W+1||r.left<-1)) out.push(e.tagName+'.'+e.className+' '+Math.round(r.left)+'..'+Math.round(r.right));
        if(['BUTTON','SPAN','B'].includes(e.tagName)&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflow!=='visible') out.push('clipped '+e.tagName+'.'+e.className+' '+e.textContent.slice(0,30));
      });
      L=null;
      return {tag,t:q.t,btns,out:out.slice(0,3)};
    },i);
    measured+=r.btns||0;
    if(r.err||r.out.length) bad.push(r);
  }
  console.log(JSON.stringify({questions:n,buttonsMeasured:measured,problems:bad.slice(0,40),pageErrors:errs.slice(0,5)}));
  await b.close();
  process.exit(bad.length||errs.length||!measured?1:0);
})();
