import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import logo from './assets/afmora-logo.png';
import {Wheel} from './Wheel.jsx';
import {adminLogin, createSpin, deleteAllCustomerData, getSnapshot} from './store.js';
import {jsPDF} from 'jspdf';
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
  const [name,setName] = useState(''), [mobile,setMobile] = useState(''), [amount,setAmount] = useState('');
  const [error,setError] = useState(''), [busy,setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    if (name.trim().length < 2) return setError('Please enter your name.');
    if (!/^\d{10}$/.test(mobile)) return setError('Enter a valid 10-digit mobile number.');
    if (!/^\d+(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) return setError('Enter a valid amount in rupees.');
    setError(''); setBusy(true);
    try { await onSubmit(name.trim(),mobile,Number(amount)); }
    catch (err) { setError(err.message); setBusy(false); }
  }
  return <Dialog title="Enter your details" onClose={onClose}>
    <div className="eyebrow">YOUR ENTRY</div><h2>Ready to spin?</h2>
    <p>Enter the customer details to record this spin. One spin per mobile number.</p>
    <form onSubmit={submit} className="entry-form">
      <label>Customer name<input autoComplete="name" value={name} onChange={e=>setName(e.target.value)} placeholder="Your full name" required/></label>
      <label>Mobile number<div className="phone-field"><span>+91</span><input autoComplete="tel-national" inputMode="numeric" value={mobile} onChange={e=>setMobile(e.target.value.replace(/\D/g,'').slice(0,10))} placeholder="10-digit number" required/></div></label>
      <label>Amount paid (₹)<div className="phone-field"><span>₹</span><input inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value.replace(/[^0-9.]/g,'').replace(/(\..*?)\..*/,'$1'))} placeholder="Enter purchase amount" required/></div></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="action" disabled={busy}>{busy?'Preparing your spin…':'Spin the wheel'} <span aria-hidden="true">→</span></button>
    </form>
  </Dialog>;
}

