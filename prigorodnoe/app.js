const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const nav=$('#nav'), menu=$('#menu'), prefs=$('#prefs');
function toggleNav(open){
 nav.classList.toggle('visible',open);
 menu.setAttribute('aria-expanded',String(open));
 menu.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');
}
menu.onclick=()=>toggleNav(!nav.classList.contains('visible'));
document.addEventListener('click',e=>{
 const box=e.target.closest('details');
 all('.drop[open]').forEach(item=>{if(item!==box||e.target.closest('a'))item.open=false});
 if(!e.target.closest('#menu')&&(!e.target.closest('#nav')||e.target.closest('a')))toggleNav(false);
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
 const drop=$('.drop[open]');
 if(drop){drop.open=false;drop.querySelector('summary').focus()}
 else if(nav.classList.contains('visible')){toggleNav(false);menu.focus()}
 }
});
function preference(key,enabled){
 document.documentElement.classList.toggle(key,enabled);
 $('#'+key).setAttribute('aria-pressed',String(enabled));
 try{localStorage.setItem('gupdo-'+key,String(enabled))}catch{}
}
for(const key of ['large','contrast','still']){
 let on=false;
 try{on=localStorage.getItem('gupdo-'+key)==='true'}catch{}
 preference(key,on);
 $('#'+key).onclick=()=>preference(key,!document.documentElement.classList.contains(key));
}
$('#reset').onclick=()=>['large','contrast','still'].forEach(key=>preference(key,false));
$('#eye').onclick=()=>prefs.showModal();
all('dialog').forEach(dialog=>{
 dialog.querySelector('.close').onclick=()=>dialog.close();
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
});
function swipe(el,callback){
 let x,y;
 el.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
 el.addEventListener('touchend',e=>{let dx=x-e.changedTouches[0].clientX;
 if(Math.abs(dx)>55&&Math.abs(dx)>1.4*Math.abs(y-e.changedTouches[0].clientY))callback(Math.sign(dx))});
}
const hero=$('.hero');
if(hero){
 let index=0;
 const photos=all('.hero-photo');
 function change(dir){
 index=(index+dir+photos.length)%photos.length;
 photos.forEach((photo,i)=>{photo.classList.toggle('current',i===index)});
 $('#count').textContent='0'+(index+1);
 $('#progress').style.setProperty('--step',index);
 $('#scene').textContent=photos[index].dataset.description;
 }
 $('#next').onclick=()=>change(1);
 $('#prev').onclick=()=>change(-1);
 swipe(hero,change);
 hero.addEventListener('keydown',e=>{if(e.key==='ArrowRight')change(1);if(e.key==='ArrowLeft')change(-1)});
}
const gallery=$('#gallery'), images=['pic_2-min','t1','t2','t3','t4','pic_1-min'];
let photo=0;
function showPicture(n){
 photo=(n+images.length)%images.length;
 $('#original').src='assets/'+images[photo]+'.webp';
 $('#imgCount').textContent=(photo+1)+' из '+images.length;
}
all('[data-photo]').forEach(el=>el.onclick=()=>{showPicture(Number(el.dataset.photo));gallery.showModal()});
$('#before').onclick=()=>showPicture(photo-1);
$('#after').onclick=()=>showPicture(photo+1);
swipe(gallery,d=>showPicture(photo+d));
gallery.addEventListener('keydown',e=>{if(e.key==='ArrowRight')showPicture(photo+1);if(e.key==='ArrowLeft')showPicture(photo-1)});
const offices=all('details.office');
offices.forEach(office=>office.addEventListener('toggle',()=>{
 if(office.open)offices.forEach(other=>{if(office!==other)other.open=false});
}));
const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>entries.forEach(({isIntersecting,target})=>{
 if(isIntersecting){target.classList.add('seen');observer.unobserve(target)}
}),{threshold:0.06}):null;
all('.reveal').forEach(el=>observer?.observe(el));

