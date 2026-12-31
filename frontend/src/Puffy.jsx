import { useId, useEffect } from "react";

export function Puffy() {
  const gold = useId();
  return <span className="pp-drawn" aria-hidden="true"><svg viewBox="0 0 150 126" aria-hidden="true"><defs><linearGradient id={gold} x2="0" y2="1"><stop stopColor="#ffdc76"/><stop offset="1" stopColor="#fa9244"/></linearGradient></defs><g stroke="#143e60" strokeLinejoin="round" strokeLinecap="round" strokeWidth="3.4"><path fill="#ffac4c" d="M41 62 Q-4 22 10 65 Q-5 108 41 77Z"/><path fill={`url(#${gold})`} d="M28 66L21 53 33 52Q36 43 44 36L40 23 56 27 68 23 72 10 83 22 98 24 108 16 111 30Q136 44 132 74C128 129 34 125 28 66Z"/><path fill="#fff4d2" stroke="none" d="M31 73Q68 60 130 74C124 123 44 124 31 73"/><path fill="#ffb246" d="M59 71Q34 57 43 77Q56 89 59 71Z"/><g fill="#183955" stroke="none"><ellipse cx="81" cy="56" rx="5" ry="7"/><ellipse cx="117" cy="56" rx="5" ry="7"/><circle fill="white" cx="83" cy="54" r="1.8"/><circle fill="white" cx="119" cy="54" r="1.8"/></g><path d="M94 66q5 7 10 0" fill="none"/><path stroke="#ff8470" strokeWidth="6" d="M70 68h6m44 0h4"/><path stroke="#d78036" strokeWidth="5" d="M52 48h1m8-9h1m2 12h1"/></g></svg></span>;
}

function SeaLife({kind}) {
  const eye = (x,y) => <circle cx={x} cy={y} r="2.3" stroke="none" fill="#16476b"/>;
  switch (kind) {
    case "files": return <>
      <path d="M15 34c-6 11 9 14 1 23m10-22c-7 8 6 13 0 20m12-20c6 10-7 14 0 24m10-25c-6 9 8 12 0 19" stroke="#378dc8" fill="none"/>
      <path fill="#86c8ff" d="M8 33C9-2 55-2 56 33q-5 10-12 3-6 9-12 1-7 8-12-1-8 7-12-3Z"/>
      <path d="M16 22q3-7 11-9" fill="none" stroke="white"/>
      {eye(24,26)}{eye(40,26)}<path fill="none" d="M29 30q3 4 6 0"/>
    </>;
    case "devices": return <>
      <path fill="#86dace" d="M27 21Q16 4 8 14L17 28 4 32 16 37Q4 53 12 52L28 44Q49 67 49 51L42 39Q36 33 42 24Q54 4 42 7Z"/>
      <circle cx="51" cy="30" r="10" fill="#a3eadc"/>{eye(55,27)}
      <ellipse cx="28" cy="32" rx="20" ry="16" fill="#40aeb8"/>
      <path fill="#a4edde" d="m20 29 8-6 9 5-1 9-9 4-8-5Z"/>
      <path fill="none" d="m28 23 1-7m8 12 8-3m-9 12 8 4m-17 0-2 6m-6-11-9 2m10-9-9-5"/>
    </>;
    case "help": return <>
      <path fill="#99d9fa" d="M27 18Q33-9 39 18Q40 22 46 21Q72 19 51 35Q46 38 49 44Q57 67 37 52Q32 47 27 52Q6 67 15 43Q17 38 12 35Q-8 19 18 21Q25 22 27 18Z"/>
      {eye(25,32)}{eye(39,32)}<path d="M29 37q3 4 6 0" fill="none"/>
      <g fill="white" stroke="none"><circle cx="32" cy="17" r="2"/><circle cx="15" cy="28" r="2"/><circle cx="49" cy="28" r="2"/><circle cx="21" cy="46" r="2"/><circle cx="43" cy="46" r="2"/></g>
    </>;
    case "shell": return <>
      <path fill="#cdeafa" d="M25 46 18 54Q32 60 46 54L39 46Z"/>
      <path fill="#edfaff" d="M26 51Q2 36 4 25Q5 19 11 19Q10 11 20 12Q24 5 32 9Q42 5 45 12Q54 11 54 19Q62 20 60 29Q57 40 38 51Q32 55 26 51Z"/>
      <path fill="none" stroke="#559cca" d="M11 20Q16 34 27 47M20 13 29 46M32 10V46M45 13 35 46M54 20Q48 35 38 47"/>
    </>;
    default: return <>
      <path fill="#52acd6" d="M22 25Q-2 5 7 32Q-2 58 22 39M24 20Q36 1 43 19M24 44Q35 61 43 45"/>
      <path fill="#8fddf5" d="M15 32Q31 1 59 29Q62 32 59 35Q32 63 15 32Z"/>
      <path fill="#daf7ff" d="M35 29q-17-6-6 9l6-2Z"/>
      {eye(48,29)}<path d="M47 36q3 3 6-1" fill="none"/>
    </>;
  }
}

export function OceanMark({page="home", mode="icon"}) {
  const single = mode === "icon";
  return <svg aria-hidden="true" className={single ? "pp-life pp-"+page : "pp-mark"}
    viewBox={single ? "0 0 64 64" : "0 0 160 48"} stroke="#20587c" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none">
    {single ? <SeaLife kind={page}/> : mode === "sidebar" ? <>
      <g transform="translate(0 10) scale(.43)"><SeaLife kind="help"/></g>
      <g transform="translate(35 0) scale(.55)"><SeaLife kind="home"/></g>
      <g transform="translate(122 12) scale(-.57 .57)"><SeaLife kind="home"/></g>
      <g transform="translate(132 4) scale(.41)"><SeaLife kind="help"/></g>
      <path stroke="#529dc8" d="M33 38q6-6 12 0t12 0t12 0M88 11l1-1m-11 9 1-1"/>
    </> : <>
      <path stroke="#529dc8" d="M4 29q7-8 14 0t14 0t14 0M114 29q7-8 14 0t14 0t14 0"/>
      <g transform="translate(59 3) scale(.65)"><SeaLife kind={page}/></g>
      <circle cx="105" cy="15" r="3" stroke="#74b5d7"/><circle cx="53" cy="22" r="1.5" stroke="#74b5d7"/>
    </>}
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
