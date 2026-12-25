const $=id=>document.getElementById(id),g=$('c').getContext('2d');
const C=300,R=285,GEARS=[[C-R+26,C-20,19],[C-R+26,C+20,19]],TAU=Math.PI*2;
let level=1,balls,angle,r,target,hue=0,paused=false,done,flash=0,last;

// glass clink: two short high tones
let ac,soundOn=false,lastClink=0;
function clink(power){
  if(!soundOn||!ac||power<50||ac.currentTime-lastClink<.035)return;
  const t=lastClink=ac.currentTime,f=2100+Math.random()*1400,vol=Math.min(.12,power/3000);
  for(const [m,v,d] of [[1,1,.12],[2.76,.45,.06]]){
    const o=ac.createOscillator(),a=ac.createGain();
    o.frequency.value=f*m;
    a.gain.setValueAtTime(vol*v,t);a.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d);
  }
}
const sprites={};
function glassBall(h){
  const key=Math.round(h/15)*15+'-'+r;
  if(sprites[key])return sprites[key];
  const c=document.createElement('canvas'),n=r*4;c.width=c.height=n;
  const x=c.getContext('2d'),m=n/2,hu=Math.round(h/15)*15;
  const gr=x.createRadialGradient(m*.7,m*.65,m*.05,m,m,m);
  gr.addColorStop(0,`hsla(${hu},100%,92%,.95)`);gr.addColorStop(.35,`hsla(${hu},95%,65%,.6)`);
  gr.addColorStop(.8,`hsla(${hu},90%,45%,.75)`);gr.addColorStop(1,`hsla(${hu},100%,82%,.95)`);
  x.fillStyle=gr;x.beginPath();x.arc(m,m,m-1,0,TAU);x.fill();
  x.fillStyle='#ffffffd9';x.beginPath();x.ellipse(m*.65,m*.52,m*.27,m*.16,-.7,0,TAU);x.fill();
  x.strokeStyle='#ffffff80';x.lineWidth=2;x.beginPath();x.arc(m,m,m*.74,.3,1.5);x.stroke();
  return sprites[key]=c;
}
let running=false,shards=[],dir=1; // dir: 1 clockwise, -1 reverse
function crashSound(){
  if(!soundOn||!ac)return;
  const t=ac.currentTime;
  for(let i=0;i<45;i++){
    const o=ac.createOscillator(),a=ac.createGain(),at=t+Math.random()**2*.7;
    o.frequency.value=1500+Math.random()*5500;
    a.gain.setValueAtTime(.05,at);a.gain.exponentialRampToValueAtTime(.0001,at+.15);
    o.connect(a).connect(ac.destination);o.start(at);o.stop(at+.15);
  }
}
function shatter(){
  done=true;crashSound();
  for(let i=0;i<36;i++){
    const a=i*TAU/36,d=R+4;
    shards.push({x:C+Math.cos(a)*d,y:C+Math.sin(a)*d,a,vx:Math.cos(a)*(60+Math.random()*180),vy:Math.sin(a)*150-120,spin:Math.random()*8-4,len:25+Math.random()*30});
  }
  for(const b of balls){b.vx=(b.x-C)*.6+Math.random()*60-30;b.vy=(b.y-C)*.4-Math.random()*120}
}
function fall(dt){
  for(const q of [...balls,...shards]){q.vy+=800*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.spin)q.a+=q.spin*dt}
  if(balls.every(b=>b.y>620))$('next').hidden=false;
}
function addBall(rad,ang,wait){
  hue=(hue+137.5)%360;
  balls.push({x:C+Math.cos(ang)*rad,y:C+Math.sin(ang)*rad,vx:0,vy:0,h:hue,wait});
}
function start(){
  r=Math.max(9,15-level);
  target=Math.floor(.75*(R/r)**2);
  balls=[];shards=[];dir=1;angle=0;done=false;addBall(R*.6,.5,0);
  $('next').hidden=true;
}
// the stick is solid: balls cannot pass through it
function stick(b,w){
  const dx=b.x-C,dy=b.y-C,d=Math.hypot(dx,dy)||1;
  const h=Math.asin(Math.min(1,(r+4)/d)),rel=((Math.atan2(dy,dx)-angle)*dir%TAU+TAU)%TAU;
  if(rel>=h&&rel<=TAU-h)return;
  const front=rel<h||h>=TAU/2,a=angle+dir*(front?h:-h),tx=-Math.sin(a)*dir,ty=Math.cos(a)*dir;
  b.x=C+Math.cos(a)*d;b.y=C+Math.sin(a)*d;
  const p=b.vx*tx+b.vy*ty,v=w*d;
  if(front&&p<v){
    clink(v-p);
    // stick launches the ball toward the gears
    const q=Math.atan2(C-b.y,C-R+26-b.x)+(Math.random()-.5)*.5;
    b.vx=Math.cos(q)*260;b.vy=Math.sin(q)*260;
  }else if(!front&&p>v){b.vx-=tx*2*(p-v);b.vy-=ty*2*(p-v)}
}
function step(dt){
  const w=+$('speed').value,h=dt/4;
  for(const b of balls)b.wait-=dt;
  for(let k=0;k<4;k++){
    angle+=h*w*dir;
    for(const b of balls){b.x+=b.vx*h;b.y+=b.vy*h}
    for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){
      const a=balls[i],b=balls[j],dx=b.x-a.x,dy=b.y-a.y,q=dx*dx+dy*dy;
      if(q>=4*r*r||!q)continue;
      const d=Math.sqrt(q),nx=dx/d,ny=dy/d,o=(2*r-d)/2,p=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
      a.x-=nx*o;a.y-=ny*o;b.x+=nx*o;b.y+=ny*o;
      if(p>0){clink(p);a.vx-=p*nx;a.vy-=p*ny;b.vx+=p*nx;b.vy+=p*ny}
    }
    for(const b of balls){
      stick(b,w);
      const dx=b.x-C,dy=b.y-C,d=Math.hypot(dx,dy);
      if(d>R-r){
        const nx=dx/d,ny=dy/d,p=b.vx*nx+b.vy*ny;
        b.x=C+nx*(R-r);b.y=C+ny*(R-r);
        if(p>0){clink(p);b.vx-=2*p*nx;b.vy-=2*p*ny}
      }
    }
  }
  // balls never stop
  for(const b of balls){
    let v=Math.hypot(b.vx,b.vy);
    if(v<1){const q=Math.random()*TAU;b.vx=Math.cos(q);b.vy=Math.sin(q);v=1}
    const k=Math.max(150,Math.min(300,v))/v;b.vx*=k;b.vy*=k;
  }
  // gears: ball stays and 2 new ones appear
  const hit=balls.filter(b=>b.wait<=0&&GEARS.some(q=>Math.hypot(b.x-q[0],b.y-q[1])<r+q[2]));
  for(const b of hit){
    if(balls.length>=target)break;
    b.wait=1.5;
    for(const o of [-.5,.5]){
      if(balls.length>=target)break;
      addBall(R-3.5*r,Math.PI+o*.4,1.5);
      const n=balls[balls.length-1];n.vx=200*Math.cos(o*2);n.vy=200*Math.sin(o*2);
    }
    flash=.3;
  }
  if(balls.length>=target)shatter();
}
function dot(x,y,rad,color){g.fillStyle=color;g.beginPath();g.arc(x,y,rad,0,TAU);g.fill()}
function gear(x,y,rad,rot){
  g.fillStyle=flash>0?'#fff1b8':'#ffd23f';g.beginPath();
  for(let i=0;i<32;i++){
    const a=rot+i*TAU/32,d=i%4<2?rad+3:rad-4;
    g.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d);
  }
  g.closePath();g.fill();dot(x,y,rad*.32,'#000');
}
function draw(){
  g.clearRect(0,0,600,600);
  if(done){
    for(const b of balls)g.drawImage(glassBall(b.h),b.x-r,b.y-r,r*2,r*2);
    for(const q of shards){
      g.save();g.translate(q.x,q.y);g.rotate(q.a);
      g.fillStyle='#bfe6ff55';g.strokeStyle='#e8f7ffcc';g.lineWidth=1.5;
      g.beginPath();g.moveTo(0,-q.len);g.lineTo(9,q.len*.6);g.lineTo(-12,q.len*.2);g.closePath();g.fill();g.stroke();
      g.restore();
    }
    g.lineWidth=8;g.strokeStyle='#000';g.fillStyle='#ffd23f';g.font='bold 34px system-ui';g.textAlign='center';
    g.strokeText('Level '+level+' complete!',C,312);g.fillText('Level '+level+' complete!',C,312);
    return;
  }
  let gr=g.createRadialGradient(C-90,C-110,20,C,C,R+8);
  gr.addColorStop(0,'#ffffff30');gr.addColorStop(.55,'#8fc8ff12');gr.addColorStop(1,'#a9dcff55');
  g.fillStyle=gr;g.beginPath();g.arc(C,C,R+8,0,TAU);g.fill();
  g.lineWidth=2;g.strokeStyle='#d8efffaa';g.stroke();
  GEARS.forEach((q,i)=>gear(q[0],q[1],q[2],(i?-angle:angle)*2+i*.39));
  for(const b of balls)g.drawImage(glassBall(b.h),b.x-r,b.y-r,r*2,r*2);
  g.lineCap='round';
  for(const [width,color] of [[11,'#bfe6ff66'],[5,'#e8f7ffcc'],[1.5,'#ffffff']]){
    g.lineWidth=width;g.strokeStyle=color;
    g.beginPath();g.moveTo(C,C);g.lineTo(C+Math.cos(angle)*R,C+Math.sin(angle)*R);g.stroke();
  }
  dot(C,C,12,'#d8efff');dot(C-3,C-4,4,'#fff');
  // shine on the big glass sphere
  g.lineWidth=12;g.strokeStyle='#ffffff38';g.beginPath();g.arc(C,C,R-10,3.5,4.6);g.stroke();
  g.lineWidth=5;g.strokeStyle='#ffffff25';g.beginPath();g.arc(C,C,R-8,.4,1.2);g.stroke();
}
function loop(now){
  const dt=Math.min(.02,(now-(last??now))/1000);last=now;
  if(running&&!paused){if(done)fall(dt);else{step(dt);flash-=dt}}
  draw();
  $('info').textContent=`Level ${level}: ${balls.length} / ${target} balls (${Math.floor(balls.length/target*100)}%)`;
  requestAnimationFrame(loop);
}
$('sound').onclick=e=>{
  soundOn=!soundOn;
  if(soundOn){ac??=new AudioContext();ac.resume()}
  e.target.textContent=soundOn?'Sound Off':'Sound On';
  e.target.setAttribute('aria-pressed',soundOn);
  clink(300);
};
// iOS: resume audio after an interruption
document.addEventListener('pointerup',()=>{if(soundOn&&ac&&ac.state!=='running')ac.resume()});
// tap the circle (or press Space) to reverse the stick
function reverse(){if(running&&!paused&&!done){dir=-dir;clink(300)}}
$('c').addEventListener('pointerdown',reverse);
document.addEventListener('keydown',e=>{
  if(e.code==='Space'&&!e.repeat&&!['BUTTON','INPUT'].includes(e.target.tagName)){e.preventDefault();reverse()}
});
$('pause').onclick=e=>{paused=!paused;e.target.textContent=paused?'Resume':'Pause'};
// first press starts the game, later presses restart the level
$('restart').onclick=e=>{
  if(running)start();
  running=true;paused=false;
  e.target.textContent='Restart';e.target.classList.remove('go');
  $('pause').textContent='Pause';$('pause').disabled=false;
};
$('next').onclick=()=>{level++;start()};
start();requestAnimationFrame(loop);
