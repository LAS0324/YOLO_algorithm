/* 第 4 節的三個互動示範：網格負責制、IoU、NMS */
const NS="http://www.w3.org/2000/svg";
function el(tag,attrs,parent){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e;}
function txt(parent,x,y,s,attrs={}){const t=el("text",Object.assign({x,y,"font-size":13,fill:"#333","font-family":"inherit"},attrs),parent);t.textContent=s;return t;}
function svgPt(svg,e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse());}
function iou(a,b){const ix=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x));const iy=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));const inter=ix*iy;const union=a.w*a.h+b.w*b.h-inter;return {inter,union,v:union>0?inter/union:0};}
function court(svg,w,h){el("rect",{x:0,y:0,width:w,height:h,fill:"#1F4FB8"},svg);el("line",{x1:0,y1:h-40,x2:w,y2:h-40,stroke:"#FFFFFF","stroke-width":3},svg);}
function player(svg,cx,top,color){el("circle",{cx,cy:top+18,r:16,fill:color},svg);el("rect",{x:cx-24,y:top+38,width:48,height:90,rx:14,fill:color},svg);el("rect",{x:cx-20,y:top+124,width:16,height:60,rx:7,fill:color},svg);el("rect",{x:cx+4,y:top+124,width:16,height:60,rx:7,fill:color},svg);}

/* ② 網格 */
(function(){
  const svg=document.getElementById("gridSvg"),out=document.getElementById("gridOut");
  const W=560,H=350,S=7,cw=W/S,ch=H/S;
  court(svg,W,H);
  const hl=el("rect",{width:cw,height:ch,fill:"rgba(244,194,27,.45)",stroke:"#F4C21B","stroke-width":3},svg);
  for(let i=1;i<S;i++){el("line",{x1:i*cw,y1:0,x2:i*cw,y2:H,stroke:"#FFFFFF","stroke-width":1,opacity:.5},svg);el("line",{x1:0,y1:i*ch,x2:W,y2:i*ch,stroke:"#FFFFFF","stroke-width":1,opacity:.5},svg);}
  const box=el("rect",{fill:"none",stroke:"#F4C21B","stroke-width":2.5,rx:3},svg);
  const ball=el("circle",{r:13,fill:"#F4C21B",stroke:"#E8EDF7","stroke-width":3},svg);
  const dot=el("circle",{r:3,fill:"#0D1B2E"},svg);
  const blabel=txt(svg,0,0,"排球（黑點是中心）",{fill:"#FFFFFF","font-size":14,"font-weight":700,stroke:"#16316F","stroke-width":3,"paint-order":"stroke"});
  function place(x,y){x=Math.max(14,Math.min(W-14,x));y=Math.max(14,Math.min(H-14,y));
    ball.setAttribute("cx",x);ball.setAttribute("cy",y);dot.setAttribute("cx",x);dot.setAttribute("cy",y);
    const right=x<W-150;blabel.setAttribute("x",right?x+22:x-22);blabel.setAttribute("text-anchor",right?"start":"end");blabel.setAttribute("y",y+5);
    box.setAttribute("x",x-18);box.setAttribute("y",y-18);box.setAttribute("width",36);box.setAttribute("height",36);
    const c=Math.floor(x/cw),r=Math.floor(y/ch);hl.setAttribute("x",c*cw);hl.setAttribute("y",r*ch);
    out.innerHTML=`球的中心落在第 <b>${r+1}</b> 列、第 <b>${c+1}</b> 欄 → 只有這一格（黃色）負責預測這顆球：框的 x, y, w, h、信心分數、「球」這個類別的機率。其他 48 格會說「我這裡沒有球」。`;}
  svg.addEventListener("pointerdown",e=>{const p=svgPt(svg,e);place(p.x,p.y);});
  place(360,175);
})();

/* ③ IoU */
(function(){
  const svg=document.getElementById("iouSvg");
  const W=560,H=320;court(svg,W,H);
  player(svg,255,58,"#E8EDF7");
  const gt={x:220,y:52,w:72,h:198};
  const pd={x:250,y:80,w:78,h:200};
  el("rect",{x:gt.x,y:gt.y,width:gt.w,height:gt.h,fill:"none",stroke:"#34D399","stroke-width":3},svg);
  const inter=el("rect",{fill:"#F4C21B",opacity:.25},svg);
  const pr=el("rect",{fill:"rgba(244,194,27,.10)",stroke:"#F4C21B","stroke-width":3,style:"cursor:move"},svg);
  const hd=el("rect",{width:16,height:16,fill:"#F4C21B",style:"cursor:nwse-resize"},svg);
  let mode=null,off={x:0,y:0};
  function draw(){pr.setAttribute("x",pd.x);pr.setAttribute("y",pd.y);pr.setAttribute("width",pd.w);pr.setAttribute("height",pd.h);
    hd.setAttribute("x",pd.x+pd.w-8);hd.setAttribute("y",pd.y+pd.h-8);
    const ix=Math.max(gt.x,pd.x),iy=Math.max(gt.y,pd.y),ix2=Math.min(gt.x+gt.w,pd.x+pd.w),iy2=Math.min(gt.y+gt.h,pd.y+pd.h);
    if(ix2>ix&&iy2>iy){inter.setAttribute("x",ix);inter.setAttribute("y",iy);inter.setAttribute("width",ix2-ix);inter.setAttribute("height",iy2-iy);}else{inter.setAttribute("width",0);inter.setAttribute("height",0);}
    const r=iou(gt,pd);
    document.getElementById("iInter").textContent=Math.round(r.inter).toLocaleString();
    document.getElementById("iUnion").textContent=Math.round(r.union).toLocaleString();
    document.getElementById("iVal").textContent=r.v.toFixed(2);
    const vd=document.getElementById("iVerdict");
    if(r.v>=0.5){vd.className="verdict ok";vd.textContent="IoU ≥ 0.5：在常見的 mAP@0.5 評估標準下，這個預測會被算作「偵測正確」。";}
    else{vd.className="verdict bad";vd.textContent="IoU < 0.5：框得不夠準，在 mAP@0.5 標準下會被算成錯誤偵測。";}}
  hd.addEventListener("pointerdown",e=>{mode="resize";e.stopPropagation();svg.setPointerCapture(e.pointerId);});
  pr.addEventListener("pointerdown",e=>{const p=svgPt(svg,e);mode="move";off={x:p.x-pd.x,y:p.y-pd.y};svg.setPointerCapture(e.pointerId);});
  svg.addEventListener("pointermove",e=>{if(!mode)return;const p=svgPt(svg,e);
    if(mode==="move"){pd.x=Math.max(0,Math.min(W-pd.w,p.x-off.x));pd.y=Math.max(0,Math.min(H-pd.h,p.y-off.y));}
    else{pd.w=Math.max(20,Math.min(W-pd.x,p.x-pd.x));pd.h=Math.max(20,Math.min(H-pd.y,p.y-pd.y));}draw();});
  const stop=()=>{mode=null;};svg.addEventListener("pointerup",stop);svg.addEventListener("pointercancel",stop);
  draw();
})();

