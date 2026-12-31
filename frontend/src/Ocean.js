export function ocean(root, mode, done) {
 const start=mode==='intro', bye=mode==='outro';
 const fish='<svg viewBox="0 0 150 126" aria-hidden="true"><defs><linearGradient id="gold" x2="0" y2="1"><stop stop-color="#ffdc76"/><stop offset="1" stop-color="#fa9244"/></linearGradient></defs><g stroke="#143e60" stroke-linejoin="round" stroke-linecap="round" stroke-width="3.4"><path fill="#ffac4c" d="M41 62 Q-4 22 10 65 Q-5 108 41 77Z"/><path fill="url(#gold)" d="M28 66L21 53 33 52Q36 43 44 36L40 23 56 27 68 23 72 10 83 22 98 24 108 16 111 30Q136 44 132 74C128 129 34 125 28 66Z"/><path fill="#fff4d2" stroke="none" d="M31 73Q68 60 130 74C124 123 44 124 31 73"/><path fill="#ffb246" d="M59 71Q34 57 43 77Q56 89 59 71Z"/><g fill="#183955" stroke="none"><ellipse cx="81" cy="56" rx="5" ry="7"/><ellipse cx="117" cy="56" rx="5" ry="7"/><circle fill="white" cx="83" cy="54" r="1.8"/><circle fill="white" cx="119" cy="54" r="1.8"/></g><path d="M94 66q5 7 10 0" fill="none"/><path stroke="#ff8470" stroke-width="6" d="M70 68h6m44 0h4"/><path stroke="#d78036" stroke-width="5" d="M52 48h1m8-9h1m2 12h1"/></g></svg>';
 const weeds='<path d="M0 0Q-78 -56 -60 -129Q-20 -110 0 0Q-31 -123 19 -185Q42 -104 0 0Q24 -98 79 -105Q79 -48 0 0" />';
 root.innerHTML=`<div class="sea ${mode}">
 <svg class="reef" aria-hidden="true" viewBox="0 0 1440 300" preserveAspectRatio="none"><path fill="#74c2e0" d="M0 45Q300 228 703 188T1440 48V300H0Z"/><path fill="#449bc9" d="M0 113 Q410 76 754 216T1440 92V300H0Z"/><g fill="#277fb1" transform="translate(110 236)">${weeds}</g><g fill="#277fb1" transform="translate(1330 218) scale(-1 1)">${weeds}</g><path fill="#20699c" d="M0 174Q238 192 396 247T1000 246T1440 156V300H0Z"/><path fill="#165685" d="M0 225Q167 203 322 270T950 279T1440 226V300H0Z"/></svg>
 ${Array.from({length:24},(_,i)=>`<i style="left:${(i*37)%99}%;--d:${6+i%7}s;animation-delay:-${i*1.73}s;width:${5+i%5*4}px"></i>`).join('')}
 <div class="bay"><div class="track">
 <div class="route"></div>
 <div class="dock"><svg viewBox="0 0 120 90" aria-hidden="true"><g stroke="#16466b" stroke-width="4" stroke-linejoin="round"><rect x="14" y="10" width="92" height="62" rx="7" fill="#fffdf4"/><rect x="21" y="17" width="78" height="49" rx="3" fill="#98dcf8" stroke="none"/><path fill="#fff" d="M3 72H117L109 81H11Z"/><path fill="#ffce68" d="M42 30h14l5 5h18v21H42Z" stroke-width="3"/></g></svg></div>
 <button class="puff" aria-label="Send the sample file to the laptop" ${start?'':'disabled'}>${fish}<span>▤</span></button></div>
 <h1>${bye?'See you soon!':'Puff<b>Press</b>'}</h1>
 <p role="status">${start?'Drag Puffy to the laptop or tap to deliver a file.':bye?'You’re signed out of PuffPress.':'Getting PuffPress ready…'}</p>
 ${start?'<button class="sail">Enter PuffPress &nbsp; →</button>':''}
 ${start||bye?'<button class="pass">'+(bye?'Back to sign in':'Skip intro')+'</button>':''}</div></div>`;
 const el=s=>root.querySelector(s), puff=el('.puff'),track=el('.track');
 let tid,drag,locked=false,disposed=false;
 function finish(){if(!disposed){disposed=true;clearTimeout(tid);done()}}
 function send(){
 if(locked)return;
 locked=true;drag=null;puff.style.left='';el('.sea').classList.add('sent');
 el('p').textContent='Puffy is carrying your sample file…';
 tid=setTimeout(()=>{el('p').textContent='Delivered to your laptop!';tid=setTimeout(finish,550)},matchMedia('(prefers-reduced-motion: reduce)').matches?0:750)
 }
 function key(e){if(e.key==='Escape'||(bye&&e.key==='Enter'))finish();else if(start&&e.key==='Enter'&&!e.target.closest('button'))send()}
 if(start||bye){el('.pass').onclick=finish;window.addEventListener('keydown',key)}
 if(bye)tid=setTimeout(finish,2500);
 if(start){
 el('.sail').onclick=send;puff.onclick=e=>{if(e.detail===0)send()};
 puff.onpointerdown=e=>{if(!locked&&e.button===0){drag=e.clientX;puff.setPointerCapture(e.pointerId);puff.style.transition='none'}};
 const range=()=>track.clientWidth-puff.offsetWidth;
 puff.onpointermove=e=>{if(drag!=null)puff.style.left=Math.min(range(),Math.max(0,e.clientX-drag))+'px'};
 puff.onpointerup=e=>{if(drag==null)return;let dx=e.clientX-drag;drag=null;puff.style.transition='';if(Math.abs(dx)<7||dx>range()*.68)send();else puff.style.left=''};
 puff.onpointercancel=()=>{drag=null;puff.style.transition='';puff.style.left=''};
 }
 return ()=>{disposed=true;clearTimeout(tid);window.removeEventListener('keydown',key);root.replaceChildren()}
}
