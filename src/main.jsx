import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {QRCodeSVG} from 'qrcode.react';
import logo from './assets/afmora-logo.png';
import {Wheel} from './Wheel.jsx';
import {adminLogin, createSpin, getSnapshot, redeemCoupon} from './store.js';
import './styles.css';

function Logo() {
  return <img className="brand-logo" src={logo} alt="Afmora Stores"/>;
}

function Dialog({children, onClose, title}) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} className="dialog" aria-label={title} onCancel={onClose}>
    <button className="close" onClick={onClose} aria-label="Close">×</button>{children}
  </dialog>;
}

function EntryForm({onSubmit, onClose}) {
  const [name,setName] = useState(''), [mobile,setMobile] = useState('');
  const [error,setError] = useState(''), [busy,setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    if (name.trim().length < 2) return setError('Please enter your name.');
    if (!/^\d{10}$/.test(mobile)) return setError('Enter a valid 10-digit mobile number.');
    setError(''); setBusy(true);
    try { await onSubmit(name.trim(),mobile); }
    catch (err) { setError(err.message); setBusy(false); }
  }
  return <Dialog title="Enter your details" onClose={onClose}>
    <div className="eyebrow">YOUR ENTRY</div><h2>Ready to spin?</h2>
    <p>Enter your details to receive your unique coupon. One spin per mobile number.</p>
    <form onSubmit={submit} className="entry-form">
      <label>Customer name<input autoComplete="name" value={name} onChange={e=>setName(e.target.value)} placeholder="Your full name" required/></label>
      <label>Mobile number<div className="phone-field"><span>+91</span><input autoComplete="tel-national" inputMode="numeric" value={mobile} onChange={e=>setMobile(e.target.value.replace(/\D/g,'').slice(0,10))} placeholder="10-digit number" required/></div></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="action" disabled={busy}>{busy?'Preparing your spin…':'Spin the wheel'} <span aria-hidden="true">→</span></button>
    </form>
  </Dialog>;
}

function Result({result,onClose}) {
  return <Dialog title="Your winning coupon" onClose={onClose}>
    <div className="eyebrow">SPIN #{result.spinNumber} · CONGRATULATIONS</div>
    <h2>You won <span className="accent">{result.prize}!</span></h2>
    <p>Show this coupon at AFMORA STORES to redeem your prize.</p>
    <div className="coupon"><div><small>COUPON CODE</small><strong>{result.code}</strong><small>Valid until {result.validUntil}</small></div>
      <QRCodeSVG value={`AFMORA|${result.code}|${result.mobile}`} size={76}/></div>
    <p className="terms">{result.prize==='20% OFF ON NEXT PURCHASE'?'For your next purchase only.':'For your current eligible purchase.'}</p>
    <button className="action" onClick={onClose}>Done</button>
  </Dialog>;
}

function Staff({onExit}) {
  const [logged,setLogged]=useState(false), [user,setUser]=useState(''), [pass,setPass]=useState('');
  const [snapshot,setSnapshot]=useState({counter:0,records:[]}), [error,setError]=useState('');
  async function refresh() { try {setSnapshot(await getSnapshot());} catch(e) {setError(e.message);} }
  useEffect(()=>{if(logged) refresh();},[logged]);
  if (!logged) return <main className="staff-page"><section className="staff-card">
    <div className="eyebrow">STAFF PORTAL</div><h2>Staff dashboard</h2>
    <form className="entry-form" onSubmit={e=>{e.preventDefault();if(adminLogin(user,pass))setLogged(true);else setError('Invalid credentials.');}}>
      <label>Username<input value={user} onChange={e=>setUser(e.target.value)} required/></label>
      <label>Password<input type="password" value={pass} onChange={e=>setPass(e.target.value)} required/></label>
      {error && <p className="error" role="alert">{error}</p>}<button className="action">Sign in</button>
    </form><small>Demo login: admin / AFMORA2025</small>
  </section></main>;
  return <main className="staff-page"><section className="staff-card wide"><div className="eyebrow">STAFF PORTAL</div><h2>Campaign dashboard</h2>
    <p>{snapshot.records.length} customers · {snapshot.records.filter(r=>r.status==='Redeemed').length} redeemed</p>
    {error && <p className="error" role="alert">{error}</p>}
    <div className="table-scroll"><table><thead><tr><th>Customer</th><th>Spin</th><th>Prize</th><th>Coupon</th><th>Status</th><th></th></tr></thead>
      <tbody>{snapshot.records.map(r=><tr key={r.code}><td>{r.name}<small>{r.mobile}</small></td><td>#{r.spinNumber}</td><td>{r.prize}</td><td>{r.code}</td><td>{r.status}</td>
      <td>{r.status==='Pending' && <button onClick={async()=>{try{await redeemCoupon(r.code);await refresh();}catch(e){setError(e.message);}}}>Redeem</button>}</td></tr>)}</tbody></table></div>
    <button onClick={onExit}>Return to customer view</button>
  </section></main>;
}

function App() {
  const [staff,setStaff]=useState(false), [entry,setEntry]=useState(false);
  const [result,setResult]=useState(null), [showResult,setShowResult]=useState(false);
  const wheelRef=useRef(null), timer=useRef(null);
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  async function spin(name,mobile) {
    const data=await createSpin(name,mobile);
    setEntry(false); setResult(data);
    wheelRef.current?.scrollIntoView({behavior:'smooth',block:'center'});
    timer.current=setTimeout(()=>setShowResult(true),1300);
  }
  return <><header className="site-header"><div className="header-inner"><Logo/>
    <button className="staff-link" onClick={()=>setStaff(!staff)}>{staff?'Customer view':'Staff portal'}</button></div></header>
    {staff ? <Staff onExit={()=>setStaff(false)}/> : <main className="campaign">
      <div className="hero"><div className="sale-badge"><span/> YEAR END MEGA SALE <span/></div>
        <h1>Spin <em>&</em> Win</h1><p>Every spin wins something.</p></div>
      <div className="wheel-stage" ref={wheelRef}><Wheel result={result}/></div>
      <div className="wheel-action"><button className="action spin-button" disabled={!!result} onClick={()=>setEntry(true)}>Spin now <span aria-hidden="true">→</span></button>
        <p>One spin per mobile number · 7 exciting prizes</p></div>
    </main>}
    <footer className="site-footer"><strong>AFMORA STORES</strong><span>Ground Floor, Alif Residency, Opposite Navyug Tiles, Godiroad, Dahod, Gujarat – 389151</span><a href="tel:9081289553">9081289553</a></footer>
    {entry && <EntryForm onSubmit={spin} onClose={()=>setEntry(false)}/>}
    {showResult && result && <Result result={result} onClose={()=>{setShowResult(false);setResult(null);}}/>}
  </>;
}
createRoot(document.getElementById('root')).render(<App/>);