// Atmospheric layer. All coordinates follow the displayed photo crop.
if(hero) setupNature();
function setupNature(){
 const canvas=document.createElement('canvas');
 canvas.className='atmosphere';
 canvas.setAttribute('aria-hidden','true');
 $('.hero-photo:last-of-type').after(canvas);
 const c=canvas.getContext('2d');
 if(!c) return;
 const pause=document.createElement('button');
 pause.className='circle pause-scene';
 $('.hero-bottom .controls').append(pause);
 pause.onclick=()=>preference('still',!document.documentElement.classList.contains('still'));
 const photos=all('.hero-photo'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let w=0,h=0,visible=true,frame=0,last=0,elapsed=0,scene=0,fade=0;
 let ox=0,oy=0,pw=1,ph=1;
 const sin=Math.sin,cos=Math.cos,rand=Math.random;
 const motes=Array.from({length:200},()=>[rand(),rand(),rand(),rand()*6.28]);
 function resize(){
  const image=photos[scene],style=getComputedStyle(image);
  w=canvas.clientWidth;h=canvas.clientHeight;
  const resolution=Math.min(window.devicePixelRatio||1,1.5,1800/Math.max(1,w));
  canvas.width=Math.round(w*resolution);canvas.height=Math.round(h*resolution);
  c.setTransform(resolution,0,0,resolution,0,0);
  const aspect=image.naturalWidth/image.naturalHeight||2.53;
  pw=Math.max(w,h*aspect);ph=pw/aspect;
  const [x,y]=style.objectPosition.split(' ').map(parseFloat);
  ox=(w-pw)*x/100;oy=(h-ph)*y/100;
 }
 function sun(t){
  const x=Math.max(w*.37,ox+pw*.59),y=Math.max(-h*.055,oy+ph*.04);
  const length=h*1.25;
  c.save();c.translate(x,y);c.globalCompositeOperation='screen';
  const halo=c.createRadialGradient(0,0,0,0,0,h*.48);
  halo.addColorStop(0,'#fffedd');halo.addColorStop(.2,'#ffcb7799');halo.addColorStop(1,'#ffcc7100');
  c.fillStyle=halo;c.globalAlpha=.69+.22*sin(1.6*t);
  c.fillRect(-h*.48,-h*.48,h*.96,h*.96);
  const g=c.createRadialGradient(0,0,0,0,0,length);
  g.addColorStop(0,'#fffce6');g.addColorStop(.28,'#ffe3a4c7');
  g.addColorStop(.61,'#ffd68067');g.addColorStop(1,'#ffcd7900');
  c.fillStyle=g;
  for(let i=0;i<10;i++){
   c.save();
   const sweep=.094*sin(t*.94)+.043*cos(t*1.48+i*.7);
   c.rotate((w<526?-.93:-.18)+i*.149+sweep);
   const width=length*(.024+.065*(.5+.5*cos(i*3.65+t*.92)));
   const intensity=.42+.34*sin(t*1.62+i*2.2);
   for(let j=1;j<=5;j++){
    const s=width*j*.27;
    c.globalAlpha=intensity*(j===1?.4:.21);
    c.beginPath();c.moveTo(0,0);c.lineTo(-s,length);c.lineTo(s,length);c.fill();
   }
   c.restore();
  }
  c.restore();
 }
 const foliage=['birch','twig'].map(name=>{
  const branch=new Image();
  branch.decoding='async';
  branch.src='assets/'+name+'.webp';
  return branch;
 });
 function bough(image,x,y,span,angle,t,phase){
  if(!image.width || image.complete===false)return;
  const height=span*image.height/image.width;
  const gust=.038*sin(t*1.06+phase)+.012*sin(t*2.7+phase*2);
  c.save();
  c.translate(x,y);
  c.rotate(angle+gust);
  c.drawImage(image,0,-height*.25,span,height);
  c.restore();
 }
 function paint(t){
  c.clearRect(0,0,w,h);
  if(!scene){
   sun(t);
   const span=Math.min(w*.365,h*.85);
   bough(foliage[0],-span*.07,-span*.03,span,.04,t,0);
   bough(foliage[1],-span*.04,span*.044,span*.74,.29,t,.86);
   c.save();c.translate(w,0);c.scale(-1,1);
   bough(foliage[1],-span*.06,-span*.025,span*.99,.02,t,2.15);
   bough(foliage[0],-span*.13,span*.025,span*.74,.4,t,2.9);
   c.restore();
  }
  const count=scene===2?Math.min(200,w*.19):Math.min(105,w*.105);
  for(let i=0;i<count;i++){
   const [u,v,z,p]=motes[i];
   const wave=.5+.5*sin(t*(.6+z)+p);
   if(scene===1){
    const x=ox+pw*(.42+u*.57), y=oy+ph*(.555+v*.135)+sin(t*1.5+p)*2;
    c.globalAlpha=.87*Math.pow(wave,6);
    c.fillStyle='#fff6d0';c.fillRect(x,y,2+z*10,.6+1.3*z);
    continue;
   }
   const snow=scene===2;
   const x=(u*(w+80)+t*(4+z*7))%(w+80)-40+sin(t*.66+p)*16;
   const dy=t*(snow?24+z*43:-5-z*9);
   const y=((v*(h+50)+dy)%(h+50)+h+50)%(h+50)-25+sin(t*.54+p)*6;
   const radius=(snow?.75:.5)+z*z*(snow?2.35:1.6);
   c.fillStyle=snow?'#f6fcff':'#ffe5a1';
   c.globalAlpha=(snow?.38:.07)+wave*.52;
   c.beginPath();c.arc(x,y,radius,0,6.284);c.fill();
   c.globalAlpha*=.13;c.beginPath();c.arc(x,y,3*radius,0,6.284);c.fill();
  }
  c.globalAlpha=1;
 }
 function run(now){
  frame=requestAnimationFrame(run);
  if(now-last<32)return;
  elapsed+=Math.min(now-last,65)/1000;last=now;
  const index=photos.findIndex(p=>p.classList.contains('current'));
  if(index!==scene&&index>=0){scene=index;resize();fade=elapsed}
  canvas.style.opacity=Math.min(1,(elapsed-fade)*1.6);
  paint(scene===0 ? elapsed * 0.5 : elapsed);
 }
 function sync(){
  const stopped=document.documentElement.classList.contains('still');
  pause.setAttribute('aria-pressed',String(stopped));
  pause.setAttribute('aria-label',stopped?'Включить анимацию фона':'Остановить анимацию фона');
  const enabled=!stopped&&!reduced.matches&&!document.documentElement.classList.contains('contrast');
  canvas.hidden=!enabled;
  if(frame)cancelAnimationFrame(frame);
  frame=0;
  if(enabled&&visible&&!document.hidden){resize();frame=requestAnimationFrame(run)}
 }
 new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 if('ResizeObserver' in window)new ResizeObserver(resize).observe(hero);
 if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(hero);
 photos.forEach(image=>image.addEventListener('load',resize));
 document.addEventListener('visibilitychange',sync);
 reduced.addEventListener('change',sync);
 sync();
}