/* ④ NMS */
(function(){
  const svg=document.getElementById("nmsSvg");
  const W=560,H=320;
  const cands=[
    {who:"A",s:.92,x:150,y:62,w:100,h:200},{who:"A",s:.85,x:158,y:72,w:98,h:192},{who:"A",s:.71,x:140,y:52,w:112,h:212},{who:"A",s:.40,x:168,y:92,w:86,h:168},
    {who:"B",s:.88,x:195,y:52,w:100,h:205},{who:"B",s:.66,x:203,y:64,w:96,h:196},{who:"B",s:.28,x:186,y:46,w:114,h:216},
    {who:"C",s:.22,x:430,y:150,w:70,h:110}
  ];
  function render(){
    const cT=+document.getElementById("confT").value,iT=+document.getElementById("iouT").value,only=document.getElementById("onlyKept").checked;
    document.getElementById("confV").textContent=cT.toFixed(2);document.getElementById("iouV").textContent=iT.toFixed(2);
    while(svg.firstChild)svg.removeChild(svg.firstChild);
    court(svg,W,H);
    el("line",{x1:225,y1:30,x2:225,y2:H-40,stroke:"#FFFFFF","stroke-width":2,"stroke-dasharray":"4 4"},svg);
    txt(svg,231,H-48,"球網",{fill:"#FFFFFF","font-size":12});
    player(svg,200,60,"#E8EDF7");player(svg,245,52,"#D8432E");
    el("circle",{cx:465,cy:180,r:14,fill:"#6F82AA"},svg);el("rect",{x:447,y:196,width:36,height:60,rx:10,fill:"#6F82AA"},svg);
    const sorted=cands.map((c,i)=>Object.assign({i},c)).sort((a,b)=>b.s-a.s);
    const kept=[],status={};
    for(const c of sorted){if(c.s<cT){status[c.i]="low";continue;}
      if(kept.some(k=>iou(k,c).v>iT)){status[c.i]="sup";continue;}kept.push(c);status[c.i]="keep";}
    const order=["low","sup","keep"];
    for(const st of order){for(const c of sorted){if(status[c.i]!==st)continue;if(only&&st!=="keep")continue;
      const a={x:c.x,y:c.y,width:c.w,height:c.h,fill:"none"};
      if(st==="keep")Object.assign(a,{stroke:"#F4C21B","stroke-width":3});
      else if(st==="sup")Object.assign(a,{stroke:"#9FB0CF","stroke-width":1.5,"stroke-dasharray":"6 4"});
      else Object.assign(a,{stroke:"#5F74A0","stroke-width":1.5,"stroke-dasharray":"2 3"});
      el("rect",a,svg);
      if(st==="keep"){const lx=c.who==="B"?c.x+c.w-44:c.x;el("rect",{x:lx,y:c.y-18,width:44,height:18,fill:"#F4C21B"},svg);txt(svg,lx+5,c.y-4,c.s.toFixed(2),{fill:"#0D1B2E","font-size":12,"font-weight":700});}}}
    const keptA=kept.filter(k=>k.who==="A").length,keptB=kept.filter(k=>k.who==="B").length,keptC=kept.filter(k=>k.who==="C").length;
    const o=document.getElementById("nmsOut");
    let msg=`原本 ${cands.length} 個候選框 → 最後保留 ${kept.length} 個。`;
    if(cT>.88&&keptB===0){o.className="verdict bad";msg+=" 信心門檻設太高，連攔網球員都被濾掉了。";}
    else if(keptB===0){o.className="verdict bad";msg+=" 攔網球員（右）的框跟扣球球員太重疊，被當成重複框刪掉了，漏掉一個人！";}
    else if(keptC>0){o.className="verdict bad";msg+=" 信心門檻太低，把場邊的人也當成偵測結果了。";}
    else if(keptA===1&&keptB===1){o.className="verdict ok";msg+=" 兩位球員各剩一個框，剛剛好。";}
    else{o.className="verdict bad";msg+=" 同一個人還留著好幾個框，IoU 門檻設太高了。";}
    o.textContent=msg;}
  ["confT","iouT","onlyKept"].forEach(id=>document.getElementById(id).addEventListener("input",render));
  render();
})();
