(() => {
// Pointer and keyboard controls share the same bounded sticker state.
const wall=document.querySelector('.sticker-wall');
const hint=wall.querySelector('.wall-label');
const gravityButton=wall.querySelector('.gravity');
const antiButton=wall.querySelector('.antigravity');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const stickerNames=['箭頭','斜線','大括號','角括號','井字號','乘號'];
let wallSize={width:wall.clientWidth,height:wall.clientHeight};
let pieces=[],gravity=false,antigravity=false,frame=0,lastTime=0,zIndex=1,active=null,moves=0,tipTimer;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
function say(text){clearTimeout(tipTimer);hint.textContent=text;tipTimer=setTimeout(()=>{hint.textContent=gravity?(antigravity?'拖起來，放手讓它飄！':'拖起來，試著丟出去！'):'拖動貼紙 · 點一下旋轉'},3500)}
function paint(p){p.el.style.transform=`translate(${p.x}px,${p.y}px) rotate(${p.angle}deg)`;}
function bounds(p){return {left:8,top:46,right:Math.max(8,wallSize.width-p.w-8),bottom:Math.max(46,wallSize.height-p.h-38)}}
function contain(p){const b=bounds(p);p.x=clamp(p.x,b.left,b.right);p.y=clamp(p.y,b.top,b.bottom)}
function pop(x,y){if(reducedMotion.matches)return;['+','{ }','✳︎'].forEach((text,i)=>{const el=document.createElement('span');el.className='play-pop';el.textContent=text;el.style.left=(x+i*13-12)+'px';el.style.top=(y+i*5)+'px';el.style.setProperty('--dx',(i-1)*30+'px');wall.append(el);setTimeout(()=>el.remove(),750)})}
function resetPieces(){wallSize={width:wall.clientWidth,height:wall.clientHeight};if(active)finishDrag(null,true);pieces.forEach(p=>{p.el.style.left='';p.el.style.top='';p.el.style.right='';p.el.style.bottom='';p.el.style.transform='';p.el.style.zIndex=''});pieces=Array.from(wall.querySelectorAll('.sticker')).map((el,i)=>{const p={el,x:el.offsetLeft,y:el.offsetTop,w:el.offsetWidth,h:el.offsetHeight,angle:[-15,10,-10,9,13,10][i],vx:0,vy:0,spin:0};el.style.left='0';el.style.top='0';el.style.right='auto';el.style.bottom='auto';contain(p);paint(p);return p})}
function tick(time){if(!gravity&&!antigravity){frame=0;return}const dt=Math.min((time-lastTime)/16.67||1,2);lastTime=time;for(const p of pieces){if(active?.p===p)continue;p.vy+=(antigravity?-.11:.22)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.angle+=(antigravity?.5:1)*p.spin*dt;p.vx*=Math.pow(.995,dt);const b=bounds(p);if(p.x<b.left||p.x>b.right){p.x=clamp(p.x,b.left,b.right);p.vx*=-.7;p.spin*=-.7}if(p.y>b.bottom){p.y=b.bottom;p.vy=-Math.abs(p.vy)*.54;p.vx*=.96;p.spin*=.92;if(Math.abs(p.vy)<.65){p.vy=0;p.spin*=.9}}if(p.y<b.top){p.y=b.top;p.vy=Math.abs(p.vy)*.5;}}
// Circular collision bounds keep the irregular glyphs from becoming a pile of overlapping images.
for(let i=0;i<pieces.length;i++)for(let j=i+1;j<pieces.length;j++){const a=pieces[i],b=pieces[j];const dx=b.x+b.w/2-a.x-a.w/2,dy=b.y+b.h/2-a.y-a.h/2;const distance=Math.hypot(dx,dy)||1,min=(Math.min(a.w,a.h)+Math.min(b.w,b.h))*.34;if(distance<min){const nx=dx/distance,ny=dy/distance,overlap=(min-distance)*.5;if(active?.p!==a){a.x-=nx*overlap;a.y-=ny*overlap}if(active?.p!==b){b.x+=nx*overlap;b.y+=ny*overlap}const closing=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(closing<0){const impulse=-closing*.7;if(active?.p!==a){a.vx-=impulse*nx;a.vy-=impulse*ny}if(active?.p!==b){b.vx+=impulse*nx;b.vy+=impulse*ny}}}}
for(const p of pieces){contain(p);paint(p)}frame=requestAnimationFrame(tick)}
function finishDrag(e,cancelled=false){if(!active)return;const a=active;active=null;a.p.el.classList.remove('dragging');if(a.p.el.hasPointerCapture(a.id))a.p.el.releasePointerCapture(a.id);if(cancelled){a.p.vx=a.p.vy=0;return}if(a.distance<5){a.p.angle+=30;pop(a.p.x+a.p.w/2,a.p.y+a.p.h/2);say('轉個角度，想法就不一樣。')}else{moves++;say(moves===3?'這張海報，開始有你的樣子了。':gravity?'漂亮的拋接！':'不錯的位置！再試試其他貼紙。')}paint(a.p)}
function setGravity(on,up=false){if(on&&reducedMotion.matches)return;antigravity=up;gravity=on;gravityButton.setAttribute('aria-pressed',String(on&&!up));antiButton.setAttribute('aria-pressed',String(on&&up));gravityButton.textContent=on&&!up?'↑ 暫停重力':'↓ 重力模式';antiButton.lastChild.textContent=on&&up?' 暫停反重力':' 反重力模式';wall.classList.toggle('is-gravity',on&&!up);wall.classList.toggle('is-antigravity',on&&up);if(on){pieces.forEach(p=>{p.vx=(Math.random()-.5)*7;p.vy=up?2:-Math.random()*4;p.spin=(Math.random()-.5)*2});lastTime=0;if(!frame)frame=requestAnimationFrame(tick);say(up?'重力反轉！靈感飄向天花板，Agent 們自己想。':'放手，讓靈感自由落下。')}else{cancelAnimationFrame(frame);frame=0;say(up?'Agent 收工，貼紙歸位。':'定格！繼續拼出你的版面。')}}
wall.querySelectorAll('.sticker').forEach((el,i)=>{el.draggable=false;el.tabIndex=0;el.setAttribute('role','button');el.setAttribute('aria-label',`移動${stickerNames[i]}貼紙，方向鍵移動，空白鍵旋轉`);el.addEventListener('pointerdown',e=>{if(active||e.button!==0)return;const p=pieces[i];if(!p)return;active={p,id:e.pointerId,startX:e.clientX,startY:e.clientY,x:p.x,y:p.y,lastX:e.clientX,lastY:e.clientY,lastT:performance.now(),distance:0};p.vx=p.vy=0;p.el.style.zIndex=String(++zIndex);p.el.classList.add('dragging');el.setPointerCapture(e.pointerId)});el.addEventListener('pointermove',e=>{const a=active;if(!a||a.id!==e.pointerId||a.p.el!==el)return;const now=performance.now(),dt=Math.max(now-a.lastT,8);a.distance=Math.hypot(e.clientX-a.startX,e.clientY-a.startY);a.p.x=a.x+e.clientX-a.startX;a.p.y=a.y+e.clientY-a.startY;a.p.vx=clamp((e.clientX-a.lastX)*16/dt,-18,18);a.p.vy=clamp((e.clientY-a.lastY)*16/dt,-18,18);a.p.spin=a.p.vx*.12;a.lastX=e.clientX;a.lastY=e.clientY;a.lastT=now;contain(a.p);paint(a.p)});el.addEventListener('pointerup',e=>{if(active?.id===e.pointerId)finishDrag(e)});el.addEventListener('pointercancel',()=>finishDrag(null,true));el.addEventListener('lostpointercapture',()=>{if(active?.p.el===el)finishDrag(null,true)});el.addEventListener('keydown',e=>{const p=pieces[i];if(!p)return;const keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter'];if(!keys.includes(e.key))return;e.preventDefault();if(e.key===' '||e.key==='Enter'){p.angle+=30;pop(p.x+p.w/2,p.y+p.h/2)}else{const step=e.shiftKey?30:12;if(e.key==='ArrowLeft')p.x-=step;if(e.key==='ArrowRight')p.x+=step;if(e.key==='ArrowUp')p.y-=step;if(e.key==='ArrowDown')p.y+=step}contain(p);paint(p);say('你的版面，你來決定。')})});
antiButton.addEventListener('click',()=>setGravity(gravity&&antigravity?false:true,true));
gravityButton.addEventListener('click',()=>setGravity(gravity&&!antigravity?false:true,false));
wall.querySelector('.shuffle').addEventListener('click',()=>{setGravity(false);resetPieces();pieces.forEach(p=>{const b=bounds(p);p.x=b.left+Math.random()*(b.right-b.left);p.y=b.top+Math.random()*(b.bottom-b.top);p.angle=(Math.random()-.5)*60;paint(p)});pop(wall.clientWidth/2,wall.clientHeight/2);say('新的排列，新的靈感。')});
let resizeTimer;new ResizeObserver(()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{const wasGravity=gravity;if(wasGravity)setGravity(false);resetPieces();if(wasGravity&&!reducedMotion.matches)setGravity(true,antigravity)},100)}).observe(wall);
window.addEventListener('load',resetPieces,{once:true});resetPieces();
document.addEventListener('visibilitychange',()=>{if(document.hidden&&gravity)setGravity(false)});
new IntersectionObserver(entries=>{if(!entries[0].isIntersecting&&gravity)setGravity(false)}).observe(wall);
reducedMotion.addEventListener('change',e=>{if(e.matches&&gravity)setGravity(false)});
function syncGravityPreference(){gravityButton.disabled=antiButton.disabled=reducedMotion.matches;}
reducedMotion.addEventListener('change',syncGravityPreference);syncGravityPreference();



})();
