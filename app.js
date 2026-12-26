
(()=>{
'use strict';
const $=s=>document.querySelector(s);
const canvas=$('#sky'),ctx=canvas.getContext('2d');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let W=0,H=0,DPR=1,stars=[],dust=[],shoot=null;
const PALETTES=[
  {name:'金桂',c:[[255,213,130],[255,169,101],[255,236,183]],css:'#ffd58b'},
  {name:'月白',c:[[223,241,255],[143,209,255],[119,150,255]],css:'#9dddff'},
  {name:'桃夭',c:[[255,177,205],[255,121,162],[255,221,229]],css:'#ffa8c5'},
  {name:'雪青',c:[[207,176,255],[175,140,255],[141,226,255]],css:'#c6b2ff'},
  {name:'青岚',c:[[130,236,209],[104,218,248],[225,255,239]],css:'#88ead1'}
];
const SHAPES=['牡丹','环星','心火','垂柳','双轮'];
const rand=Math.random;
function hash(s){let h=2166136261>>>0;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function spec(text){const seed=hash(text);const r=rng(seed);const pal=PALETTES[Math.floor(r()*PALETTES.length)%PALETTES.length];const shape=Math.floor(r()*SHAPES.length)%SHAPES.length;return{seed,pal,shape,label:pal.name+' · '+SHAPES[shape],css:pal.css}}
/* ---------- procedural sound: a rising whoosh and a soft bloom, no audio files ---------- */
let audioCtx=null,master=null,noiseBuf=null,soundOn=true;
try{soundOn=localStorage.getItem('wishfireworks.sound.v1')!=='0'}catch(e){}
function ensureAudio(){
 if(!soundOn)return null;
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
 if(!audioCtx){
  audioCtx=new AC();
  master=audioCtx.createGain();master.gain.value=soundOn?.58:0;
  const comp=audioCtx.createDynamicsCompressor();comp.threshold.value=-18;comp.knee.value=18;comp.ratio.value=4;comp.attack.value=.008;comp.release.value=.28;
  master.connect(comp);comp.connect(audioCtx.destination);
  noiseBuf=audioCtx.createBuffer(1,Math.floor(audioCtx.sampleRate*1.7),audioCtx.sampleRate);
  const d=noiseBuf.getChannelData(0);let lastN=0;
  for(let i=0;i<d.length;i++){const w=Math.random()*2-1;d[i]=w*.78+lastN*.22;lastN=d[i]}
 }
 if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
 return audioCtx;
}
function playLaunchSound(sp,dur,delay=0){
 if(!soundOn)return;const ac=ensureAudio();if(!ac||!noiseBuf)return;
 const t=ac.currentTime+.025+delay/1000,D=dur/1000,h=sp.seed%97;
 // rising whistle: pitch climbs with the rocket
 const osc=ac.createOscillator();osc.type='sine';const f0=185+h*1.4,f1=820+(sp.seed%170);
 osc.frequency.setValueAtTime(f0,t);osc.frequency.exponentialRampToValueAtTime(f1,t+D*.93);
 const og=ac.createGain();og.gain.setValueAtTime(.0001,t);og.gain.exponentialRampToValueAtTime(.042,t+D*.4);og.gain.exponentialRampToValueAtTime(.075,t+D*.8);og.gain.exponentialRampToValueAtTime(.0001,t+D);
 osc.connect(og);og.connect(master);osc.start(t);osc.stop(t+D+.05);
 // airy whoosh: band-passed noise sweeping upward
 const src=ac.createBufferSource();src.buffer=noiseBuf;
 const bp=ac.createBiquadFilter();bp.type='bandpass';bp.Q.value=1.05;bp.frequency.setValueAtTime(240+h*2,t);bp.frequency.exponentialRampToValueAtTime(1850+h*4,t+D);
 const ng=ac.createGain();ng.gain.setValueAtTime(.0001,t);ng.gain.exponentialRampToValueAtTime(.105,t+D*.3);ng.gain.exponentialRampToValueAtTime(.20,t+D*.86);ng.gain.exponentialRampToValueAtTime(.0001,t+D+.09);
 src.connect(bp);bp.connect(ng);ng.connect(master);src.start(t);src.stop(t+D+.12);
 // soft, low bloom at the top; deliberately gentle rather than a jump-scare bang
 const src2=ac.createBufferSource();src2.buffer=noiseBuf;
 const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(1250,t+D);lp.frequency.exponentialRampToValueAtTime(160,t+D+.5);
 const bg=ac.createGain();bg.gain.setValueAtTime(.0001,t+D);bg.gain.exponentialRampToValueAtTime(.17,t+D+.035);bg.gain.exponentialRampToValueAtTime(.0001,t+D+.62);
 src2.connect(lp);lp.connect(bg);bg.connect(master);src2.start(t+D);src2.stop(t+D+.68);
}
document.addEventListener('pointerdown',()=>{if(soundOn)ensureAudio()},{passive:true});
function resize(){
 W=innerWidth;H=innerHeight;DPR=Math.min(devicePixelRatio||1,2);canvas.width=Math.floor(W*DPR);canvas.height=Math.floor(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);
 const r=rng(10262027);const n=Math.max(100,Math.min(270,Math.floor(W*H/5200)));
 stars=Array.from({length:n},()=>({x:r()*W,y:r()*H,r:.35+r()*1.45,a:.15+r()*.62,ph:r()*6.28,sp:.25+r()*1.1,col:r()>.72?'255,221,183':(r()>.45?'203,224,255':'227,207,255'),cross:r()>.955}));
 dust=Array.from({length:12},()=>({x:r()*W,y:r()*H,r:.7+r()*1.4,ph:r()*6.28,sp:.035+r()*.07,col:r()>.5?'255,220,168':'179,207,255'}));
}
function drawStars(now){
 ctx.clearRect(0,0,W,H);const t=now/1000;
 for(const s of stars){const b=.5+.5*Math.sin(t*s.sp+s.ph);const a=s.a*(.4+.6*b*b);ctx.fillStyle=`rgba(${s.col},${a.toFixed(3)})`;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,6.2832);ctx.fill();if(s.cross&&b>.58){ctx.strokeStyle=`rgba(${s.col},${(a*.22).toFixed(3)})`;ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(s.x-6,s.y);ctx.lineTo(s.x+6,s.y);ctx.moveTo(s.x,s.y-6);ctx.lineTo(s.x,s.y+6);ctx.stroke()}}
 if(!reduce){for(const d of dust){d.y-=d.sp;if(d.y<-10){d.y=H+9;d.x=rand()*W}ctx.globalAlpha=.09+.13*(.5+.5*Math.sin(t*.44+d.ph));ctx.fillStyle=`rgb(${d.col})`;ctx.beginPath();ctx.arc(d.x+Math.sin(t*.18+d.ph)*15,d.y,d.r,0,6.2832);ctx.fill()}ctx.globalAlpha=1;
 if(!shoot&&rand()<.0016){shoot={x:W*(.1+rand()*.7),y:H*(.04+rand()*.24),life:1,vx:3.8+rand()*2.2,vy:1.3+rand()*.8}}
 if(shoot){shoot.life-=.016;shoot.x+=shoot.vx;shoot.y+=shoot.vy;const gr=ctx.createLinearGradient(shoot.x,shoot.y,shoot.x-shoot.vx*20,shoot.y-shoot.vy*20);gr.addColorStop(0,`rgba(255,246,222,${Math.max(0,shoot.life)*.75})`);gr.addColorStop(1,'rgba(180,210,255,0)');ctx.strokeStyle=gr;ctx.lineWidth=1.25;ctx.beginPath();ctx.moveTo(shoot.x,shoot.y);ctx.lineTo(shoot.x-shoot.vx*20,shoot.y-shoot.vy*20);ctx.stroke();if(shoot.life<=0)shoot=null}}
}
/* ---------- fireworks: every wish owns a deterministic shape + palette ---------- */
let rockets=[],sparks=[],flashes=[],last=performance.now(),activeTimer=0;
function addSpark(o){sparks.push(o)}
function explode(x,y,sp){
 const r=rng(sp.seed^0x9e3779b9), pal=sp.pal.c, shape=sp.shape;
 flashes.push({x,y,life:1,col:pal[0]});
 const speed=Math.min(W,H)*.00022;
 const pick=()=>pal[Math.floor(r()*pal.length)];
 if(shape===0){ // peony 牡丹
   const n=128+Math.floor(r()*36);
   for(let i=0;i<n;i++){const a=r()*6.2832,s=speed*(.28+Math.pow(r(),.55)*.9);addSpark({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1,decay:.00052+r()*.00052,col:pick(),size:.8+r()*1.65,bright:r(),grav:.00000030})}
 }else if(shape===1){ // sapphire ring 环星
   for(let i=0;i<112;i++){const a=i/112*6.2832+(r()-.5)*.028,s=speed*(.74+r()*.07);addSpark({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1,decay:.00058+r()*.0002,col:pal[i%2],size:1+r()*1.25,bright:r(),grav:.00000024})}
   for(let i=0;i<30;i++){const a=r()*6.2832,s=speed*(.16+r()*.28);addSpark({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1,decay:.00075+r()*.00045,col:pal[2],size:.65+r()*1.15,bright:r(),grav:.0000002})}
 }else if(shape===2){ // heart 心火
   const n=138;
   for(let i=0;i<n;i++){const a=i/n*6.2832+(r()-.5)*.034;const hx=16*Math.pow(Math.sin(a),3),hy=-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a));const s=speed*(.061+Math.pow(r(),1.6)*.022);addSpark({x,y,vx:hx*s*(.9+r()*.23),vy:hy*s*(.9+r()*.23),life:1,decay:.00049+r()*.00032,col:pick(),size:.85+r()*1.55,bright:r(),grav:.00000018})}
   for(let i=0;i<24;i++){const a=r()*6.2832,s=speed*(.05+r()*.19);addSpark({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1,decay:.00078+r()*.0003,col:[255,241,227],size:.6+r()*1.2,bright:1,grav:.0000001})}
 }else if(shape===3){ // willow 垂柳
   const n=108;
   for(let i=0;i<n;i++){const a=r()*6.2832,s=speed*(.22+r()*.51);addSpark({x,y,vx:Math.cos(a)*s*.94,vy:Math.sin(a)*s*.55-speed*.05,life:1,decay:.00036+r()*.00028,col:pick(),size:.8+r()*1.3,bright:r(),grav:.00000057,drag:.00045})}
   for(let i=0;i<24;i++){const a=r()*6.2832,s=speed*(.06+r()*.18);addSpark({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1,decay:.0007+r()*.0002,col:[255,240,208],size:.6+r()*.8,bright:1,grav:.00000015})}
 }else{ // double ring 双轮
   for(let layer=0;layer<2;layer++){const n=layer?82:64,spd=layer?.78:.47;for(let i=0;i<n;i++){const a=i/n*6.2832+layer*.39,rj=(r()-.5)*.024,s=speed*spd*(.96+r()*.08);addSpark({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1,decay:.0005+r()*.00024,col:pal[(i+layer)%pal.length],size:.85+r()*1.3,bright:r(),grav:.00000026})}}
   for(let i=0;i<28;i++){const a=r()*6.2832,s=speed*(.08+r()*.24);addSpark({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1,decay:.0008+r()*.00035,col:pal[2],size:.6+r()*1,bright:1,grav:.00000015})}
 }
}
function launch(wish,delay=0){
 const sp=spec(wish.text),r=rng(sp.seed^0xa53c9e1);
 const startX=W*(.22+r()*.56),targetX=Math.max(W*.17,Math.min(W*.83,startX+(r()-.5)*W*.17)),targetY=H*(.34+r()*.22),dur=920+r()*420;
 const rocket={x0:startX,x1:targetX,y0:H+12,y1:targetY,t0:performance.now()+delay,dur,sp,text:wish.text,trail:[],exploded:false};
 rockets.push(rocket);
 playLaunchSound(sp,dur,delay);
 setTimeout(()=>{if(delay===0)showBanner(wish,sp);setActive(wish.id)},delay);
}
function setActive(id){document.querySelectorAll('.wish-chip').forEach(c=>c.classList.toggle('active',c.dataset.id===id));setTimeout(()=>document.querySelectorAll('.wish-chip.active').forEach(c=>{if(c.dataset.id===id)c.classList.remove('active')}),2600)}
function frame(now){
 drawStars(now);const dt=Math.min(32,now-last);last=now;
 ctx.globalCompositeOperation='lighter';
 for(let i=rockets.length-1;i>=0;i--){const r=rockets[i];if(now<r.t0)continue;const p=Math.min(1,(now-r.t0)/r.dur);const ease=1-Math.pow(1-p,1.75);const x=r.x0+(r.x1-r.x0)*ease,y=r.y0+(r.y1-r.y0)*ease;r.trail.push([x,y]);if(r.trail.length>17)r.trail.shift();
   for(let j=0;j<r.trail.length;j++){const q=j/r.trail.length;ctx.globalAlpha=q*.35;ctx.fillStyle=`rgb(${r.sp.pal.c[0]})`;ctx.beginPath();ctx.arc(r.trail[j][0]+(rand()-.5)*2,r.trail[j][1]+rand()*3,.6+q*1.8,0,6.2832);ctx.fill()}
   ctx.globalAlpha=1;ctx.fillStyle='#fff8e8';ctx.beginPath();ctx.arc(x,y,2.1,0,6.2832);ctx.fill();
   if(p>=1){explode(x,y,r.sp);rockets.splice(i,1)}
 }
 for(let i=flashes.length-1;i>=0;i--){const f=flashes[i];f.life-=dt*.0026;if(f.life<=0){flashes.splice(i,1);continue}ctx.globalAlpha=f.life*.24;ctx.fillStyle=`rgb(${f.col})`;ctx.beginPath();ctx.arc(f.x,f.y,(1-f.life)*W*.24+35,0,6.2832);ctx.fill()}
 ctx.globalAlpha=1;
 for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.life-=s.decay*dt;if(s.life<=0){sparks.splice(i,1);continue}const ox=s.x,oy=s.y;s.vy+=s.grav*dt;s.vx*=1-(s.drag||.00078)*dt;s.vy*=1-(s.drag||.00078)*.43*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;const a=Math.pow(Math.max(0,s.life),1.35)*(.6+.4*s.bright);ctx.strokeStyle=`rgba(${s.col[0]},${s.col[1]},${s.col[2]},${(a*.86).toFixed(3)})`;ctx.lineWidth=Math.max(.75,s.size*(.5+.45*s.life));ctx.lineCap='round';ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(s.x,s.y);ctx.stroke();if(s.bright>.5){ctx.globalAlpha=a*.17;ctx.fillStyle=`rgb(${s.col})`;ctx.beginPath();ctx.arc(s.x,s.y,s.size*3.25,0,6.2832);ctx.fill();ctx.globalAlpha=1}ctx.fillStyle=`rgb(${Math.round(s.col[0]*.86+255*.14)},${Math.round(s.col[1]*.86+255*.14)},${Math.round(s.col[2]*.86+255*.14)})`;ctx.beginPath();ctx.arc(s.x,s.y,s.size*(.48+.58*s.life),0,6.2832);ctx.fill()}
 ctx.globalCompositeOperation='source-over';requestAnimationFrame(frame);
}
resize();addEventListener('resize',resize);requestAnimationFrame(t=>{last=t;frame(t)});

