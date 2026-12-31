import React, {useEffect, useState} from 'react'
import {createRoot} from 'react-dom/client'

const states=['Central','Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Andaman and Nicobar Islands','Chandigarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir','Ladakh','Lakshadweep','Puducherry']
const genderLabels=['All genders','Male','Female','Transgender']
const ageLabels=['All ages','0–17','18–25','26–35','36–45','46–60','60+']
const ageRanges=[[null,null],[0,17],[18,25],[26,35],[36,45],[46,60],[60,100]]

function Dashboard({token}){
  const [te,setTe]=useState(document.documentElement.lang==="te")
  const [rows,setRows]=useState(null)
  const [failed,setFailed]=useState(false)
  const [query,setQuery]=useState('')
  const [area,setArea]=useState(0)
  const [support,setSupport]=useState(0)
  const [benefit,setBenefit]=useState('')
  const [region,setRegion]=useState(0)
  const [gender,setGender]=useState(0)
  const [age,setAge]=useState(0)
  const [source,setSource]=useState('local')
  const [officialRows,setOfficialRows]=useState([])
  const [officialTotal,setOfficialTotal]=useState(0)
  const [officialPage,setOfficialPage]=useState(0)
  const [officialLoading,setOfficialLoading]=useState(false)
  const [officialFailed,setOfficialFailed]=useState(false)
  const [showExplanation,setShowExplanation]=useState(false)
  const regions=tRegion(te)
  function tRegion(te){
    return te?['అన్ని పథకాలు','కేంద్రం మాత్రమే',...states.slice(1)]:['All jurisdictions','Central only',...states.slice(1)]
  }

  const [category,setCategory]=useState(0)
  const [onlySaved,setOnlySaved]=useState(false)
  const [saved,setSaved]=useState(()=>{
    try{return new Set(JSON.parse(localStorage.getItem('scheme-finder-v1')||'[]'))}
    catch{return new Set()}
  })
  useEffect(()=>{
    if(window.localSchemes){setRows(window.localSchemes);return}
    fetch('/api/schemes').then(response=>{
      if(!response.ok)throw Error()
      return response.json()
    }).then(setRows).catch(()=>setFailed(true))
  },[])
  useEffect(()=>{document.documentElement.lang=te?'te':'en'},[te])
  useEffect(()=>{
    if(source!=='official')return
    const controller=new AbortController()
    const timer=setTimeout(()=>{
      setOfficialLoading(true)
      setOfficialFailed(false)
      setOfficialRows([])
      const params=new URLSearchParams({from:String(officialPage*20),size:'20',keyword:query})
      if(region===-1)params.set('scope','state')
      else if(region===1)params.set('state','Central')
      else if(region>1)params.set('state',states[region-1])
      if(gender)params.set('gender',genderLabels[gender])
      if(age){
        params.set('ageMin',String(ageRanges[age][0]))
        params.set('ageMax',String(ageRanges[age][1]))
      }
      if(category)params.set('category',String(category))
      fetch('/api/official-schemes?'+params,{signal:controller.signal}).then(response=>{
        if(!response.ok)throw Error()
        return response.json()
      }).then(payload=>{
        const items=payload?.data?.hits?.items||[]
        setOfficialRows(items.map(officialRow))
        setOfficialTotal(payload?.data?.hits?.page?.total||0)
      }).catch(error=>{
        if(error.name!=='AbortError')setOfficialFailed(true)
      }).finally(()=>{
        if(!controller.signal.aborted)setOfficialLoading(false)
      })
    },300)
    return()=>{
      clearTimeout(timer)
      controller.abort()
    }
  },[source,officialPage,region,gender,age,query,category])
  function reset(){
    setBenefit('');setRegion(0);setGender(0);setAge(0);setQuery('');setArea(0);setSupport(0);setCategory(0);setOnlySaved(false);setOfficialPage(0)
  }
  const t=(en,tel)=>te?tel:en
  const language=t('తెలుగు','English')
  const intro=t('India · Central & state schemes','కేంద్ర, రాష్ట్ర ప్రభుత్వ పథకాలు')
  const title=t('Find a scheme for you','మీకు ఏ సహాయం కావాలి?')
  const search=t('Search by need or name, e.g. Mudra, DWCRA','పేరు లేదా అవసరం వెతకండి. ఉదా. ముద్ర, డ్వాక్రా')
  const clear=t('Clear filters','ఫిల్టర్లు తొలగించండి')
  const more=t('Explore myScheme ↗','మరిన్ని పథకాలు ↗')
  const note=t('Independent guide to selected schemes. Matches are suggestions only. Confirm eligibility, rates and deadlines with the official provider. Banks decide loan approvals. Saved schemes stay in this browser when storage is available.','ఇది కొన్ని పథకాల సమాచార మార్గదర్శి మాత్రమే. అర్హత, వడ్డీ, గడువు అధికారికంగా నిర్ధారించుకోండి. రుణ మంజూరు బ్యాంకు నిర్ణయంపై ఆధారపడి ఉంటుంది. నిల్వ సదుపాయం ఉంటే ఎంపికలు ఈ బ్రౌజర్‌లో ఉంటాయి.')
  const areaLabels=t(['All areas','Rural','Urban'],['అన్ని ప్రాంతాలు','గ్రామీణ','పట్టణ'])
  const supportLabels=t(['All support','Loans & guarantees','Other assistance'],['అన్ని సహాయాలు','రుణాలు, హామీలు','ఇతర సహాయం'])
function matches(row,query,area,support){
  const words=query.toLowerCase().trim().replace(/loans/g,'loan').split(/\s+/)
  const aliases=row.tags?.includes('zero')?'interest free zero interest loan 0% వడ్డీ లేని':row.tags?.includes('conditional')?'0% conditional zero interest loan':''
  const text=[row.state||'Central',aliases,row.tags?.join(' '),row.name,row.keywords,...row.en,...row.te].join(' ').toLowerCase()
  return (!benefit||row.tags?.includes(benefit)) &&
    (region===-1?(row.state||"Central")!=="Central":!region||(row.state||'Central')===states[region-1]) &&
    (!category||category===row.category||(category===7&&row.id==='kaivalya')) &&
    (!onlySaved||saved.has(row.id)) &&
    (!area||row.area==='any'||row.area===['','rural','urban'][area]) &&
    (!support||row.credit===(support===1)) &&
    words.every(word=>text.includes(word))
}

  const groups=t(['All schemes','Business','Women’s groups','Farmers','Water','Housing','Education','Disability'],['అన్నీ','వ్యాపారం','మహిళా సంఘాలు','రైతులు','తాగునీరు','ఇల్లు','విద్య','దివ్యాంగులు'])
  const benefits=[
    ['',t('All benefits','అన్నీ')],
    ['zero',t('0% interest','వడ్డీ లేని రుణాలు')],
    ['conditional',t('0% if paid on time','సకాలంలో చెల్లిస్తే 0%')],
    ['subsidy',t('Loan subsidies','రుణ రాయితీలు')]
  ]
  const rank=row=>['saranya','svanidhi','shakti','goa','csis','kaivalya'].indexOf(row.id)
  const localResults=(rows||[]).filter(row=>matches(row,query,area,support)).sort((a,b)=>(rank(a)<0?99:rank(a))-(rank(b)<0?99:rank(b)))
  const results=source==='official'?officialRows:localResults
  const pageCount=Math.ceil(officialTotal/20)
  return <>
    <div className="strip"><div className="wrap line">{t('India  /  Independent scheme directory','భారతదేశం  /  స్వతంత్ర పథకాల సమాచారం')}<a href="https://www.myscheme.gov.in/" target="_blank" rel="noopener">{more}</a></div></div>
    <header><div className="wrap line"><strong><i>₹</i> Scheme Finder</strong>
      <form onSubmit={e=>{e.preventDefault();document.getElementById('results').scrollIntoView()}}>
      <input type="search" id="search" placeholder={search} value={query} onChange={e=>{setQuery(e.target.value);setOfficialPage(0)}}/>
      <button aria-label={t('Search','వెతకండి')}>→</button></form>
      <button className="explanation-button" onClick={()=>setShowExplanation(true)}>{t('How this project works','ఈ ప్రాజెక్ట్ ఎలా పనిచేస్తుంది')}</button>
      <button onClick={()=>setTe(!te)}>{language}</button></div></header>
    <main className="wrap">
    <section>
<svg viewBox="0 0 360 240" aria-hidden="true">
<circle cx="222" cy="106" r="76" fill="#ffbc65"/>
<path fill="#85c3a6" d="M0 210Q180 78 360 118V240H0"/>
<path fill="#3d9380" d="M0 140Q230 130 360 240H0"/>
<path fill="#ffefd2" d="M213 156V95L248 67L282 95V156Z"/>
<path fill="#de7045" d="M202 98L248 59L294 98H281L248 72L215 98Z"/>
<path fill="#154c45" d="M238 156V116H257V156M160 155V90H166V155"/>
<ellipse cx="163" cy="98" rx="21" ry="41" fill="#246657"/>
<path fill="#196754" d="M0 240Q220 124 360 153V240Z"/>
<path d="M100 240Q200 162 355 154M174 240Q256 173 360 164M252 240Q300 191 360 180" fill="none" stroke="#74b490" strokeWidth="4"/>
</svg>
      <label htmlFor="search">{intro}</label><h1>{title}</h1>
      <button className="go" onClick={()=>document.getElementById('browse').scrollIntoView()}>{t('Find schemes for me','పథకాలు వెతకండి')} →</button>
    </section>
    <div className="stats">{[t('Total schemes','మొత్తం పథకాలు'),t('Central schemes','కేంద్ర పథకాలు'),t('State schemes','రాష్ట్ర పథకాలు')].map((name,i)=><button key={i} onClick={()=>{reset();setRegion(i===2?-1:i);document.getElementById('results').scrollIntoView()}}><b>{rows?.filter(r=>!i||((r.state||'Central')==='Central')===(i===1)).length??'–'}</b>{name} ↗</button>)}</div>
    <h2 id="browse">{t('Explore schemes by category','వర్గం వారీగా పథకాలు')}</h2>
    <nav>{groups.map((group,i)=><button key={i} aria-pressed={category===i} onClick={()=>{setCategory(i);setOfficialPage(0)}}><em aria-hidden="true">{['▦','💼','👥','🌾','💧','🏠','🎓','♿'][i]}</em><div>{group}</div></button>)}</nav>
    {source==='local'&&<div className="benefits">{benefits.map(([key,label])=>
      <button key={key} aria-pressed={benefit===key} onClick={()=>setBenefit(key)}>{label}</button>)}</div>
    }
    {source==='local'&&benefit&&<aside>{benefit==='zero'?t('Repay the principal. Check local eligibility and late fees.','అసలు చెల్లించాలి. అర్హత, ఆలస్య రుసుములు చూడండి.'):
      benefit==='conditional'?t('Missing a payment deadline may cost you the interest benefit.','గడువు దాటితే వడ్డీ రాయితీ కోల్పోవచ్చు.'):
      t('A subsidy can cover part of a project or interest bill. Check what you still owe.','రాయితీ తర్వాత ఇంకా ఎంత చెల్లించాలో తెలుసుకోండి.')}</aside>}
    <div className="source-toggle">
      <button aria-pressed={source==='local'} onClick={()=>{setSource('local');setOfficialPage(0)}}>{t('Selected schemes','ఎంపిక చేసిన పథకాలు')}</button>
      <button aria-pressed={source==='official'} onClick={()=>{setSource('official');setOfficialPage(0)}}>{t('All Government schemes','అన్ని ప్రభుత్వ పథకాలు')}</button>
    </div>
    <div id="results" className="line filters">
      <Filter labels={[...regions,t("All state schemes","అన్ని రాష్ట్ర పథకాలు")]} value={region===-1?regions.length:region} change={v=>{setRegion(v===regions.length?-1:v);setOfficialPage(0)}}/>
      <Filter labels={t(genderLabels,genderLabels)} value={gender} change={v=>{setGender(v);setOfficialPage(0)}}/>
      <Filter labels={t(ageLabels,ageLabels)} value={age} change={v=>{setAge(v);setOfficialPage(0)}}/>
      {source==='local'&&<><Filter labels={areaLabels} value={area} change={setArea}/>
      <Filter labels={supportLabels} value={support} change={setSupport}/>
      <button aria-pressed={onlySaved} onClick={()=>setOnlySaved(!onlySaved)}>★ {t('Saved','దాచినవి')} {saved.size}</button></>}
      <button id="clear" onClick={reset}>{clear}</button>
    </div>
    <div className="line">
      <h2 aria-live="polite">{source==='official'?(officialFailed?t('Cannot load Government schemes. Retry.','ప్రభుత్వ పథకాలు లోడ్ కాలేదు. మళ్లీ ప్రయత్నించండి.'):officialLoading?t('Loading Government schemes…','ప్రభుత్వ పథకాలు లోడ్ అవుతున్నాయి…'):officialTotal+t(officialTotal===1?' Government scheme':' Government schemes',' ప్రభుత్వ పథకాలు')):(failed?t('Cannot load schemes. Reload to retry.','మళ్లీ ప్రయత్నించండి.'):!rows?t('Loading…','వేచి ఉండండి…'):results.length+t(results.length===1?' scheme':' schemes',' పథకాలు'))}</h2>
      <a href="#search">{t("Back to search","వెతకండి")} ↑</a>
    </div>
    <div id="list">
      {source==='official'?!officialLoading&&!officialFailed&&!officialRows.length&&t('No matches. Clear filters or try another search.','పథకాలు కనిపించలేదు. మళ్లీ ప్రయత్నించండి.'):rows&&!results.length&&t('No matches. Clear filters or try another search.','పథకాలు కనిపించలేదు. మళ్లీ ప్రయత్నించండి.')}
      {results.map(row=><Card key={row.id} row={row} t={t} token={token}/>)}
    </div>
    {source==='official'&&pageCount>1&&<div className="pagination">
      <button disabled={officialPage===0} onClick={()=>setOfficialPage(officialPage-1)}>{t('← Previous','← ముందు')}</button>
      <span>{t(`Page ${officialPage+1} of ${pageCount}`,`పేజీ ${officialPage+1} / ${pageCount}`)}</span>
      <button disabled={officialPage+1>=pageCount} onClick={()=>setOfficialPage(officialPage+1)}>{t('Next →','తర్వాత →')}</button>
    </div>}
    <footer>{note}</footer>
    </main>
    {showExplanation&&<div className="explanation-backdrop" onClick={e=>e.target===e.currentTarget&&setShowExplanation(false)}>
      <section className="explanation-dialog" role="dialog" aria-modal="true" aria-labelledby="explanation-title">
        <button className="close-explanation" aria-label={t('Close explanation','వివరణను మూసివేయండి')} onClick={()=>setShowExplanation(false)}>×</button>
        <h2 id="explanation-title">{t('How Scheme Finder works','Scheme Finder ఎలా పనిచేస్తుంది')}</h2>
        <p>{t('This is a simple, local scheme directory. It helps you explore selected Indian schemes, but it does not decide eligibility or approvals.','ఇది ఒక సాధారణ స్థానిక పథకాల డైరెక్టరీ. ఇది ఎంపిక చేసిన భారత ప్రభుత్వ పథకాలను చూడటానికి సహాయపడుతుంది, కానీ అర్హత లేదా అనుమతిని నిర్ణయించదు.')}</p>
        <ol>
          <li><strong>{t('Browse the catalogue','కేటలాగ్ చూడండి')}</strong><br/>{t('The Node server reads scheme details from a local SQLite database.','Node సర్వర్ స్థానిక SQLite డేటాబేస్ నుంచి పథక వివరాలను చదువుతుంది.')}</li>
          <li><strong>{t('Choose filters or search','ఫిల్టర్లు లేదా శోధన')}</strong><br/>{t('Your browser matches words and filters for category, jurisdiction, area and support type.','మీ బ్రౌజర్ పదాలను పోల్చి వర్గం, ప్రాంతం, ప్రాంతీయ అధికారం మరియు సహాయ రకాన్ని ఫిల్టర్ చేస్తుంది.')}</li>
          <li><strong>{t('Review official details','అధికారిక వివరాలు చూడండి')}</strong><br/>{t('Open a card for next steps and follow the official provider link before applying.','దశలను చూడటానికి కార్డు తెరిచి, దరఖాస్తు చేయడానికి ముందు అధికారిక లింక్ చూస్తారు.')}</li>
          <li><strong>{t('Stay private','గोप్యత ఉంటుంది')}</strong><br/>{t('No account is required. Searches stay in your browser and the app does not send them to a server.','ఖాతా అవసరం లేదు. శోధనలు మీ బ్రౌజర్లోనే ఉంటాయి; సర్వర్కు పంపబడవు.')}</li>
        </ol>
        <video controls preload="metadata" aria-label={t('Project overview video','ప్రాజెక్ట్ వివరణ వీడియో')}>
          <source src="/how-it-works.webm" type="video/webm"/>
          {t('Your browser does not support the overview video.','మీ బ్రౌజర్ వివరణ వీడియోకు మద్దతు ఇవ్వదు.')}
        </video>
      </section>
    </div>}
  </>
}

