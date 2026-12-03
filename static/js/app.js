document.documentElement.classList.add('js');
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const names=['overview','analyze','generate','method'],N=names.length,slides=$('#slides'),els=$$('.slide');
let cur=0,store={live:true,mask:true,upper:true,lower:true,digits:true,symbols:true,avoid_ambiguous:false};
try{Object.assign(store,JSON.parse(localStorage.getItem('pg-settings')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('pg-settings',JSON.stringify(store))}catch(e){}}; // settings only, never passwords
const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),1800)};

/* ---------- atmosphere: floating particles + mouse parallax ---------- */
const motes=$('#motes');
for(let k=0;k<38;k++){const s=document.createElement('span'),z=2+Math.random()*4;
 s.style.cssText=`left:${Math.random()*100}%;top:${Math.random()*85}%;width:${z}px;height:${z}px;--d:${4+Math.random()*6}s;animation-delay:${-Math.random()*8}s`;
 if(k%3===0)s.className='p';else if(k%3===1)s.className='b';motes.append(s)}
if(matchMedia('(pointer:fine)').matches){let raf=0;addEventListener('mousemove',e=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;const r=document.documentElement.style;
 r.setProperty('--mx',(e.clientX/innerWidth*2-1).toFixed(3));r.setProperty('--my',(e.clientY/innerHeight*2-1).toFixed(3))})})}

/* ---------- slider ---------- */
$('.dots').innerHTML=names.map((n,i)=>`<button role="tab" aria-label="${n}" data-go="${i}"></button>`).join('');
function ind(){const a=$('.links a.on'),i=$('.ind');if(a&&i&&a.offsetWidth){i.style.width=a.offsetWidth+'px';i.style.transform=`translateX(${a.offsetLeft}px)`}}
function go(i){cur=Math.max(0,Math.min(N-1,i));slides.style.transform=`translateX(${-cur*100}vw)`;document.documentElement.style.setProperty('--i',cur);
 els.forEach((s,k)=>{s.inert=k!==cur;s.classList.toggle('on',k===cur)});
 $$('.dots button').forEach((d,k)=>{d.classList.toggle('on',k===cur);d.setAttribute('aria-selected',k===cur)});
 $$('.links a').forEach((a,k)=>a.classList.toggle('on',k===cur));ind();
 $('#cur').textContent='0'+(cur+1);$('#prev').disabled=!cur;$('#next').disabled=cur===N-1;
 history.replaceState(null,'','#'+names[cur]);document.body.classList.remove('menu');$('.burger').setAttribute('aria-expanded',false);els[cur].scrollTop=0}
addEventListener('resize',ind);addEventListener('load',ind);
document.addEventListener('click',e=>{const t=e.target.closest('[data-go]');if(t){e.preventDefault();go(+t.dataset.go)}});
$('#prev').onclick=()=>go(cur-1);$('#next').onclick=()=>go(cur+1);
$('.burger').onclick=()=>{const o=document.body.classList.toggle('menu');$('.burger').setAttribute('aria-expanded',o)};
let lock=false;
addEventListener('wheel',e=>{const v=Math.abs(e.deltaY)>Math.abs(e.deltaX),d=v?e.deltaY:e.deltaX,s=els[cur];if(lock||Math.abs(d)<30)return;
 if(v&&s.scrollHeight>s.clientHeight+2){const end=s.scrollTop+s.clientHeight>=s.scrollHeight-2;if((d>0&&!end)||(d<0&&s.scrollTop>0))return}
 lock=true;go(cur+(d>0?1:-1));setTimeout(()=>lock=false,1000)},{passive:true});
let tx,ty;
addEventListener('touchstart',e=>{tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)go(cur+(dx<0?1:-1))});
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='ArrowRight')go(cur+1);if(e.key==='ArrowLeft')go(cur-1)});

/* ---------- API helpers and meter ---------- */
const post=async(u,b)=>{const r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});const j=await r.json();if(!r.ok)throw new Error(j.error||'Request failed');return j};
function setMeter(m,d){m.dataset.l=d.label.toLowerCase();m.querySelector('i').style.width=d.score+'%';m.querySelector('.lab').textContent=d.label||'-';m.querySelector('.num').textContent=d.score}
const li=(t,c)=>{const e=document.createElement('li');e.textContent=t;if(c)e.className=c;return e};

