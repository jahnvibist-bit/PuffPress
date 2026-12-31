import { useId, useEffect } from "react";

export function Puffy() {
  const gold = useId();
  return <span className="pp-drawn" aria-hidden="true"><svg viewBox="0 0 150 126" aria-hidden="true"><defs><linearGradient id={gold} x2="0" y2="1"><stop stopColor="#ffdc76"/><stop offset="1" stopColor="#fa9244"/></linearGradient></defs><g stroke="#143e60" strokeLinejoin="round" strokeLinecap="round" strokeWidth="3.4"><path fill="#ffac4c" d="M41 62 Q-4 22 10 65 Q-5 108 41 77Z"/><path fill={`url(#${gold})`} d="M28 66L21 53 33 52Q36 43 44 36L40 23 56 27 68 23 72 10 83 22 98 24 108 16 111 30Q136 44 132 74C128 129 34 125 28 66Z"/><path fill="#fff4d2" stroke="none" d="M31 73Q68 60 130 74C124 123 44 124 31 73"/><path fill="#ffb246" d="M59 71Q34 57 43 77Q56 89 59 71Z"/><g fill="#183955" stroke="none"><ellipse cx="81" cy="56" rx="5" ry="7"/><ellipse cx="117" cy="56" rx="5" ry="7"/><circle fill="white" cx="83" cy="54" r="1.8"/><circle fill="white" cx="119" cy="54" r="1.8"/></g><path d="M94 66q5 7 10 0" fill="none"/><path stroke="#ff8470" strokeWidth="6" d="M70 68h6m44 0h4"/><path stroke="#d78036" strokeWidth="5" d="M52 48h1m8-9h1m2 12h1"/></g></svg></span>;
}

export function OceanMark() {
  return <svg aria-hidden="true" className="pp-mark" viewBox="0 0 120 38" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 24q6-6 12 0t12 0t12 0 M83 24q6-6 12 0t12 0t11 0 M46 21q16-18 30 0q-14 16-30 0l-7-7v14Z"/>
    <circle cx="66" cy="20" r="1.1"/><circle cx="79" cy="10" r="2.5"/><circle cx="85" cy="4" r="1"/>
  </svg>;
}

export function Goodbye({ onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 2700);
    return () => clearTimeout(timer);
  }, [onClose]);
  return <div className="sea outro">
    <svg className="reef" aria-hidden="true" viewBox="0 0 1440 300" preserveAspectRatio="none"><path fill="#74c2e0" d="M0 45Q300 228 703 188T1440 48V300H0Z"/><path fill="#449bc9" d="M0 113 Q410 76 754 216T1440 92V300H0Z"/><g fill="#277fb1" transform="translate(110 236)"><path d="M0 0Q-78 -56 -60 -129Q-20 -110 0 0Q-31 -123 19 -185Q42 -104 0 0Q24 -98 79 -105Q79 -48 0 0" /></g><g fill="#277fb1" transform="translate(1330 218) scale(-1 1)"><path d="M0 0Q-78 -56 -60 -129Q-20 -110 0 0Q-31 -123 19 -185Q42 -104 0 0Q24 -98 79 -105Q79 -48 0 0" /></g><path fill="#20699c" d="M0 174Q238 192 396 247T1000 246T1440 156V300H0Z"/><path fill="#165685" d="M0 225Q167 203 322 270T950 279T1440 226V300H0Z"/></svg>
    {Array.from({length:24},(_,i)=><i aria-hidden="true" key={i} style={{left:(i*37)%99+"%","--d":6+i%7+"s",animationDelay:-i*1.73+"s",width:5+i%5*4}}/>)}
    <div className="bay">
      <div className="track"><div className="puff"><Puffy/></div></div>
      <h1>See you soon!</h1>
      <p role="status">You’re signed out of PuffPress.</p>
      <button type="button" className="pass" onClick={onClose}>Back to sign in</button>
    </div>
  </div>;
}