function App(){
  const [flow,setFlow]=useState(()=>sessionStorage.getItem('scheme-finder-flow')||'login')
  const [token,setToken]=useState(()=>sessionStorage.getItem('scheme-finder-token')||'')
  function login(payload){
    sessionStorage.setItem('scheme-finder-token',payload.token)
    sessionStorage.setItem('scheme-finder-flow','purpose')
    setToken(payload.token)
    setFlow('purpose')
  }
  function purpose(value){
    sessionStorage.setItem('scheme-finder-flow',value==='schemes'?'dashboard':'general')
    setFlow(value==='schemes'?'dashboard':'general')
  }
  function continueToDashboard(){
    sessionStorage.setItem('scheme-finder-flow','dashboard')
    setFlow('dashboard')
  }
  if(flow==='login')return <LoginPage onLogin={login}/>
  if(flow==='purpose')return <PurposePage token={token} onPurpose={purpose}/>
  if(flow==='general')return <GeneralPurposePage onContinue={continueToDashboard}/>
  return <Dashboard token={token}/>
}

function LoginPage({onLogin}) {
  const [mode,setMode]=useState('login')
  const [name,setName]=useState('')
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [error,setError]=useState('')
  const [loading,setLoading]=useState(false)
  async function submit(event){
    event.preventDefault()
    setError('')
    setLoading(true)
    try{
      const endpoint=mode==='signup'?'/api/signup':'/api/login'
      const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,email,password})})
      const payload=await response.json()
      if(!response.ok)throw Error(payload.error||(mode==='signup'?'Unable to create account':'Unable to log in'))
      onLogin(payload)
    }catch(failure){
      setError(failure.message)
    }finally{
      setLoading(false)
    }
  }
  return <main className="auth-page auth-page-login">
    <section className="auth-card">
      <div className="auth-card-header">
        <div className="auth-brand"><i>₹</i><strong>Scheme Finder</strong></div>
        <p className="auth-kicker">India · Central & state schemes</p>
      </div>
      <div className="auth-mode-icon" aria-hidden="true">{mode==='login'?'↪':'+'}</div>
      <div className="auth-tabs" aria-label="Authentication options">
        <button type="button" aria-pressed={mode==='login'} onClick={()=>{setMode('login');setError('')}}>Log in</button>
        <button type="button" aria-pressed={mode==='signup'} onClick={()=>{setMode('signup');setError('')}}>Create account</button>
      </div>
      <div className="auth-heading">
        <span>{mode==='login'?'Account access':'New account'}</span>
        <h1>{mode==='login'?'Welcome back':'Create your account'}</h1>
        <p>{mode==='login'?'Log in with your existing email and password.':'Create an account to save your visit details and continue.'}</p>
      </div>
      <form className="auth-form" onSubmit={submit}>
        {mode==='signup'&&<>
          <label htmlFor="name">Full name</label>
          <input id="name" name="name" autoComplete="name" value={name} onChange={e=>setName(e.target.value)} required/>
        </>}
        <label htmlFor="email">Email address</label>
        <input id="email" name="email" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required/>
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete={mode==='login'?'current-password':'new-password'} minLength="6" value={password} onChange={e=>setPassword(e.target.value)} required/>
        {error&&<p className="auth-error" role="alert">{error}</p>}
        <button type="submit" disabled={loading}>{loading?(mode==='signup'?'Creating account…':'Logging in…'):(mode==='signup'?'Create account':'Log in')}</button>
      </form>
      <small>Your details are stored locally in this app's database.</small>
    </section>
  </main>
}

