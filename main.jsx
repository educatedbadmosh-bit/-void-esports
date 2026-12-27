import React, {useEffect, useMemo, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createClient} from '@supabase/supabase-js';
import {Shield, Swords, Clock3, Users, Mail, LockKeyhole, LogOut, Check, X, Pause, Play, RefreshCw, Plus, Trash2, Save, AlertCircle, Gamepad2, Bell} from 'lucide-react';
import './style.css';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && key && !key.includes('PASTE_') ? createClient(url,key) : null;
const apiUrl = url ? `${url}/functions/v1/void-api` : '';
const ADMIN_EMAIL = 'educatedbadmosh@gmail.com';
const defaultSlots = [
  {id:'demo1',label:'1 PM – 3 PM',enabled:false,sort_order:1},
  {id:'demo2',label:'3 PM – 5 PM',enabled:false,sort_order:2},
  {id:'demo3',label:'5 PM – 7 PM',enabled:false,sort_order:3},
  {id:'demo4',label:'7 PM – 9 PM',enabled:false,sort_order:4},
  {id:'demo5',label:'9 PM – 11 PM',enabled:false,sort_order:5},
  {id:'demo6',label:'11 PM – 1 AM',enabled:false,sort_order:6}
];
async function callApi(action, data={}, token='') {
  const res = await fetch(apiUrl,{method:'POST',headers:{'Content-Type':'application/json','apikey':key,'Authorization':`Bearer ${token||key}`},body:JSON.stringify({action,...data})});
  const body = await res.json().catch(()=>({error:'Unexpected server response'}));
  if(!res.ok) throw new Error(body.error || 'Request failed');
  return body;
}
function App(){
 const [page,setPage]=useState(location.pathname==='/admin'?'admin':location.pathname==='/login'?'login':location.pathname==='/signup'?'signup':location.pathname==='/dashboard'?'dashboard':'home');
 const [slots,setSlots]=useState(defaultSlots),[paused,setPaused]=useState(true),[loading,setLoading]=useState(true),[approvedCounts,setApprovedCounts]=useState({});
 const [team,setTeam]=useState(''),[email,setEmail]=useState(''),[captain,setCaptain]=useState(''),[chosen,setChosen]=useState(null),[notice,setNotice]=useState(''),[submittedBooking,setSubmittedBooking]=useState(null);
 const [session,setSession]=useState(null),[authReady,setAuthReady]=useState(false),[authEmail,setAuthEmail]=useState(''),[authPassword,setAuthPassword]=useState(''),[userBookings,setUserBookings]=useState([]),[dashboardTab,setDashboardTab]=useState('scrims'),[authMessage,setAuthMessage]=useState(''),[adminEmail,setAdminEmail]=useState(''),[password,setPassword]=useState('');
 const [bookings,setBookings]=useState([]),[busy,setBusy]=useState(false),[secrets,setSecrets]=useState({});
 const [readNotificationIds,setReadNotificationIds]=useState(()=>{try{return JSON.parse(localStorage.getItem('void-read-notifications')||'[]')}catch{return []}});
 const [newSlot,setNewSlot]=useState('');
 const [adminError,setAdminError]=useState('');
 const [resettingSlot,setResettingSlot]=useState(null);
 async function refresh(){
   if(!supabase){setLoading(false);return;}
   setLoading(true);
   const [{data:s},{data:p},countResult] = await Promise.all([
     supabase.from('slots').select('id,label,enabled,sort_order').order('sort_order'),
     supabase.from('site_settings').select('bookings_paused').eq('id',true).maybeSingle(),
     callApi('get_slot_counts').catch(()=>({counts:{}}))
   ]);
   if(s) setSlots(s); if(p) setPaused(p.bookings_paused);
   setApprovedCounts(countResult.counts||{});
   setLoading(false);
 }
 useEffect(()=>{refresh(); if(supabase){supabase.auth.getSession().then(({data})=>{setSession(data.session);setAuthReady(true);}); const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>{setSession(s);setAuthReady(true);}); return ()=>subscription.unsubscribe();}else{setAuthReady(true);}},[]);
 useEffect(()=>{const pop=()=>{const p=location.pathname;setPage(p==='/admin'?'admin':p==='/login'?'login':p==='/signup'?'signup':p==='/dashboard'?'dashboard':'home')};addEventListener('popstate',pop);return()=>removeEventListener('popstate',pop)},[]);
 function navigate(to){const path=to==='home'?'/':`/${to}`;history.pushState({},'',path);setPage(to);setNotice('');setAuthMessage('');}
 const decisionNotifications=userBookings.filter(b=>['approved','rejected'].includes(b.status));
 const unreadNotificationCount=decisionNotifications.filter(b=>!readNotificationIds.includes(b.id)).length;
 function openNotifications(){if(!session){navigate('login');return;}setDashboardTab('notifications');setReadNotificationIds(ids=>{const next=[...new Set([...ids,...decisionNotifications.map(b=>b.id)])];localStorage.setItem('void-read-notifications',JSON.stringify(next));return next;});navigate('dashboard');}
 useEffect(()=>{try{localStorage.setItem('void-read-notifications',JSON.stringify(readNotificationIds))}catch{}},[readNotificationIds]);
 const isAuthorizedAdmin=!!session&&session.user.email?.toLowerCase()===ADMIN_EMAIL;
 useEffect(()=>{if(!authReady)return;if(page==='admin'&&session&&!isAuthorizedAdmin){navigate('home');}else if(page==='admin'&&session&&isAuthorizedAdmin){loadAdmin();}},[page,session,authReady]);
 async function submitBooking(e){
  e.preventDefault();setNotice('');
  if(!supabase){setNotice('Add your Supabase settings to .env before using live bookings.');return;}
  if(!chosen){setNotice('Choose an available scrim slot first.');return;}
  setBusy(true);
  try{await callApi('create_booking',{slot_id:chosen,team_name:team.trim(),email:email.trim(),captain_identifier:captain.trim()},session?.access_token||'');setSubmittedBooking({team_name:team.trim(),email:email.trim(),slot:slots.find(s=>s.id===chosen)?.label||'Selected slot',status:'PENDING'});setNotice('Booking request submitted! It is pending admin approval.');setTeam('');setEmail('');setCaptain('');setChosen(null);}
  catch(e){setNotice(e.message)}
  finally{setBusy(false)}
 }
 async function playerAuth(e,mode){
  e.preventDefault();setBusy(true);setAuthMessage('');
  try{
   if(mode==='signup'){
    const {data,error}=await supabase.auth.signUp({email:authEmail.trim(),password:authPassword});
    if(error)throw error;
    if(data.session){setSession(data.session);navigate('dashboard');}
    else setAuthMessage('Account created. Check your email to confirm your address, then sign in.');
   }else{
    const {data,error}=await supabase.auth.signInWithPassword({email:authEmail.trim(),password:authPassword});
    if(error)throw error;setSession(data.session);navigate('dashboard');
   }
  }catch(err){setAuthMessage(err.message)}finally{setBusy(false)}
 }
 async function loadPlayerBookings(){
  if(!session)return;
  const {data,error}=await supabase.from('bookings').select('id,team_name,email,status,created_at,reviewed_at,slot_id,slots(label)').eq('user_id',session.user.id).order('created_at',{ascending:false});
  if(error)setAuthMessage(error.message);else setUserBookings(data||[]);
 }
 async function login(e){e.preventDefault();setAdminError('');setBusy(true);try{const {data,error}=await supabase.auth.signInWithPassword({email:adminEmail,password});if(error)throw error;setSession(data.session);}catch(e){setAdminError(e.message)}finally{setBusy(false)}}
 async function logout(){await supabase.auth.signOut();setSession(null);setBookings([])}
 async function loadAdmin(){
   if(!session||!isAuthorizedAdmin)return;
   setBusy(true);setAdminError('');
   try{
     const {data:admin,error}=await supabase.from('admins').select('user_id').eq('user_id',session.user.id).maybeSingle();
     if(error||!admin)throw new Error('This account is not an approved admin.');
     const {data,error:be}=await supabase.from('bookings').select('id,team_name,email,captain_identifier,status,created_at,slot_id,slots(label)').order('created_at',{ascending:false});
     if(be)throw be;setBookings(data||[]);
   }catch(e){setAdminError(e.message)}finally{setBusy(false)}
 }
 useEffect(()=>{if(session)loadPlayerBookings();else setUserBookings([]);},[session]);
 async function adminAction(action,data={}){
   setBusy(true);setAdminError('');
   try{await callApi(action,data,session.access_token);await refresh();await loadAdmin();}
   catch(e){setAdminError(e.message)}finally{setBusy(false)}
 }
 async function addSlot(){if(!newSlot.trim())return;await adminAction('add_slot',{label:newSlot.trim()});setNewSlot('')}
 const isConfigured=!!supabase;
 return <div className="app-shell">
  <header className="topbar"><button className="brand" onClick={()=>navigate('home')}><span className="brand-mark"><Swords size={22}/></span><span>VOID <b>ESPORTS</b><small>COMPETE WITHOUT LIMITS</small></span></button><nav><button className={page==='home'?'active':''} onClick={()=>navigate('home')}>Scrims</button><button className={page==='login'||page==='signup'||page==='dashboard'?'active':''} onClick={()=>navigate(session?'dashboard':'login')}>{session?'My Account':'Sign in'}</button><button className={`notification-bell ${page==='dashboard'&&dashboardTab==='notifications'?'active':''}`} onClick={openNotifications} aria-label="Open notifications" title="Notifications"><Bell size={18}/>{unreadNotificationCount>0&&<span className="notification-count bell-count">{unreadNotificationCount}</span>}</button>{isAuthorizedAdmin&&<button className={page==='admin'?'active':''} onClick={()=>navigate('admin')}><Shield size={15}/> Admin</button>}</nav></header>
  {page==='home'?<main>
   <section className="hero"><div className="eyebrow"><span className="pulse"></span> BGMI COMMUNITY SCRIMS</div><h1>ENTER THE <span>ARENA.</span></h1><p>Find your squad. Claim your slot. Play to win.</p><div className="hero-actions"><a href="#slots" className="primary-btn"><Gamepad2 size={17}/> BOOK A SCRIM</a><span className="free-tag">100% FREE TO PLAY</span></div><div className="hero-stats"><div><strong>4</strong><small>PLAYERS / TEAM</small></div><div><strong>₹0</strong><small>ENTRY FEE</small></div></div></section>
   <section id="slots" className="section"><div className="section-heading"><div><div className="eyebrow">SCHEDULE</div><h2>SCRIM <span>SLOTS</span></h2></div><span className="date-pill"><Clock3 size={14}/> SLOT AVAILABILITY</span></div>
    {paused&&<div className="notice warning"><Pause size={17}/> Bookings are currently paused by the admin.</div>}
    {!isConfigured&&<div className="notice warning"><AlertCircle size={17}/> Preview mode: connect the Supabase settings to enable live bookings.</div>}
    <div className="slot-grid">{(loading?defaultSlots:slots).map((s,i)=><button key={s.id} className={`slot-card ${s.enabled&&!paused?'open':''} ${chosen===s.id?'selected':''}`} disabled={!s.enabled||paused||loading||!isConfigured||(approvedCounts[s.id]||0)>=16} onClick={()=>{setChosen(s.id);document.getElementById('booking')?.scrollIntoView({behavior:'smooth'})}}><div className="slot-number">0{i+1}</div><div className="slot-time">{s.label}</div><div className="slot-capacity">{approvedCounts[s.id]||0}/16</div><div className="slot-bottom"><span className={`status-dot ${s.enabled&&!paused?'green':''}`}></span><span>{(s.enabled&&!paused&&(approvedCounts[s.id]||0)<16)?'AVAILABLE':(approvedCounts[s.id]||0)>=16?'FULL':'UNAVAILABLE'}</span><b>{(approvedCounts[s.id]||0)>=16?'FULL':s.enabled&&!paused?'BOOK NOW':'—'}</b></div></button>)}</div>
   </section>
   <section id="booking" className="booking-wrap"><div className="booking-info"><div className="eyebrow">YOUR NEXT MATCH</div><h2>LOCK IN<br/><span>YOUR SLOT.</span></h2><p>Submit your team's request. Our admin will review it and send the room details to your email after approval.</p><div className="safe-note"><Shield size={18}/><span>Room ID and password are shared privately only after approval.</span></div></div><form className="booking-card" onSubmit={submitBooking}><h3>TEAM REGISTRATION</h3><label>SELECTED SLOT</label><div className="selected-slot">{slots.find(s=>s.id===chosen)?.label||'Choose a slot above'}</div><label>TEAM NAME</label><input required minLength="2" maxLength="60" value={team} onChange={e=>setTeam(e.target.value)} placeholder="Enter your team name"/><label>EMAIL ADDRESS</label><div className="email-hint">Your room ID and password will be sent to this email after your booking is approved.</div><input required type="email" maxLength="254" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/><label>CAPTAIN / PLAYER ID <span className="optional">OPTIONAL</span></label><input value={captain} maxLength="80" onChange={e=>setCaptain(e.target.value)} placeholder="In-game name or ID"/><button className="primary-btn full" disabled={busy||!chosen||paused||!isConfigured||(approvedCounts[chosen]||0)>=16}>{busy?'SUBMITTING...':'SUBMIT BOOKING REQUEST'}</button>{notice&&<div className="form-message">{notice}</div>}{submittedBooking&&<div className="booking-row"><div className="booking-main"><b>YOUR BOOKING REQUEST</b><span>{submittedBooking.team_name}</span><small>{submittedBooking.slot} • {submittedBooking.email}</small><em className="state pending">{submittedBooking.status}</em></div></div>}<small className="form-foot">No payment required • Approval required</small></form></section>
  </main>:page==='login'||page==='signup'?<main className="admin-main"><div className="admin-title"><div className="eyebrow">PLAYER ACCOUNT</div><h1>{page==='signup'?'CREATE':'PLAYER'} <span>ACCOUNT</span></h1><p>Sign in to book scrims and track your team's requests.</p></div><form className="login-card" onSubmit={e=>playerAuth(e,page==='signup'?'signup':'login')}><div className="login-icon"><LockKeyhole/></div><h2>{page==='signup'?'PLAYER SIGN UP':'PLAYER SIGN IN'}</h2><label>EMAIL</label><input type="email" required value={authEmail} onChange={e=>setAuthEmail(e.target.value)} placeholder="you@example.com"/><label>PASSWORD</label><input type="password" required minLength="8" value={authPassword} onChange={e=>setAuthPassword(e.target.value)} placeholder="At least 8 characters"/><button className="primary-btn full" disabled={busy}>{busy?'PLEASE WAIT...':page==='signup'?'CREATE ACCOUNT':'SIGN IN'}</button>{authMessage&&<div className="form-message error">{authMessage}</div>}<p>{page==='signup'?'Already registered?':'New to VOID ESPORTS?'} <button type="button" className="ghost-btn" onClick={()=>navigate(page==='signup'?'login':'signup')}>{page==='signup'?'Sign in':'Create account'}</button></p></form></main>:page==='dashboard'?<main className="admin-main"><div className="admin-title"><div className="eyebrow">PLAYER AREA</div><h1>MY <span>DASHBOARD</span></h1><p>Your scrim booking requests.</p></div>{!session?<div className="login-card"><p>Please sign in to view your dashboard.</p><button className="primary-btn" onClick={()=>navigate('login')}>SIGN IN</button></div>:<div className="admin-content"><div className="admin-toolbar"><span>Signed in as <b>{session.user.email}</b></span><button className="ghost-btn" onClick={logout}><LogOut size={15}/> Sign out</button></div>{authMessage&&<div className="notice warning">{authMessage}</div>}<div className="dashboard-nav"><div className="dashboard-tabs"><button className={dashboardTab==='scrims'?'active':''} onClick={()=>setDashboardTab('scrims')}>My Scrims</button><button className={dashboardTab==='notifications'?'active':''} onClick={()=>openNotifications()}>Notifications {unreadNotificationCount>0&&<span className="notification-count">{unreadNotificationCount}</span>}</button></div><button className="ghost-btn" onClick={loadPlayerBookings}><RefreshCw size={15}/> Refresh</button></div><div className="admin-panel">{dashboardTab==='scrims'?(userBookings.length===0?<p className="muted">No bookings yet. Choose an available slot on the Scrims page.</p>:userBookings.map(b=><div className="booking-row" key={b.id}><div className="booking-main"><b>{b.team_name}</b><span>{b.email}</span><small>{b.slots?.label||'Slot'} • {new Date(b.created_at).toLocaleString()}</small><em className={`state ${b.status}`}>{b.status.toUpperCase()}</em></div></div>)):(userBookings.filter(b=>['approved','rejected'].includes(b.status)).length===0?<p className="muted">No notifications yet. Booking decisions will appear here.</p>:userBookings.filter(b=>['approved','rejected'].includes(b.status)).map(b=><div className="booking-row" key={`notice-${b.id}`}><div className="booking-main"><b>{b.status==='approved'?'Booking accepted':'Booking rejected'}</b><span>Your booking for {b.team_name} ({b.slots?.label||'scrim slot'}) has been {b.status} by the admin.</span><small>{new Date(b.reviewed_at||b.created_at).toLocaleString()}</small></div></div>))}</div></div>}</main>:<main className="admin-main"><div className="admin-title"><div className="eyebrow">CONTROL CENTER</div><h1>ADMIN <span>DASHBOARD</span></h1><p>Manage slots, booking requests and scrim access.</p></div>
   {!authReady?<div className="notice warning">Checking account access...</div>:!isConfigured?<div className="notice warning">Connect Supabase settings to use the admin dashboard.</div>:!session?<form className="login-card" onSubmit={login}><div className="login-icon"><LockKeyhole/></div><h2>ADMIN SIGN IN</h2><p>Use the admin account created in Supabase Auth.</p><label>EMAIL</label><input type="email" required value={adminEmail} onChange={e=>setAdminEmail(e.target.value)} placeholder="admin@example.com"/><label>PASSWORD</label><input type="password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password"/><button className="primary-btn full" disabled={busy}>{busy?'SIGNING IN...':'SIGN IN'}</button>{adminError&&<div className="form-message error">{adminError}</div>}</form>:<div className="admin-content"><div className="admin-toolbar"><span>Signed in as <b>{session.user.email}</b></span><button className="ghost-btn" onClick={logout}><LogOut size={15}/> Sign out</button></div>{adminError&&<div className="notice warning">{adminError}</div>}
    <div className="admin-panel"><div className="panel-head"><h3>BOOKING CONTROL</h3><button className={paused?'primary-btn':'danger-btn'} onClick={()=>adminAction('set_paused',{paused:!paused})}>{paused?<Play size={15}/>:<Pause size={15}/>} {paused?'RESUME BOOKINGS':'PAUSE BOOKINGS'}</button></div><p className="muted">Global booking switch. Pausing blocks new requests.</p></div>
    <div className="admin-panel"><div className="panel-head"><h3>SCRIM SLOTS</h3><div className="panel-actions"><button className="ghost-btn" onClick={refresh}><RefreshCw size={15}/> Refresh</button></div></div>{slots.map(s=><div className="manage-row" key={s.id}><div><b>{s.label}</b><small>{approvedCounts[s.id]||0}/16 approved • {s.enabled?'Enabled':'Disabled'}</small></div><button className="icon-btn reset-slot-btn" title={`Reset ${s.label} count`} aria-label={`Reset ${s.label} count`} disabled={busy||resettingSlot===s.id} onClick={async()=>{if(!window.confirm(`Reset ${s.label} count to 0/16? Booking history will be preserved.`))return;setResettingSlot(s.id);setAdminError('');try{await callApi('reset_slot_count',{slot_id:s.id},session.access_token);const result=await callApi('get_slot_counts');setApprovedCounts(result.counts||{});}catch(e){setAdminError(e.message||'Could not reset this slot.');}finally{setResettingSlot(null);}}}>{resettingSlot===s.id?<RefreshCw size={16} className="spin"/>:<RefreshCw size={16}/>}</button><button className={s.enabled?'danger-outline':'success-outline'} onClick={()=>adminAction('toggle_slot',{slot_id:s.id,enabled:!s.enabled})}>{s.enabled?'Disable':'Enable'}</button><button className="icon-btn" title="Delete slot" onClick={()=>adminAction('delete_slot',{slot_id:s.id})}><Trash2 size={16}/></button></div>)}<div className="add-slot"><input value={newSlot} onChange={e=>setNewSlot(e.target.value)} placeholder="New slot label (e.g. 1 AM – 3 AM)"/><button className="ghost-btn" onClick={addSlot}><Plus size={15}/> Add</button></div></div>
    <div className="admin-panel"><div className="panel-head"><h3>BOOKING REQUESTS</h3><button className="ghost-btn" onClick={loadAdmin}><RefreshCw size={15}/> Refresh</button></div>{bookings.length===0?<p className="muted">No booking requests yet.</p>:bookings.map(b=><div className="booking-row" key={b.id}><div className="booking-main"><b>{b.team_name}</b><span>{b.email}</span><small>{b.slots?.label||'Slot'} • {new Date(b.created_at).toLocaleString()}</small><em className={`state ${b.status}`}>{b.status.toUpperCase()}</em></div><div className="booking-actions">{b.status==='pending'?<><button className="approve" onClick={()=>adminAction('review_booking',{booking_id:b.id,status:'approved'})}><Check size={15}/> Approve</button><button className="reject" onClick={()=>adminAction('review_booking',{booking_id:b.id,status:'rejected'})}><X size={15}/> Reject</button></>:<span className="muted">Reviewed</span>}</div></div>)}</div>
    <div className="admin-panel"><h3>ROOM CREDENTIALS</h3><p className="muted">Set room details per slot. These values stay private and are never displayed on the public page. Email delivery requires an email provider setup.</p>{slots.map(s=><div className="secret-row" key={s.id}><b>{s.label}</b><input placeholder="Room ID" value={secrets[s.id]?.room_id||''} onChange={e=>setSecrets(v=>({...v,[s.id]:{...v[s.id],room_id:e.target.value}}))}/><input placeholder="Room password" value={secrets[s.id]?.room_password||''} onChange={e=>setSecrets(v=>({...v,[s.id]:{...v[s.id],room_password:e.target.value}}))}/><button className="ghost-btn" onClick={()=>adminAction('set_secret',{slot_id:s.id,...(secrets[s.id]||{})})}><Save size={15}/> Save</button></div>)}</div>
   </div>}
  </main>}
  <footer><div className="brand footer-brand"><span className="brand-mark"><Swords size={18}/></span><span>VOID <b>ESPORTS</b><small>PLAY FAIR. PLAY HARD.</small></span></div><span>© {new Date().getFullYear()} VOID ESPORTS</span></footer>
 </div>
}
createRoot(document.getElementById('root')).render(<App/>);
