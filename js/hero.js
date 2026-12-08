/* 首頁動畫：側面看一場排球對打，模擬 YOLO 每一幀的偵測框與追蹤 ID（示意，不是真的模型輸出） */
(function(){
  const cv=document.getElementById('court'); if(!cv||!cv.getContext) return;
  const ctx=cv.getContext('2d');
  const btn=document.getElementById('pauseBtn'), live=document.getElementById('liveCount');
  const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const YEL='#F4C21B', INK='#0D1B2E', SKIN='#EFCFAE';
  let W=0,H=0,fy=0,mpx=0,x0=0,cw=0;
  function size(){
    const dpr=Math.min(2,window.devicePixelRatio||1);
    W=cv.clientWidth; H=cv.clientHeight;
    cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); ctx.setTransform(dpr,0,0,dpr,0,0);
    fy=H*0.86;
    const tb=document.querySelector('.hero-title'), hb=cv.getBoundingClientRect();
    const textBottom=tb?tb.getBoundingClientRect().bottom-hb.top:H*0.5;
    const avail=Math.max(80,fy-textBottom-34);
    mpx=Math.min(avail/3.75, W/20.5); cw=18*mpx; x0=(W-cw)/2;
  }
  const X=f=>x0+f*cw, Yh=h=>fy-h*mpx;

  const P=[];
  [0.10,0.22,0.33,0.45].forEach((h,i)=>P.push({id:i+1,side:'A',home:h,col:'#F2F5FB'}));
  [0.55,0.67,0.78,0.90].forEach((h,i)=>P.push({id:i+5,side:'B',home:h,col:'#E2543F'}));
  P.forEach(p=>{p.f=p.home;p.j=0;p.up=false;p.seed=Math.random()*10;p.jit=[0,0,0,0];p.conf=.9;p.landT=-9;});
  P[0].f=-0.03;

  const C=[
    {f:-0.03,h:2.6,who:1,kind:'serve'},
    {f:0.82,h:0.9,who:8,kind:'pass'},
    {f:0.565,h:2.45,who:5,kind:'set'},
    {f:0.615,h:2.95,who:6,kind:'spike',block:4},
    {f:0.27,h:0.85,who:2,kind:'dig'},
    {f:0.43,h:2.45,who:3,kind:'set'},
    {f:0.385,h:2.95,who:4,kind:'spike',block:5},
    {f:0.76,h:0.85,who:7,kind:'dig'}
  ];
  const LOOP_TO=2, next=k=>k+1<C.length?k+1:LOOP_TO;
  function seg(k){
    const a=C[k], b=C[next(k)]; let d=1.05, peak=3.55;
    if(a.kind==='serve'){d=1.5;peak=3.7;}
    else if(a.kind==='spike'){d=0.5;peak=null;}
    else if(a.kind==='set'){d=0.85;peak=3.45;}
    return {a,b,d,peak};
  }
  let k=0,e=0,tAll=0,acc=0,running=!reduce,visible=true,last=null;
  const ball={f:C[0].f,h:C[0].h,v:0,show:true,conf:.7,jit:[0,0]};

  function update(dt){
    tAll+=dt; e+=dt;
    let s=seg(k);
    if(e>=s.d){
      e-=s.d;
      if(s.b.kind==='spike'){ byId(s.b.who).landT=tAll; if(s.b.block) byId(s.b.block).landT=tAll; }
      k=next(k); s=seg(k);
    }
    const t=Math.min(1,e/s.d);
    // ball
    const pf=ball.f, ph=ball.h;
    ball.f=s.a.f+(s.b.f-s.a.f)*t;
    if(s.peak===null){ ball.h=s.a.h+(s.b.h-s.a.h)*t; }
    else { const c=2*s.peak-(s.a.h+s.b.h)/2; ball.h=(1-t)*(1-t)*s.a.h+2*(1-t)*t*c+t*t*s.b.h; }
    if(dt>0) ball.v=Math.hypot((ball.f-pf)*18,ball.h-ph)/dt;
    // players
    P.forEach(p=>{
      let target=p.home;
      if(p.id===s.b.who) target=s.b.f;
      else if(s.b.block===p.id) target=p.side==='A'?0.47:0.53;
      if(!(k===0&&p.id===1&&t<0.3)) p.f+=(target-p.f)*Math.min(1,dt*3.2);
      const jumper=(s.b.kind==='spike')&&(p.id===s.b.who||p.id===s.b.block);
      if(jumper&&t>0.45) p.j=0.72*Math.sin(((t-0.45)/0.55)*Math.PI/2);
      else if(tAll-p.landT<0.3) p.j=0.72*Math.cos(((tAll-p.landT)/0.3)*Math.PI/2);
      else p.j=0;
      p.up=p.j>0.05||(s.b.kind==='set'&&p.id===s.b.who&&t>0.55)||(k===0&&p.id===1&&t<0.12);
    });
    acc+=dt;
    while(acc>=1/30){acc-=1/30;detect();}
  }
  function byId(id){return P[id-1];}
  function detect(){
    const r=()=>Math.random()*2-1;
    P.forEach(p=>{p.jit=[r()*.04,r()*.04,r()*.04,r()*.03];p.conf=Math.max(.8,Math.min(.97,.89+.06*Math.sin(tAll*.8+p.seed)+r()*.015));});
    const pv=ball.v>11?0.3:ball.v>8?0.7:0.97;
    ball.show=Math.random()<pv; ball.conf=.52+Math.random()*.22; ball.jit=[r()*.03,r()*.03];
    if(live){const n=ball.show?1:0;const html='<b>8</b> person・<b>'+n+'</b> sports ball';if(live.innerHTML!==html)live.innerHTML=html;}
  }

  function rrect(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();}
  function figure(p){
    const cx=X(p.f+0.004*Math.sin(tAll*1.3+p.seed)), j=p.j, m=mpx;
    ctx.fillStyle=p.col;
    rrect(cx-0.14*m,Yh(j+0.86),0.12*m,0.86*m,0.05*m);ctx.fill();
    rrect(cx+0.02*m,Yh(j+0.86),0.12*m,0.86*m,0.05*m);ctx.fill();
    ctx.fillStyle='rgba(13,27,46,.85)';rrect(cx-0.2*m,Yh(j+0.97),0.4*m,0.2*m,0.04*m);ctx.fill();
    ctx.fillStyle=p.col;rrect(cx-0.21*m,Yh(j+1.48),0.42*m,0.58*m,0.08*m);ctx.fill();
    ctx.strokeStyle=p.col;ctx.lineCap='round';ctx.lineWidth=Math.max(2,0.09*m);ctx.beginPath();
    if(p.up){ctx.moveTo(cx-0.16*m,Yh(j+1.4));ctx.lineTo(cx-0.09*m,Yh(j+2.1));ctx.moveTo(cx+0.16*m,Yh(j+1.4));ctx.lineTo(cx+0.11*m,Yh(j+2.1));}
    else{ctx.moveTo(cx-0.18*m,Yh(j+1.4));ctx.lineTo(cx-0.26*m,Yh(j+0.92));ctx.moveTo(cx+0.18*m,Yh(j+1.4));ctx.lineTo(cx+0.26*m,Yh(j+0.92));}
    ctx.stroke();
    ctx.fillStyle=SKIN;ctx.beginPath();ctx.arc(cx,Yh(j+1.63),0.12*m,0,Math.PI*2);ctx.fill();
    return cx;
  }
  function tag(x,y,text){
    ctx.font='600 11px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
    const w=ctx.measureText(text).width+10;
    ctx.fillStyle=YEL;ctx.fillRect(x-1,y-16,w,16);ctx.fillStyle=INK;ctx.fillText(text,x+4,y-4.5);
  }
  function draw(){
    ctx.fillStyle='#16316F';ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#102658';ctx.fillRect(0,fy,W,H-fy);
    ctx.fillStyle='rgba(255,255,255,.22)';ctx.fillRect(0,fy-1,W,2);
    ctx.fillStyle='rgba(255,255,255,.9)';ctx.fillRect(X(0),fy-1.5,cw,3);
    [0,1/3,2/3,1].forEach(f=>{ctx.fillRect(X(f)-1,fy-1.5,2,8);});
    // net (edge-on)
    ctx.fillStyle='#9FB3DD';ctx.fillRect(X(0.5)-2,Yh(2.55),4,2.55*mpx);
    ctx.fillStyle='rgba(255,255,255,.55)';ctx.fillRect(X(0.5)-3,Yh(2.24),6,1.0*mpx);
    ctx.fillStyle='#FFFFFF';ctx.fillRect(X(0.5)-4,Yh(2.24),8,4);
    const xs=P.map(figure);
    // ball
    const bx=X(ball.f), by=Yh(ball.h), br=Math.max(4,0.105*mpx);
    ctx.fillStyle=YEL;ctx.beginPath();ctx.arc(bx,by,br,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#1F4FB8';ctx.lineWidth=Math.max(1.2,br*0.35);ctx.beginPath();ctx.arc(bx,by,br*0.62,-0.6,1.9);ctx.stroke();
    // detection boxes
    ctx.lineWidth=2;ctx.strokeStyle=YEL;
    P.forEach((p,i)=>{
      const top=p.j+(p.up?2.16:1.8), j=p.jit;
      const x1=xs[i]-(0.33+j[0])*mpx, x2=xs[i]+(0.33+j[1])*mpx, y1=Yh(top+j[2]), y2=Yh(p.j-0.02+j[3]);
      ctx.strokeRect(x1,y1,x2-x1,y2-y1);
      tag(x1,y1,W<700?'#'+p.id:(1.98*mpx>112?'#'+p.id+' person '+p.conf.toFixed(2):'#'+p.id+' '+p.conf.toFixed(2)));
    });
    if(ball.show){
      const s=Math.max(12,0.32*mpx), ox=ball.jit[0]*mpx, oy=ball.jit[1]*mpx;
      ctx.strokeRect(bx-s/2+ox,by-s/2+oy,s,s);
      tag(bx-s/2+ox,by-s/2+oy,W<700?'ball':'sports ball '+ball.conf.toFixed(2));
    }
  }
  function frame(ts){
    if(last===null) last=ts;
    const dt=Math.min(0.05,(ts-last)/1000); last=ts;
    if(running&&visible){update(dt);draw();}
    requestAnimationFrame(frame);
  }
  size();
  if(reduce){ let guard=0; while(!(k===2&&e/seg(2).d>0.9)&&guard++<2000) update(1/60); }
  else { for(let i=0;i<20;i++) update(1/60); }
  draw();
  btn.textContent=running?'暫停動畫':'播放動畫';
  btn.addEventListener('click',()=>{running=!running;last=null;btn.textContent=running?'暫停動畫':'播放動畫';});
  window.addEventListener('resize',()=>{size();draw();});
  if('IntersectionObserver' in window){new IntersectionObserver(es=>{visible=es[0].isIntersecting;last=null;}).observe(cv);}
  requestAnimationFrame(frame);
})();