function PurposePage({token,onPurpose}) {
  const [error,setError]=useState('')
  const [loading,setLoading]=useState(false)
  async function choose(purpose){
    setError('')
    setLoading(true)
    try{
      const response=await fetch('/api/purpose',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({purpose})})
      const payload=await response.json()
      if(!response.ok)throw Error(payload.error||'Unable to save purpose')
      onPurpose(purpose)
    }catch(failure){
      setError(failure.message)
    }finally{
      setLoading(false)
    }
  }
  return <main className="auth-page">
    <section className="auth-card purpose-card">
      <div className="auth-brand"><i>₹</i><strong>Scheme Finder</strong></div>
      <p className="auth-kicker">One quick question</p>
      <h1>What is the purpose of your visit?</h1>
      <p>Choose the option that best describes what you need today.</p>
      <div className="purpose-options">
        <button disabled={loading} onClick={()=>choose('schemes')}><b>Looking for government schemes</b><span>Explore Central and state scheme options</span></button>
        <button disabled={loading} onClick={()=>choose('general')}><b>General inquiry</b><span>Information or help with another purpose</span></button>
      </div>
      {error&&<p className="auth-error" role="alert">{error}</p>}
    </section>
  </main>
}

function GeneralPurposePage({onContinue}) {
  return <main className="auth-page">
    <section className="auth-card purpose-card">
      <div className="auth-brand"><i>₹</i><strong>Scheme Finder</strong></div>
      <p className="auth-kicker">Purpose saved</p>
      <h1>Thank you</h1>
      <p>Your visit purpose has been saved. You can continue to the scheme finder whenever you are ready.</p>
      <button className="auth-primary" onClick={onContinue}>Continue to scheme finder →</button>
    </section>
  </main>
}

