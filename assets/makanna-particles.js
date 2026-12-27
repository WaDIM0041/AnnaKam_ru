(() => {

const section = document.getElementById('makanna-particles');
const stage = section.querySelector('.makanna-stage');
const logo = stage.querySelector('svg');
const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden','true');
const ctx = canvas.getContext('2d');
const width = 500;
const height = 220;
const particles = [];
const mask = document.createElement('canvas');
mask.width = 1000;
mask.height = 440;
const ink = mask.getContext('2d');
ink.scale(2,2);
ink.translate(28.5,71);
ink.lineWidth = 8;
ink.lineJoin = ink.lineCap = 'round';
for (const path of logo.querySelectorAll('path')) {
  ink.save();
  ink.translate(path.transform.baseVal.getItem(0).matrix.e,0);
  ink.stroke(new Path2D(path.getAttribute('d')));
  ink.restore();
}
const pixels = ink.getImageData(0,0,mask.width,mask.height).data;
for (let y=1; y<mask.height; y+=4) {
  for (let x=1; x<mask.width; x+=4) {
    if (pixels[(y*mask.width+x)*4+3]<120) continue;
    const homeX = x/2 + Math.random()*.7;
    const homeY = y/2 + Math.random()*.7;
    const angle = Math.random()*Math.PI*2;
    const radius = Math.sqrt(Math.random())*36;
    particles.push({
      homeX,homeY,x:homeX,y:homeY,vx:0,vy:0,
      dx:radius*Math.cos(angle),dy:radius*Math.sin(angle),
      size:.65+Math.random()*.56,
      color:'hsl('+(157+109*homeX/width)+' 89% '+(58+Math.random()*22)+'%)',
      speed:1.6+Math.random()*3.8,twist:Math.random()*2-1
    });
  }
}
stage.append(canvas);
stage.classList.add('ready');
let scale, leftOffset, topOffset, frame, last, autoStart, pointer, burstEnd, holdEnd;
const header = document.querySelector(".site-header");
const motion = matchMedia('(prefers-reduced-motion: reduce)');
function draw(){
  ctx.clearRect(-leftOffset,-topOffset,canvas.width/scale,canvas.height/scale);
  for (const p of particles){
    ctx.fillStyle=p.color;
    ctx.beginPath();
    ctx.arc(p.x,p.y,p.size,0,Math.PI*2);
    ctx.fill();
  }
}
function resize(){
  const ratio = Math.min(2,devicePixelRatio);
  canvas.width = Math.round(stage.clientWidth*ratio);
  canvas.height = Math.round(stage.clientHeight*ratio);
  scale = Math.min(canvas.width/width, canvas.height/height, 2*ratio);
  leftOffset = (canvas.width/scale-width)/2;
  topOffset = (canvas.height/scale-height)/2;
  ctx.setTransform(scale,0,0,scale,leftOffset*scale,topOffset*scale);
  draw();
}
function reset(){
  cancelAnimationFrame(frame);
  frame=last=autoStart=burstEnd=holdEnd=0;
  pointer=null;
  for (const p of particles){
    p.x=p.homeX;
    p.y=p.homeY;
    p.vx=p.vy=0;
  }
  draw();
}
function scatter(x,y,now){
  burstEnd=now+460;
  for (const p of particles){
    const angle=Math.atan2(p.y-y,p.x-x)+p.twist;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const roomX = dx > 0 ? width + leftOffset - p.x : p.x + leftOffset;
    const roomY = dy > 0 ? height + topOffset - p.y : p.y + topOffset;
    const speed = Math.min(p.speed, Math.max(0, roomX-8)/(20*Math.max(.001,Math.abs(dx))),
      Math.max(0, roomY-8)/(20*Math.max(.001,Math.abs(dy))));
    p.vx=dx*speed;
    p.vy=dy*speed;
  }
}
function tick(now){
  const elapsed=last?Math.min((now-last)/16.67,8):1;
  last=now;
  const count=Math.max(1,Math.ceil(elapsed));
  const step=elapsed/count;
  if (autoStart){
    const age=now-autoStart;
    if (age>=0 && !burstEnd) scatter(250,110,now);
    if (age>460 && age<3350){
      const progress=(age-460)/2890;
      pointer={x:250-154*Math.cos(progress*Math.PI),y:110+30*Math.sin(progress*Math.PI*2)};
    }
    if (age>=3350){
      pointer=null;
      autoStart=0;
    }
  }
  const bursting=now<burstEnd;
  const gathering=pointer && !bursting && (autoStart || now<holdEnd);
  const spring = bursting ? .002 : gathering ? .041 : .047;
  const friction = (bursting ? .94 : gathering ? .70 : .74) ** step;
  let moving=false;
  for (const p of particles){
    const x=gathering?pointer.x+p.dx:p.homeX;
    const y=gathering?pointer.y+p.dy:p.homeY;
    for (let i=0;i<count;i++){
      p.vx=(p.vx+(x-p.x)*spring*step)*friction;
      p.vy=(p.vy+(y-p.y)*spring*step)*friction;
      p.x+=p.vx*step;
      p.y+=p.vy*step;
    }
    moving ||= Math.abs(x-p.x)+Math.abs(y-p.y)+Math.abs(p.vx)+Math.abs(p.vy)>.12;
  }
  if (autoStart || bursting || gathering || moving){
    draw();
    frame=requestAnimationFrame(tick);
  }else{
    const restingPointer=pointer;
    reset();
    pointer=restingPointer;
  }
}
function start(){
  if(!frame) frame=requestAnimationFrame(tick);
}
function play(delay){
  reset();
  autoStart=performance.now()+delay;
  start();
}
function keepCloudInside(value, min, max){
  const guard = Math.min(56, (max-min)/4);
  const zone = 2*guard;
  if (value < min+zone) return min+guard+guard*(Math.max(0,value-min)/zone)**2;
  if (value > max-zone) return max-guard-guard*(Math.max(0,max-value)/zone)**2;
  return value;
}
function point(e){
  const rect=stage.getBoundingClientRect();
  const unitsX = canvas.width/(scale*rect.width);
  const unitsY = canvas.height/(scale*rect.height);
  const headerBottom = Math.max(0,header?.getBoundingClientRect().bottom ?? 0);
  const visibleTop = Math.max(rect.top,headerBottom);
  const visibleBottom = Math.min(rect.bottom,innerHeight);
  const hasRoom = (visibleBottom-visibleTop)*unitsY >= 112;
  const minY = hasRoom ? (visibleTop-rect.top)*unitsY-topOffset : -topOffset;
  const maxY = hasRoom ? (visibleBottom-rect.top)*unitsY-topOffset : height+topOffset;
  return {
    x:keepCloudInside((e.clientX-rect.left)*unitsX-leftOffset,-leftOffset,width+leftOffset),
    y:keepCloudInside((e.clientY-rect.top)*unitsY-topOffset,minY,maxY)
  };
}
function enter(e){
  if (motion.matches) return;
  if(e.pointerType==='touch' && e.type==='pointerenter') return;
  autoStart=holdEnd=0;
  pointer=point(e);
  scatter(pointer.x,pointer.y,performance.now());
  start();
}
stage.addEventListener('pointerenter',enter);
stage.addEventListener('pointerdown',e=>{
  enter(e);
});
stage.addEventListener('pointermove',e=>{
  if(autoStart || motion.matches || (e.pointerType === 'touch' && !e.buttons)) return;
  if(!pointer){
    enter(e);
    return;
  }
  const next=point(e);
  if(Math.hypot(next.x-pointer.x,next.y-pointer.y)<.8) return;
  pointer=next;
  holdEnd=performance.now()+800;
  start();
});
function leave(){
  if(autoStart) return;
  pointer=null;
  holdEnd=burstEnd=0;
}
stage.addEventListener('pointerleave',leave);
stage.addEventListener('pointercancel',leave);
stage.addEventListener('pointerup',e=>{if(e.pointerType==='touch') leave()});
motion.addEventListener('change',()=>{if(motion.matches) reset()});
document.addEventListener('visibilitychange',()=>{if(document.hidden) reset()});
new ResizeObserver(resize).observe(stage);
resize();
let shown = false;
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) {
    reset();
    return;
  }
  if (!shown && !motion.matches) {
    shown = true;
    if (!stage.matches(':hover')) play(750);
  }
}, { threshold: .55 }).observe(stage);

})();