/* ---------- private wish wallet: localStorage only ---------- */
const KEY='wishfireworks.v1', MAX=24;
let wishes=[];try{const raw=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(raw))wishes=raw.filter(w=>w&&typeof w.text==='string'&&w.text.length<=40).slice(0,MAX).map(w=>({id:String(w.id||('w_'+Math.random().toString(36).slice(2))),text:w.text,createdAt:+w.createdAt||Date.now()}))}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(wishes))}catch(e){}}
const input=$('#wish-input'),count=$('#char-count'),river=$('#star-river'),chips=$('#wish-chips'),riverCount=$('#river-count'),igniteAllBtn=$('#ignite-all'),banner=$('#wish-banner'),bannerTag=$('.wish-tag'),bannerText=$('#wish-banner-text'),bannerKind=$('#wish-kind'),toast=$('#toast'),soundBtn=$('#sound-btn'),soundLabel=$('#sound-label'),gift=$('#shared-gift'),giftText=$('#gift-wish-text'),giftKind=$('#gift-kind'),giftPlay=$('#gift-play');
let toastT=0;function say(t){toast.textContent=t;toast.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>toast.classList.remove('show'),3200)}
function baseURL(){const u=new URL(location.href);u.search='';u.hash='';return u.href}
function wishLink(w){const u=new URL(baseURL());u.searchParams.set('wish',w.text);return u.href}
async function copyURL(url){try{await navigator.clipboard.writeText(url);return true}catch(e){try{const t=document.createElement('textarea');t.value=url;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();document.execCommand('copy');t.remove();return true}catch(err){prompt('复制这个链接：',url);return false}}}
async function shareWish(w){if(location.protocol==='file:'){say('本地预览不能把专属链接发给别人；上线后可用。');return}if(await copyURL(wishLink(w)))say('这朵烟花的专属链接已复制，发给朋友吧。')}
function syncSound(){soundBtn.setAttribute('aria-pressed',String(soundOn));soundLabel.textContent=soundOn?'音效 开':'音效 关';soundBtn.title=soundOn?'关闭烟花音效':'开启烟花音效';if(master)master.gain.value=soundOn?.58:0}
soundBtn.addEventListener('click',()=>{soundOn=!soundOn;try{localStorage.setItem('wishfireworks.sound.v1',soundOn?'1':'0')}catch(e){}if(soundOn){ensureAudio();syncSound();playLaunchSound(spec('升空音效'),760);say('升空音效已开启。')}else{syncSound();say('音效已关闭，烟花照常点亮。')}});
syncSound();
function syncCount(){count.textContent=input.value.length+' / 40'}
input.addEventListener('input',syncCount);syncCount();
function renderRiver(){
 river.classList.toggle('show',wishes.length>0);riverCount.textContent=wishes.length+' 颗';igniteAllBtn.hidden=wishes.length<2;
 chips.replaceChildren();
 for(const w of wishes){const sp=spec(w.text);const chip=document.createElement('div');chip.className='wish-chip';chip.dataset.id=w.id;chip.setAttribute('role','listitem');
   const main=document.createElement('button');main.type='button';main.className='chip-main';main.title='再点亮这颗愿望';const dot=document.createElement('i');dot.className='dot';dot.style.setProperty('--c',sp.css);const tx=document.createElement('span');tx.textContent=w.text;main.append(dot,tx);main.addEventListener('click',()=>{launch(w,0);document.body.classList.add('dimmed')});
   const share=document.createElement('button');share.type='button';share.className='chip-share';share.title='分享这朵烟花';share.setAttribute('aria-label','分享这朵烟花');share.textContent='↗';share.addEventListener('click',()=>shareWish(w));
   const del=document.createElement('button');del.type='button';del.className='chip-del';del.setAttribute('aria-label','删除这个愿望');del.textContent='×';del.addEventListener('click',()=>{if(!confirm('要删除这个愿望吗？删除后不能恢复。'))return;wishes=wishes.filter(x=>x.id!==w.id);save();renderRiver();say('这颗愿望已经收回了。')});
   chip.append(main,share,del);chips.appendChild(chip);
 }
}
function showBanner(wish,sp){
 bannerTag.textContent=wish.fromShare?'A FIREWORK FROM A FRIEND':'A FIREWORK FOR YOU';
 bannerText.textContent='「'+wish.text+'」';bannerKind.textContent=(wish.fromShare?'朋友分享的烟花 · ':'你的专属烟花 · ')+sp.label;bannerKind.style.setProperty('--kind',sp.css);banner.style.setProperty('--kind',sp.css);
 banner.classList.remove('show');void banner.offsetWidth;banner.classList.add('show');
 clearTimeout(activeTimer);activeTimer=setTimeout(()=>banner.classList.remove('show'),4900);
 document.body.classList.add('dimmed');
}
$('#wish-form').addEventListener('submit',e=>{
 e.preventDefault();let text=input.value.replace(/\s+/g,' ').trim();if(!text){say('先写下一句愿望吧，哪怕只有几个字。');input.focus();const f=$('.form');f.classList.remove('shake');void f.offsetWidth;f.classList.add('shake');return}
 if([...text].length>40)text=[...text].slice(0,40).join('');
 let w=wishes.find(x=>x.text===text);
 if(w){say('这颗愿望已经在你的星河里了，再为你点亮一次。')}else{if(wishes.length>=MAX){say('你的星河已经装满了 24 颗愿望，删掉一颗再写吧。');return}w={id:'w_'+Date.now().toString(36)+Math.floor(rand()*999),text,createdAt:Date.now()};wishes.push(w);save();renderRiver()}
 launch(w,0);input.value='';syncCount();input.blur();
});
input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('#wish-form').requestSubmit()}});
let seq=false,seqTimers=[];function igniteAll(){if(!wishes.length||seq)return;seq=true;if(soundOn)ensureAudio();igniteAllBtn.disabled=true;seqTimers.forEach(clearTimeout);seqTimers=[];wishes.forEach((w,i)=>{seqTimers.push(setTimeout(()=>{launch(w,0);setActive(w.id)},i*700))});seqTimers.push(setTimeout(()=>{seq=false;igniteAllBtn.disabled=false},wishes.length*700+2200))}
igniteAllBtn.addEventListener('click',igniteAll);