function officialRow(item){
  const fields=item?.fields||{}
  const state=fields.level==='Central'?'Central':(fields.beneficiaryState||[]).find(value=>value!=='All')||'Central'
  const categoryNames=fields.schemeCategory||[]
  const categoryMap={'Business & Entrepreneurship':1,'Women and Child':2,'Agriculture,Rural & Environment':3,'Utility & Sanitation':4,'Housing & Shelter':5,'Education & Learning':6,'Social welfare & Empowerment':7}
  const name=fields.schemeName||fields.schemeShortTitle||'Government scheme'
  const short=fields.schemeShortTitle||name
  const description=fields.briefDescription||'Official Government scheme listing.'
  const type=categoryNames.join(', ')||fields.nodalDepartmentName||'Government scheme'
  const keywords=[name,short,...categoryNames,...(fields.tags||[])].join(' ')
  const next='Open the official myScheme listing to review eligibility, benefits and application steps.'
  return {
    id:'official-'+(fields.slug||name),
    category:categoryMap[categoryNames[0]]||0,
    credit:false,
    area:'any',
    state,
    name,
    url:'https://www.myscheme.gov.in/schemes/'+(fields.slug||''),
    keywords,
    en:[name,short,type,description,next],
    te:[name,short,type,description,next]
  }
}

