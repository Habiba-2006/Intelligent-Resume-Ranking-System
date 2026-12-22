import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import App from './App'
import './AuthGate.css'
import Landing from './Landing'
const api='http://127.0.0.1:8000'
const nativeFetch=window.fetch.bind(window)
window.fetch=(input,init)=>{
  const url=typeof input==='string'?input:input instanceof URL?input.href:input.url
  return nativeFetch(input,url.startsWith(api+'/')?{...init,credentials:'include'}:init)
}
type Mode='login'|'register'|'verify'|'forgot'|'reset'
export default function AuthGate(){
 const [user,setUser]=useState<string|null>(null),[loading,setLoading]=useState(true),[mode,setMode]=useState<Mode>('login'),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[name,setName]=useState(''),[code,setCode]=useState(''),[remember,setRemember]=useState(false),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[showLanding,setShowLanding]=useState(true)
 async function refresh(){try{const r=await fetch(api+'/auth/me');setUser(r.ok?(await r.json()).full_name:null)}catch{setUser(null)}finally{setLoading(false)}}
 useEffect(()=>{void refresh()},[])
 async function send(action:string,body:object){const r=await fetch(api+'/auth/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw new Error(typeof d.detail==='string'?d.detail:'Check your input and try again');return d.message as string}
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setMessage('');try{const body=mode==='register'?{email,password,full_name:name}:mode==='login'?{email,password,remember_me:remember}:mode==='verify'?{email,code}:mode==='reset'?{email,code,password}:{email};setMessage(await send(mode,body));if(mode==='login')await refresh();else if(mode==='register')setMode('verify');else if(mode==='forgot')setMode('reset');else setMode('login')}catch(e){setMessage(e instanceof Error?e.message:'Request failed')}finally{setBusy(false)}}
 if(loading)return <div className="auth-shell">Checking session…</div>
 if(user)return <><div className="auth-account"><span>{user}</span><button onClick={async()=>{try{await send('logout',{});setUser(null);setPassword('')}catch(e){setMessage(String(e))}}}>Sign out</button>{message&&<span role="status">{message}</span>}</div><App/></>
 if(showLanding)return <Landing onSignIn={()=>{setMode('login');setShowLanding(false)}} onSignUp={()=>{setMode('register');setShowLanding(false)}}/>
 return <main className="auth-shell"><form className="auth-card" onSubmit={submit}><h1>ResumeRank</h1><h2>{{login:'Sign in',register:'Create recruiter account',verify:'Verify email',forgot:'Forgot password',reset:'Reset password'}[mode]}</h2>{mode==='register'&&<label>Full name<input required value={name} onChange={e=>setName(e.target.value)}/></label>}<label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>{['login','register','reset'].includes(mode)&&<label>Password<input type="password" required minLength={mode==='login'?1:8} value={password} onChange={e=>setPassword(e.target.value)}/></label>}{['verify','reset'].includes(mode)&&<label>Six-digit code<input required pattern="[0-9]{6}" value={code} onChange={e=>setCode(e.target.value)}/></label>}{mode==='login'&&<label className="auth-check"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/> Remember me</label>}<button disabled={busy} type="submit">{busy?'Please wait…':'Continue'}</button>{message&&<p role="status">{message}</p>}<nav>{(['login','register','verify','forgot','reset'] as Mode[]).filter(m=>m!==mode).map(m=><button type="button" key={m} onClick={()=>{setMode(m);setMessage('')}}>{{login:'Sign in',register:'Sign up',verify:'Verify email',forgot:'Forgot password?',reset:'Enter reset code'}[m]}</button>)}</nav><button type="button" onClick={()=>setShowLanding(true)}>Back to home</button>{mode==='verify'&&<button type="button" disabled={busy} onClick={async()=>{try{setMessage(await send('resend',{email}))}catch(e){setMessage(String(e))}}}>Resend code</button>}</form></main>
}