/* ---------- countdown & midnight encore ---------- */
const target=new Date(2027,0,1,0,0,0,0).getTime();let midnight=false;
function tick(){const ms=target-Date.now(),el=$('#countdown');if(ms<=0){el.innerHTML='<i></i><strong>2027 · 新年快乐</strong>';if(!midnight){midnight=true;setTimeout(()=>{document.body.classList.add('dimmed');if(wishes.length)igniteAll();else{const demo={text:'新年快乐，愿所愿皆成真'};showBanner(demo,spec(demo.text));launch(demo,0)}},650)}return}const s=Math.floor(ms/1000),d=Math.floor(s/86400),h=String(Math.floor(s%86400/3600)).padStart(2,'0'),m=String(Math.floor(s%3600/60)).padStart(2,'0'),sec=String(s%60).padStart(2,'0');el.innerHTML='<i></i><span>距 2027 · <strong>'+d+' 天 '+h+':'+m+':'+sec+'</strong></span>'}
tick();setInterval(tick,1000);

/* ---------- share links: page-only link + one-firework link ---------- */
$('#share-btn').addEventListener('click',async()=>{if(location.protocol==='file:'){say('现在是本地预览；上线成链接后这里可以一键复制分享。');return}if(await copyURL(baseURL()))say('链接已复制，可以去朋友圈分享了。')});
/* ---------- receiving a friend's firework (the wish is in the URL only; not saved locally) ---------- */
let sharedWish=null;
try{
 const incoming=new URLSearchParams(location.search).get('wish');
 if(incoming){let text=[...incoming.replace(/\s+/g,' ').trim()].slice(0,40).join('');if(text){const sp=spec(text);sharedWish={id:null,text,fromShare:true};gift.hidden=false;giftText.textContent='「'+text+'」';giftKind.textContent='专属烟花 · '+sp.label;giftKind.style.color=sp.css;giftPlay.addEventListener('click',()=>{launch(sharedWish,0);document.body.classList.add('dimmed');giftPlay.textContent='再点亮一次';});}}
}catch(e){}
renderRiver();
})();