function Filter({labels,value,change}){
  return <select aria-label={labels[0]} value={value} onChange={e=>change(Number(e.target.value))}>
    {labels.map((label,i)=><option key={i} value={i}>{label}</option>)}
  </select>
}

const videos={
  pmegp:'GkFOb0Qu8bU', mudra:'_DsaBzaD7Jo', shg:'Cg0-4QAL3Mw', kisan:'TgthBblEEnU',
  mcgs:'gAjbc9ffdrU', cgtmse:'vPMcd-8u2s0', kcc:'k0RXHElFNrA', water:'-FZ2gtRrILg',
  housing:'7tPaQyig528', saranya:'sZqj8qDG3vM', goa:'f3o1m3SDwDo', kaivalya:'kY79GA1jzb8',
  shakti:'WWx129tdGMU', tn:'WOfs7PQhkTs', svanidhi:'nQgIeZGuSlM', csis:'zmnCsupO1UA'
}

function youtubeLink(row){
  if(videos[row.id])return 'https://www.youtube.com/watch?v='+videos[row.id]
  const query=encodeURIComponent(row.name+' government scheme application process')
  return 'https://www.youtube.com/results?search_query='+query
}

function Card({row,t,token}){
  const [name,short,type,description,next]=row[t('en','te')]
  const [applicationOpen,setApplicationOpen]=useState(false)
  const state=row.state||'Central'
  const place={Central:'కేంద్రం',Goa:'గోవా',Kerala:'కేరళ',Odisha:'ఒడిశా','Tamil Nadu':'తమిళనాడు'}
  return <article className={row.tags?.[0]||'regular'}>
    <div className="line"><small>{type}</small></div>
    <div className="place">{state==='Central'?t('Central scheme','కేంద్ర పథకం'):t(state,place[state]||state)+t(' only',' మాత్రమే')}</div>
    <h3>{name}</h3><span>{short}</span><p>{description}</p>
    <details><summary>{t('How to apply and billing','దరఖాస్తు ఎలా చేయాలి, ఖర్చులు')}</summary>
      <p className="first-action">{t('First action','మొదటి దశ')}: {next}</p>
      <ol className="apply-steps">
        <li><strong>{t('Check eligibility','అర్హత చూడండి')}</strong><br/>{t('Read the official eligibility rules for age, income, residence, category and other conditions. Do not rely only on a summary.','వయసు, ఆదాయం, నివాసం, వర్గం వంటి అధికారిక అర్హత నియమాలు చదవండి. సంక్షిప్త సమాచారం మీద మాత్రమే ఆధారపడకండి.')}</li>
        <li><strong>{t('Prepare documents','పత్రాలు సిద్ధం చేయండి')}</strong><br/>{t('Common documents may include identity, address, income, bank, residence, land, disability or category proof. The official provider will confirm the exact list.','గుర్తింపు, చిరునామా, ఆదాయం, బ్యాంకు, నివాసం, భూమి, వైకల్యం లేదా వర్గ ధ్రువపత్రాలు అవసరం కావచ్చు. ఖచ్చితమైన జాబితా అధికారిక సంస్థ చెబుతుంది.')}</li>
        <li><strong>{t('Choose the application channel','దరఖాస్తు మార్గం ఎంచుకోండి')}</strong><br/>{t('Apply through the official portal, bank, local office, Gram Panchayat or authorised centre named on the official page. Avoid agents who ask for secret fees.','అధికారిక పోర్టల్, బ్యాంకు, స్థానిక కార్యాలయం, గ్రామ పంచాయతీ లేదా అధికారిక పేజీలో చెప్పిన కేంద్రం ద్వారా దరఖాస్తు చేయండి. రహస్య రుసుము అడిగే మధ్యవర్తులను నమ్మవద్దు.')}</li>
        <li><strong>{t('Submit and keep proof','సమర్పించి రుజువు భద్రపరచుకోండి')}</strong><br/>{t('Complete every field, upload readable copies, review before submission and save the acknowledgement number or receipt.','అన్ని వివరాలు పూర్తి చేసి, చదవగల ప్రతులను అప్లోడ్ చేసి, సమర్పణకు ముందు పరిశీలించి అంగీకార సంఖ్య లేదా రసీదు భద్రపరచుకోండి.')}</li>
        <li><strong>{t('Track the status','స్థితి చూడండి')}</strong><br/>{t('Use the official status link or contact the named office. Keep your application number and documents ready for follow-up.','అధికారిక స్థితి లింక్ ఉపయోగించండి లేదా చెప్పిన కార్యాలయాన్ని సంప్రదించండి. తదుపరి సంప్రదింపుకు దరఖాస్తు సంఖ్య, పత్రాలు సిద్ధంగా ఉంచుకోండి.')}</li>
      </ol>
      <h4>{t('Fees and billing','రుసుములు, చెల్లింపులు')}</h4>
      <p>{row.credit?t('Interest, processing fees, late charges and repayment terms are set by the bank or lender. The directory does not show a verified current rate. Confirm the lender’s written schedule before accepting a loan.','వడ్డీ, ప్రక్రియ రుసుము, ఆలస్య రుసుము, చెల్లింపు నిబంధనలు బ్యాంకు లేదా రుణదాత నిర్ణయిస్తారు. ఇక్కడ ప్రస్తుత వడ్డీ రేటు నిర్ధారించబడలేదు. రుణం తీసుకునే ముందు బ్యాంకు లిఖిత షెడ్యూల్ చూడండి.'):t('No application fee is shown in this directory. The official provider may have document, service or beneficiary charges. Confirm the current fee on the official page before submitting.','ఈ డైరెక్టరీలో దరఖాస్తు రుసుము చూపబడలేదు. అధికారిక సంస్థ పత్రం, సేవ లేదా लाभార్థి రుసుము తీసుకోవచ్చు. సమర్పణకు ముందు అధికారిక పేజీలో ప్రస్తుత రుసుము చూడండి.')}</p>
      <h4>{t('Eligible banks','అర్హత ఉన్న బ్యాంకులు')}</h4>
      <p>{row.credit?t('Bank eligibility is decided by the lender and the scheme rules. Participating banks can include scheduled commercial banks, regional rural banks, cooperative banks or other authorised lenders. Use the official lender list and ask the bank to confirm your eligibility.','బ్యాంకు అర్హతను రుణదాత మరియు పథక నియమాలు నిర్ణయిస్తాయి. భాగస్వామ్య బ్యాంకుల్లో వాణిజ్య బ్యాంకులు, ప్రాంతీయ గ్రామీణ బ్యాంకులు, సహకార బ్యాంకులు లేదా ఇతర అధీకృత రుణదాతలు ఉండవచ్చు. అధికారిక బ్యాంకు జాబితా చూడండి, అర్హత బ్యాంకును అడగండి.'):t('This scheme does not require a bank for the listed application channel. If a bank account is required for benefits, use the account named by the official provider.','ఈ పథకానికి చూపించిన దరఖాస్తు మార్గానికి బ్యాంకు అవసరం లేదు. ప్రయోజనాలకు బ్యాంకు ఖాతా అవసరమైతే అధికారిక సంస్థ చెప్పిన ఖాతా ఉపయోగించండి.')}</p>
      <a href={row.url} target="_blank" rel="noopener">{t('Official information','అధికారిక సమాచారం')} {row.url.endsWith('.pdf')?'(PDF) ':''}↗</a>
    </details>
    <button className="application-button" onClick={()=>setApplicationOpen(true)}>{t('Start on-site application request','ఈ సైట్‌లో దరఖాస్తు అభ్యర్థన ప్రారంభించండి')}</button>
    {applicationOpen&&<ApplicationForm row={row} token={token} t={t} close={()=>setApplicationOpen(false)}/>}
    <a className="video" href={youtubeLink(row)} target="_blank" rel="noopener noreferrer" aria-label={name+' — '+t('Watch on YouTube','YouTubeలో చూడండి')}>
      <i aria-hidden="true">▶</i>{t('Watch on YouTube','YouTubeలో చూడండి')} ↗
    </a>
  </article>
}

