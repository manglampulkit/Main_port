
(()=>{
const R=document.documentElement;R.classList.add('js');
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const rm=matchMedia('(prefers-reduced-motion:reduce)').matches,NS='http://www.w3.org/2000/svg';
const mk=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.append(e);return e};
const svg=$('#map'),insp=$('#insp'),cards=$$('.card'),RR=[0,185,315,435],SP=[0,.07,.045,.028],RN=['','PLATFORMS','PILOTS','CONCEPT · IN DEVELOPMENT'];
for(let r=1;r<4;r++){mk('circle',{class:'ring',r:RR[r]},svg);mk('text',{class:'rl',y:-RR[r]-9},svg).textContent=RN[r]}
const ln=mk('line',{x1:0,y1:0,x2:0,y2:0},svg);
const cnt=[0,0,0,0],ix=[0,0,0,0];cards.forEach(c=>cnt[c.dataset.r]++);
let cur,hov,spin=0,vis=true,dx0=null;
const pos=()=>{N.forEach(o=>{o.x=Math.cos(o.a)*RR[o.r];o.y=Math.sin(o.a)*RR[o.r];o.g.setAttribute('transform','translate('+o.x.toFixed(1)+' '+o.y.toFixed(1)+')')});if(cur){ln.setAttribute('x2',cur.x);ln.setAttribute('y2',cur.y)}};
const sel=o=>{cur=o;N.forEach(n=>n.g.classList.toggle('on',n==o));insp.innerHTML=o.c.innerHTML;insp.className='d-'+o.c.dataset.d;ln.setAttribute('class','d-'+o.c.dataset.d);ln.style.opacity=o.r?'':0;pos()};
const N=cards.map((c,i)=>{const r=+c.dataset.r,g=mk('g',{class:'n d-'+c.dataset.d,tabindex:0,role:'button','aria-label':c.querySelector('h3').textContent+', '+c.querySelector('.st').textContent},svg);
 g.style.setProperty('--i',i);
 mk('circle',{class:'hl',r:r?24:62},g);mk('circle',{class:'dt',r:r?12:44},g);
 mk('text',{class:r?'lb':'ct',y:r?42:0},g).textContent=c.dataset.s;
 const o={c,g,r,x:0,y:0,a:r?ix[r]++/cnt[r]*6.2832+r*1.3:0};
 g.addEventListener('pointerenter',e=>{hov=o;if(e.pointerType=='mouse')sel(o)});
 g.addEventListener('pointerleave',()=>{hov=null});
 g.addEventListener('click',()=>sel(o));
 g.addEventListener('focus',()=>sel(o));
 g.addEventListener('keydown',e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();sel(o)}});
 return o});
sel(N[0]);
let t0=performance.now();
const tick=now=>{const d=Math.min((now-t0)/1000,.1);t0=now;if(vis&&!hov){spin*=.96;N.forEach(o=>{if(o.r)o.a+=(SP[o.r]+spin/o.r)*d});pos()}requestAnimationFrame(tick)};
if(!rm)requestAnimationFrame(tick);
new IntersectionObserver(e=>{vis=e[0].isIntersecting}).observe(svg);
svg.addEventListener('pointerdown',e=>{if(e.target.closest('.n'))return;dx0=e.clientX;svg.setPointerCapture(e.pointerId)});
svg.addEventListener('pointermove',e=>{if(dx0==null)return;spin=Math.max(-3,Math.min(3,spin+(e.clientX-dx0)*.006));dx0=e.clientX});
addEventListener('pointerup',()=>{dx0=null});
$$('.chip').forEach(b=>b.addEventListener('click',()=>{const f=b.dataset.f;$$('.chip').forEach(x=>x.setAttribute('aria-pressed',x==b));
 const dim=(el,c)=>el.classList.toggle('dim',f!='all'&&c.dataset.r!='0'&&c.dataset.d!=f);
 N.forEach(o=>dim(o.g,o.c));cards.forEach(c=>dim(c,c))}));
$('#tb').addEventListener('click',()=>{const d=R.dataset.theme?R.dataset.theme=='dark':matchMedia('(prefers-color-scheme:dark)').matches;R.dataset.theme=d?'light':'dark'});
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.08});
$$('.rv').forEach(e=>io.observe(e));
})();