function Result({result,onClose}) {
  const originalTotal=Number(result.saleAmount)||0;
  const discountPercent=result.prize.includes('NEXT') ? 0 : Number(result.prize.match(/\d+/)?.[0]||0);
  const discountValue=originalTotal*(discountPercent/100);
  const amountToPay=originalTotal-discountValue;
  const money=value=>`₹${value.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
  return <Dialog title="Your winning prize" onClose={onClose}>
    <div className="eyebrow">SPIN #{result.spinNumber} · CONGRATULATIONS</div>
    <h2>You won <span className="accent">{result.prize}!</span></h2>
    <p>Your winning prize has been recorded for this customer.</p>
    <div className="winner-note"><strong>{result.name}</strong><span>+91 {result.mobile}<br/>₹{Number(result.saleAmount).toLocaleString('en-IN')}</span></div>
    <div className="amount-summary"><div><small>ORIGINAL TOTAL</small><strong>{money(originalTotal)}</strong></div><div><small>{discountPercent ? `${discountPercent}% DISCOUNT` : 'PRIZE BENEFIT'}</small><strong>{discountPercent ? `−${money(discountValue)}` : 'FREE GIFT'}</strong></div><div className="payable"><small>AMOUNT TO PAY</small><strong>{money(amountToPay)}</strong></div></div>
    <button className="action" onClick={onClose}>Done</button>
  </Dialog>;
}

function Staff({onExit}) {
  const [logged,setLogged]=useState(false), [user,setUser]=useState(''), [pass,setPass]=useState(''), [adminPassword,setAdminPassword]=useState('');
  const [snapshot,setSnapshot]=useState({counter:0,records:[]}), [error,setError]=useState('');
  async function refresh() { try {setSnapshot(await getSnapshot(adminPassword));} catch(e) {setError(e.message);} }
  function exportCsv() {
    const rows=[['Customer name','Mobile number','Spin number','Prize','Date and time'],...snapshot.records.map(r=>[r.name,r.mobile,r.spinNumber,r.prize,new Date(r.createdAt).toLocaleString()])];
    const csv=rows.map(row=>row.map(value=>`"${String(value).replaceAll('"','""')}"`).join(',')).join('\n');
    const blob=new Blob([csv],{type:'text/csv;charset=utf-8'}), url=URL.createObjectURL(blob), link=document.createElement('a');
    link.href=url;link.download='afmora-customer-spins.csv';link.click();URL.revokeObjectURL(url);
  }
  function exportPdf() {
    const pdf=new jsPDF({orientation:'landscape'});pdf.setFontSize(18);pdf.setTextColor(148,21,47);pdf.text('AFMORA STORES - Customer Spins',14,18);pdf.setFontSize(9);pdf.setTextColor(60,45,50);
    const headers=['Name','Mobile','Spin','Prize','Date and time'];const widths=[48,35,18,60,105];let x=14,y=30;headers.forEach((h,i)=>{pdf.setFont('helvetica','bold');pdf.text(h,x,y);x+=widths[i]});
    snapshot.records.forEach((r,index)=>{x=14;y=38+index*7;if(y>190){pdf.addPage('landscape');y=18}const cells=[r.name,r.mobile,`#${r.spinNumber}`,r.prize,new Date(r.createdAt).toLocaleString()];cells.forEach((cell,i)=>{pdf.setFont('helvetica','normal');pdf.text(String(cell).slice(0,42),x,y);x+=widths[i]});});
    pdf.save('afmora-customer-spins.pdf');
  }
  async function deleteData() {
    if(!window.confirm('Delete all customer names, mobile numbers and spin records? This cannot be undone.')) return;
    try {const result=await deleteAllCustomerData(adminPassword);await refresh();setError(`Database reset successful. ${result?.deletedCustomers||0} customer records deleted.`);} catch(e) {setError(`Delete failed: ${e.message}`);}
  }
  useEffect(()=>{if(logged) refresh();},[logged]);
  if (!logged) return <main className="staff-page"><section className="staff-card">
    <div className="eyebrow">STAFF PORTAL</div><h2>Staff dashboard</h2>
    <form className="entry-form" onSubmit={e=>{e.preventDefault();if(adminLogin(user,pass)){setAdminPassword(pass);setLogged(true);}else setError('Invalid credentials.');}}>
      <label>Username<input value={user} onChange={e=>setUser(e.target.value)} required/></label>
      <label>Password<input type="password" value={pass} onChange={e=>setPass(e.target.value)} required/></label>
      {error && <p className="error" role="alert">{error}</p>}<button className="action">Sign in</button>
    </form>
  </section></main>;
  return <main className="staff-page"><section className="staff-card wide"><div className="eyebrow">STAFF PORTAL</div><h2>Campaign dashboard</h2>
    <p>{snapshot.records.length} customer records · Counter #{snapshot.counter}</p>
    {error && <p className="error" role="alert">{error}</p>}
    <div className="staff-tools"><button onClick={exportCsv}>Export CSV</button><button onClick={exportPdf}>Export PDF</button><button className="danger" onClick={deleteData}>Delete customer data</button></div>
    <div className="table-scroll"><table><thead><tr><th>Customer</th><th>Amount</th><th>Spin</th><th>Prize</th><th>Date & time</th></tr></thead>
      <tbody>{snapshot.records.map(r=><tr key={`${r.mobile}-${r.spinNumber}`}><td>{r.name}<small>{r.mobile}</small></td><td>₹{Number(r.saleAmount).toLocaleString('en-IN')}</td><td>#{r.spinNumber}</td><td>{r.prize}</td><td>{new Date(r.createdAt).toLocaleString()}</td></tr>)}</tbody></table></div>
    <button onClick={onExit}>Return to customer view</button>
  </section></main>;
}

function App() {
  const [staff,setStaff]=useState(false), [entry,setEntry]=useState(false);
  const [result,setResult]=useState(null), [showResult,setShowResult]=useState(false), [spinning,setSpinning]=useState(false);
  const wheelRef=useRef(null), timer=useRef(null);
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  async function spin(name,mobile,amount) {
    const data=await createSpin(name,mobile,amount);
    setEntry(false); setResult(data); setSpinning(true);
    wheelRef.current?.scrollIntoView({behavior:'smooth',block:'center'});
    timer.current=setTimeout(()=>{setSpinning(false); timer.current=setTimeout(()=>setShowResult(true),450);},5400);
  }
  return <><header className="site-header"><div className="header-inner"><Logo/>
    <button className="staff-link" onClick={()=>setStaff(!staff)}>{staff?'Customer view':'Staff portal'}</button></div></header>
    {staff ? <Staff onExit={()=>setStaff(false)}/> : <main className="campaign">
      <div className="hero"><div className="sale-badge"><span/> YEAR END MEGA SALE <span/></div>
        <h1>Spin <em>&</em> Win</h1><p>Every spin wins something.</p></div>
      <div className={`wheel-stage${spinning?' is-spinning':''}`} ref={wheelRef}><Wheel result={result} spinning={spinning}/></div>
      <div className="wheel-action">{spinning && <div className="spin-status" role="status"><span className="status-dot"/> Finding your lucky prize…</div>}
        <button className="action spin-button" disabled={!!result} onClick={()=>setEntry(true)}>{spinning?'Your prize is coming…':'Spin now'} <span aria-hidden="true">→</span></button>
        <p>One spin per mobile number · 7 exciting prizes</p></div>
    </main>}
    <footer className="site-footer"><strong>AFMORA STORES</strong><span>Ground Floor, Alif Residency, Opposite Navyug Tiles, Godiroad, Dahod, Gujarat – 389151</span><a href="tel:9081289553">9081289553</a></footer>
    {entry && <EntryForm onSubmit={spin} onClose={()=>setEntry(false)}/>}
    {showResult && result && <Result result={result} onClose={()=>{setShowResult(false);setResult(null);}}/>}
  </>;
}
createRoot(document.getElementById('root')).render(<App/>);