function ApplicationForm({row,token,t,close}){
  const [name,setName]=useState('')
  const [email,setEmail]=useState('')
  const [phone,setPhone]=useState('')
  const [state,setState]=useState('')
  const [district,setDistrict]=useState('')
  const [bank,setBank]=useState('')
  const [income,setIncome]=useState('')
  const [notes,setNotes]=useState('')
  const [error,setError]=useState('')
  const [success,setSuccess]=useState('')
  const [loading,setLoading]=useState(false)
  async function submit(event){
    event.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)
    try{
      const response=await fetch('/api/applications',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({schemeId:row.id,schemeName:row.name,name,email,phone,state,district,bank,income,notes})})
      const payload=await response.json()
      if(!response.ok)throw Error(payload.error||t('Unable to save application request','దరఖాస్తు అభ్యర్థనను సేవ్ చేయలేకపోయాము'))
      setSuccess(t(`Application request saved. Reference: ${payload.reference}. This is not an official government submission.`,`దరఖాస్తు అభ్యర్థన సేవ్ అయ్యింది. రిఫరెన్స్: ${payload.reference}. ఇది అధికారిక ప్రభుత్వ సమర్పణ కాదు.`))
    }catch(failure){
      setError(failure.message)
    }finally{
      setLoading(false)
    }
  }
  return <div className="application-backdrop" onClick={e=>e.target===e.currentTarget&&close()}>
    <section className="application-dialog" role="dialog" aria-modal="true" aria-labelledby="application-title">
      <button className="close-explanation" aria-label={t('Close application form','దరఖాస్తు ఫారమ్ మూసివేయండి')} onClick={close}>×</button>
      <p className="auth-kicker">{t('On-site application request','ఈ సైట్‌లో దరఖాస్తు అభ్యర్థన')}</p>
      <h2 id="application-title">{row.name}</h2>
      <p>{t('This form saves your application request in this app. It is not an official government submission, bank approval or eligibility decision.','ఈ ఫారమ్ దరఖాస్తు అభ్యర్థనను ఈ ఆప్లో సేవ్ చేస్తుంది. ఇది అధికారిక ప్రభుత్వ సమర్పణ, బ్యాంకు అనుమతి లేదా అర్హత నిర్ణయం కాదు.')}</p>
      <form className="application-form" onSubmit={submit}>
        <label>{t('Full name','పూర్తి పేరు')}<input value={name} onChange={e=>setName(e.target.value)} required/></label>
        <label>{t('Email','ఇమెయిల్')}<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label>
        <label>{t('Phone','ఫోన్')}<input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} required/></label>
        <label>{t('State','రాష్ట్రం')}<input value={state} onChange={e=>setState(e.target.value)} required/></label>
        <label>{t('District','జిల్లా')}<input value={district} onChange={e=>setDistrict(e.target.value)} required/></label>
        <label>{t('Bank / lender','బ్యాంకు / రుణదాత')}<select value={bank} onChange={e=>setBank(e.target.value)} required>
          <option value="">{t('Select bank or lender','బ్యాంకు లేదా రుణదాత ఎంచుకోండి')}</option>
          <option>{t('Not sure — check official lender list','తెలియదు — అధికారిక జాబితా చూడండి')}</option>
          <option>State Bank of India</option><option>Punjab National Bank</option><option>Bank of Baroda</option>
          <option>Canara Bank</option><option>Union Bank of India</option><option>Indian Bank</option>
          <option>HDFC Bank</option><option>ICICI Bank</option><option>Axis Bank</option>
          <option>{t('Regional Rural Bank','ప్రాంతీయ గ్రామీణ బ్యాంకు')}</option><option>{t('Cooperative Bank','సహకార బ్యాంకు')}</option><option>{t('Other authorised lender','ఇతర అధీకృత రుణదాత')}</option>
        </select></label>
        <label>{t('Annual household income','వార్షిక కుటుంబ ఆదాయం')}<input type="number" min="0" value={income} onChange={e=>setIncome(e.target.value)} required/></label>
        <label className="application-wide">{t('Additional details','అదనపు వివరాలు')}<textarea value={notes} onChange={e=>setNotes(e.target.value)} rows="3"/></label>
        {error&&<p className="auth-error application-wide" role="alert">{error}</p>}
        {success&&<p className="application-success application-wide" role="status">{success}</p>}
        <button className="application-wide" type="submit" disabled={loading}>{loading?t('Saving…','సేవ్ అవుతోంది…'):t('Save application request','దరఖాస్తు అభ్యర్థన సేవ్ చేయండి')}</button>
      </form>
    </section>
  </div>
}
createRoot(document.getElementById('root')).render(<App/>)

