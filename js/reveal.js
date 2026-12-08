/* scroll-in：進入畫面時加上 .in；同一批進場的元素依序延遲 */
(function(){
  const sel='.sec-head, section > .lead, section > h3, .card, .demo, .persona, .journey li, .flow, .shot';
  const els=[...document.querySelectorAll(sel)].filter(e=>!e.closest('.hero'));
  els.forEach(e=>e.classList.add('reveal'));
  if(!('IntersectionObserver' in window)||window.matchMedia('(prefers-reduced-motion: reduce)').matches){els.forEach(e=>e.classList.add('in'));return;}
  const io=new IntersectionObserver(entries=>{
    const hits=entries.filter(x=>x.isIntersecting).map(x=>x.target).sort((a,b)=>a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1);
    hits.forEach((el,i)=>{el.style.setProperty('--d',Math.min(i,6)*90+'ms');el.classList.add('in');io.unobserve(el);});
  },{threshold:0.12,rootMargin:'0px 0px -8% 0px'});
  els.forEach(e=>io.observe(e));
})();
