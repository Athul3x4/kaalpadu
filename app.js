const $=s=>document.querySelector(s), root=document.body.dataset.root||'';
if('serviceWorker' in navigator) navigator.serviceWorker.register(root+'sw.js').catch(()=>{});

$('#theme').onclick=()=>{
  const d=document.documentElement, dark=d.dataset.theme? d.dataset.theme==='dark' : matchMedia('(prefers-color-scheme:dark)').matches;
  d.dataset.theme=dark?'light':'dark'; try{localStorage.setItem('theme',d.dataset.theme)}catch(e){}
};

// install
let prompt_;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt_=e;$('#install').hidden=false});
$('#install').onclick=async()=>{ if(prompt_){prompt_.prompt();await prompt_.userChoice;prompt_=null;$('#install').hidden=true}
  else $('#status').textContent='Safari-യിൽ Share ബട്ടൺ അമർത്തി "Add to Home Screen" തിരഞ്ഞെടുക്കുക.'; };
if(/iphone|ipad/i.test(navigator.userAgent)&&!navigator.standalone) $('#install').hidden=false;

// save every photo
$('#offline').onclick=async e=>{
  const b=e.currentTarget,s=$('#status');
  if(!('caches' in window)){s.textContent='ഈ ബ്രൗസറിൽ ഇത് ലഭ്യമല്ല.';return}
  b.disabled=true;
  try{
    const list=await (await fetch(root+'photos.json')).json(), c=await caches.open('photos'); let n=0,fail=0;
    for(let i=0;i<list.length;i+=6){
      await Promise.all(list.slice(i,i+6).map(async u=>{try{if(!await c.match(root+u))await c.add(root+u)}catch(x){fail++}n++}));
      s.textContent=`${n} / ${list.length}`;
    }
    s.textContent=fail?`${fail} ചിത്രങ്ങൾ സൂക്ഷിക്കാനായില്ല. വീണ്ടും ശ്രമിക്കുക.`:'എല്ലാ ചിത്രങ്ങളും സൂക്ഷിച്ചു.';
  }catch(x){s.textContent='സൂക്ഷിക്കാനായില്ല. ഇന്റർനെറ്റ് ബന്ധം പരിശോധിക്കുക.'}
  b.disabled=false;
};

// lightbox
const box=$('#lightbox'), links=[...document.querySelectorAll('a.zoom')]; let at=0;
function show(i){at=(i+links.length)%links.length;const a=links[at];box.querySelector('img').src=a.href;box.querySelector('img').alt=a.dataset.caption||'';box.querySelector('figcaption').textContent=a.dataset.caption||''}
links.forEach((a,i)=>a.addEventListener('click',e=>{e.preventDefault();show(i);box.showModal()}));
box.querySelector('.close').onclick=()=>box.close();
box.querySelector('.prev').onclick=()=>show(at-1);
box.querySelector('.next').onclick=()=>show(at+1);
box.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')show(at-1);if(e.key==='ArrowRight')show(at+1)});
let x0=null;
box.addEventListener('touchstart',e=>x0=e.touches.length===1?e.touches[0].clientX:null,{passive:true});
box.addEventListener('touchend',e=>{if(x0===null)return;const d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>60)show(at+(d<0?1:-1))});

// search and filters
if($('#results')){
  const rows=[...document.querySelectorAll('#results .row')], f={q:$('#q'),b:$('#fb'),y:$('#fy'),l:$('#fl')};
  let text={};
  const norm=s=>s.normalize('NFC').replace(/[\u200c\u200d]/g,'').toLowerCase();
  const run=()=>{
    const words=norm(f.q.value).split(/\s+/).filter(Boolean); let n=0;
    rows.forEach(r=>{
      const d=r.dataset, t=text[d.slug]||norm(r.textContent);
      const ok=words.every(w=>t.includes(w))&&(!f.b.value||d.blog===f.b.value)&&(!f.y.value||d.year===f.y.value)&&(!f.l.value||d.labels.split('|').includes(f.l.value));
      r.hidden=!ok; if(ok)n++;
    });
    $('#count').textContent=n?`${n} കുറിപ്പുകൾ`:'ഒന്നും കണ്ടെത്തിയില്ല. മറ്റൊരു വാക്ക് ശ്രമിക്കൂ.';
  };
  const label=new URLSearchParams(location.search).get('label'); if(label)f.l.value=label;
  Object.values(f).forEach(el=>el.addEventListener('input',run));
  fetch('search.json').then(r=>r.json()).then(j=>{for(const k in j)text[k]=norm(j[k]);run()}).catch(()=>{});
  run();
}