/* ---------- analyzer ---------- */
let seq=0;
async function analyze(){const pw=$('#pw').value,my=++seq,box=$('#ana');box.classList.add('loading');
 try{const d=await post('/api/analyze',{password:pw});if(my!==seq)return;
  setMeter($('#m1'),d);$('#ent').textContent=pw?d.entropy+' bits':'-';$('#crk').textContent=d.crack_time;
  $('#checks').replaceChildren(...d.checks.map(c=>li(c.label,c.ok?'ok':'')));
  $('#recs').replaceChildren(...d.recommendations.map(r=>li(r)))}
 catch(e){$('#recs').replaceChildren(li('Could not reach the PASSGUARD server. Start it with: python app.py'))}
 finally{if(my===seq)box.classList.remove('loading')}}
let t1;$('#pw').addEventListener('input',()=>{if(!store.live)return;clearTimeout(t1);t1=setTimeout(analyze,180)});
$('#go-an').onclick=analyze;
$('#pw').addEventListener('keydown',e=>{if(e.key==='Enter')analyze()});
$('#clr').onclick=()=>{$('#pw').value='';analyze();$('#pw').focus()};
$('#samples').innerHTML=['password123','P@ssw0rd','aaaaaa','abc12345','Summer2024','correct-horse-battery','T7#qLm9!vXe2$Rp'].map(s=>`<button type="button">${s}</button>`).join('');
$('#samples').onclick=e=>{if(e.target.tagName==='BUTTON'){$('#pw').value=e.target.textContent;analyze()}};

/* ---------- show / hide ---------- */
$$('.eye').forEach(b=>b.onclick=()=>{const i=$('#'+b.dataset.eye),show=i.type==='password';
 i.type=show?'text':'password';b.setAttribute('aria-pressed',!show);b.setAttribute('aria-label',show?'Hide password':'Show password')});

/* ---------- generator ---------- */
const keys=['upper','lower','digits','symbols','avoid_ambiguous'];let gseq=0;
async function gen(){const b=$('#gen'),my=++gseq;b.classList.add('busy');b.disabled=true;
 try{const r=await post('/api/generate',{length:+$('#len').value,...Object.fromEntries(keys.map(k=>[k,store[k]]))});if(my!==gseq)return;
  $('#out').value=r.password;setMeter($('#m2'),await post('/api/analyze',{password:r.password}))}
 catch(e){toast(e.message)}finally{b.classList.remove('busy');b.disabled=false}}
$('#gen').onclick=gen;
let t2;$('#len').oninput=e=>{$('#lenv').textContent=e.target.value;clearTimeout(t2);t2=setTimeout(gen,200)};
$('#copy').onclick=async()=>{const v=$('#out').value;if(!v)return;
 try{await navigator.clipboard.writeText(v)}catch(e){const a=document.createElement('textarea');a.value=v;document.body.append(a);a.select();document.execCommand('copy');a.remove()}
 toast('Password copied')};
$('#toan').onclick=()=>{$('#pw').value=$('#out').value;go(1);analyze()};

/* ---------- switches ---------- */
const sets=['upper','lower','digits','symbols'];
$$('.sw').forEach(s=>{const k=s.dataset.k;s.setAttribute('aria-checked',store[k]);
 s.onclick=()=>{const on=s.getAttribute('aria-checked')!=='true';
  if(!on&&sets.includes(k)&&sets.filter(x=>store[x]).length===1)return toast('Keep at least one character set on');
  store[k]=on;s.setAttribute('aria-checked',on);save();
  if(k==='mask')applyMask();else if(k==='live'){if(on)analyze()}else gen()}});
function applyMask(){const i=$('#pw'),b=$('[data-eye=pw]');i.type=store.mask?'password':'text';b.setAttribute('aria-pressed',!store.mask)}

/* ---------- start ---------- */
$('#len').value=16;applyMask();
const start=names.indexOf(location.hash.slice(1));go(start<0?0:start);gen();