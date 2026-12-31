const http = require('node:http')
const fs = require('node:fs')
const crypto = require('node:crypto')
const {DatabaseSync} = require('node:sqlite')
const db = new DatabaseSync(__dirname+'/directory.db')
const listings = db.prepare('SELECT payload FROM listings ORDER BY scheme_id')
const files = new Map([['/',['index.html','text/html']],['/style.css',['style.css','text/css']],['/bundle.js',['bundle.js','text/javascript']],['/how-it-works.webm',['how-it-works.webm','video/webm']]])
const officialEndpoint='https://www.myscheme.gov.in/api/apisetu/search/schemes'
const states=new Set(['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Andaman and Nicobar Islands','Chandigarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir','Ladakh','Lakshadweep','Puducherry'])
const genders=new Set(['Male','Female','Transgender'])
const categories=new Map([
  ['1','Business & Entrepreneurship'],
  ['2','Women and Child'],
  ['3','Agriculture,Rural & Environment'],
  ['4','Utility & Sanitation'],
  ['5','Housing & Shelter'],
  ['6','Education & Learning'],
  ['7','Social welfare & Empowerment']
])
db.exec(`
  CREATE TABLE IF NOT EXISTS users(
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    purpose TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS login_sessions(
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`)
db.exec(`
  CREATE TABLE IF NOT EXISTS applications(
    id INTEGER PRIMARY KEY,
    reference TEXT NOT NULL UNIQUE,
    user_id INTEGER NOT NULL REFERENCES users(id),
    scheme_id TEXT NOT NULL,
    scheme_name TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    state TEXT NOT NULL,
    district TEXT NOT NULL,
    bank TEXT NOT NULL,
    income INTEGER NOT NULL,
    notes TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`)
const findUser=db.prepare('SELECT id,name,email,password_hash,password_salt,purpose FROM users WHERE email=?')
const insertUser=db.prepare('INSERT INTO users(name,email,password_hash,password_salt) VALUES(?,?,?,?)')
const updateUser=db.prepare('UPDATE users SET name=?,password_hash=?,password_salt=?,updated_at=CURRENT_TIMESTAMP WHERE email=?')
const insertSession=db.prepare('INSERT INTO login_sessions(token,user_id) VALUES(?,?)')
const findSession=db.prepare('SELECT user_id FROM login_sessions WHERE token=?')
const updatePurpose=db.prepare('UPDATE users SET purpose=?,updated_at=CURRENT_TIMESTAMP WHERE id=?')
const insertApplication=db.prepare('INSERT INTO applications(reference,user_id,scheme_id,scheme_name,name,email,phone,state,district,bank,income,notes) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
function hashPassword(password,salt){
  return crypto.scryptSync(password,salt,64).toString('base64')
}
function readJson(req){
  return new Promise((resolve,reject)=>{
    let body=''
    req.on('data',chunk=>{
      body+=chunk
      if(body.length>10000)reject(Error('Request too large'))
    })
    req.on('end',()=>{
      try{resolve(JSON.parse(body||'{}'))}catch{reject(Error('Invalid JSON'))}
    })
    req.on('error',reject)
  })
}
const port = Number(process.env.PORT || 4173)
http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  if(req.method==='POST'&&req.url==='/api/signup'){
    try{
      const {name,email,password}=await readJson(req)
      const cleanName=typeof name==='string'?name.trim().slice(0,100):''
      const cleanEmail=typeof email==='string'?email.trim().toLowerCase().slice(0,254):''
      const cleanPassword=typeof password==='string'?password:''
      if(!cleanName||!cleanEmail||!cleanEmail.includes('@')||cleanPassword.length<6){
        res.writeHead(400,{'Content-Type':'application/json'})
        return res.end(JSON.stringify({error:'Enter a valid email and a password of at least 6 characters'}))
      }
      if(findUser.get(cleanEmail)){
        res.writeHead(409,{'Content-Type':'application/json'})
        return res.end(JSON.stringify({error:'An account already exists for this email. Log in instead.'}))
      }
      const salt=crypto.randomBytes(16).toString('base64')
      insertUser.run(cleanName,cleanEmail,hashPassword(cleanPassword,salt),salt)
      const user=findUser.get(cleanEmail)
      const token=crypto.randomBytes(32).toString('base64url')
      insertSession.run(token,user.id)
      res.writeHead(200,{'Content-Type':'application/json'})
      return res.end(JSON.stringify({token,name:user.name,email:user.email,purpose:user.purpose}))
    }catch(error){
      console.error('Signup failed:',error.message)
      res.writeHead(500,{'Content-Type':'application/json'})
      return res.end(JSON.stringify({error:'Unable to create account'}))
    }
  }
  if(req.method==='POST'&&req.url==='/api/login'){
    try{
      const {email,password}=await readJson(req)
      const cleanEmail=typeof email==='string'?email.trim().toLowerCase().slice(0,254):''
      const cleanPassword=typeof password==='string'?password:''
      if(!cleanEmail||!cleanEmail.includes('@')||cleanPassword.length<6){
        res.writeHead(400,{'Content-Type':'application/json'})
        return res.end(JSON.stringify({error:'Enter your name, a valid email and a password of at least 6 characters'}))
      }
      const user=findUser.get(cleanEmail)
      if(!user){
        res.writeHead(404,{'Content-Type':'application/json'})
        return res.end(JSON.stringify({error:'No account exists for this email. Create an account first.'}))
      }
      const actual=hashPassword(cleanPassword,user.password_salt)
      if(!crypto.timingSafeEqual(Buffer.from(actual,'base64'),Buffer.from(user.password_hash,'base64'))){
        res.writeHead(401,{'Content-Type':'application/json'})
        return res.end(JSON.stringify({error:'The password does not match this email'}))
      }
      const token=crypto.randomBytes(32).toString('base64url')
      insertSession.run(token,user.id)
      res.writeHead(200,{'Content-Type':'application/json'})
      return res.end(JSON.stringify({token,name:user.name,email:user.email,purpose:user.purpose}))
    }catch(error){
      console.error('Login failed:',error.message)
      res.writeHead(500,{'Content-Type':'application/json'})
      return res.end(JSON.stringify({error:'Unable to log in'}))
    }
  }
  if(req.method==='POST'&&req.url==='/api/purpose'){
    try{
      const token=(req.headers.authorization||'').replace(/^Bearer\s+/,'')
      const session=findSession.get(token)
      if(!session){
        res.writeHead(401,{'Content-Type':'application/json'})
        return res.end(JSON.stringify({error:'Login required'}))
      }
      const {purpose}=await readJson(req)
      const allowed=new Set(['schemes','general'])
      if(!allowed.has(purpose)){
        res.writeHead(400,{'Content-Type':'application/json'})
        return res.end(JSON.stringify({error:'Choose a visit purpose'}))
      }
      updatePurpose.run(purpose,session.user_id)
      res.writeHead(200,{'Content-Type':'application/json'})
      return res.end(JSON.stringify({purpose}))
    }catch(error){
      console.error('Purpose save failed:',error.message)
      res.writeHead(500,{'Content-Type':'application/json'})
      return res.end(JSON.stringify({error:'Unable to save visit purpose'}))
    }
  }
  if(req.method==='POST'&&req.url==='/api/applications'){
    try{
      const token=(req.headers.authorization||'').replace(/^Bearer\s+/,'')
      const session=findSession.get(token)
      if(!session){
        res.writeHead(401,{'Content-Type':'application/json'})
        return res.end(JSON.stringify({error:'Login required'}))
      }
      const input=await readJson(req)
      const clean=value=>typeof value==='string'?value.trim().slice(0,500):''
      const schemeId=clean(input.schemeId)
      const schemeName=clean(input.schemeName)
      const name=clean(input.name)
      const email=clean(input.email).toLowerCase()
      const phone=clean(input.phone)
      const state=clean(input.state)
      const district=clean(input.district)
      const bank=clean(input.bank)
      const income=Number(input.income)
      const notes=clean(input.notes)
      if(!schemeId||!schemeName||!name||!email.includes('@')||!phone||!state||!district||!bank||!Number.isFinite(income)||income<0){
        res.writeHead(400,{'Content-Type':'application/json'})
        return res.end(JSON.stringify({error:'Complete all required application fields'}))
      }
      const reference='SF-'+crypto.randomBytes(5).toString('hex').toUpperCase()
      insertApplication.run(reference,session.user_id,schemeId,schemeName,name,email,phone,state,district,bank,Math.round(income),notes)
      res.writeHead(200,{'Content-Type':'application/json'})
      return res.end(JSON.stringify({reference}))
    }catch(error){
      console.error('Application save failed:',error.message)
      res.writeHead(500,{'Content-Type':'application/json'})
      return res.end(JSON.stringify({error:'Unable to save application request'}))
    }
  }
  if(req.url==='/api/schemes'){
    try {
      const data=listings.all().map(row=>JSON.parse(row.payload))
      res.writeHead(200,{'Content-Type':'application/json'})
      return res.end(JSON.stringify(data))
    } catch {return res.writeHead(500).end()}
  }
  if(req.url?.startsWith('/api/official-schemes')){
    const url=new URL(req.url,'http://localhost')
    const from=Number(url.searchParams.get('from')||0)
    const size=Number(url.searchParams.get('size')||20)
    const state=url.searchParams.get('state')||''
    const scope=url.searchParams.get('scope')||''
    const gender=url.searchParams.get('gender')||''
    const category=url.searchParams.get('category')||''
    const ageMin=url.searchParams.get('ageMin')
    const ageMax=url.searchParams.get('ageMax')
    const keyword=(url.searchParams.get('keyword')||'').slice(0,100)
    const validAge=(value)=>value===null||(/^\d+$/.test(value)&&Number(value)>=0&&Number(value)<=100)
    if(!Number.isInteger(from)||from<0||from>100000||
      !Number.isInteger(size)||size<1||size>100||
      (state&&!states.has(state)&&state!=='Central')||
      (scope&&scope!=='state')||
      (gender&&!genders.has(gender))||
      (category&&!categories.has(category))||
      !validAge(ageMin)||!validAge(ageMax)||
      (ageMin!==null&&ageMax===null)||(ageMin===null&&ageMax!==null)||
      (ageMin!==null&&Number(ageMin)>Number(ageMax))){
      res.writeHead(400,{'Content-Type':'application/json'})
      return res.end(JSON.stringify({error:'Invalid official scheme filters'}))
    }
    const filters=[]
    if(state==='Central')filters.push({identifier:'level',value:'Central'})
    else if(scope==='state')filters.push({identifier:'level',value:'State'})
    else if(state)filters.push({identifier:'beneficiaryState',value:state})
    if(gender)filters.push({identifier:'gender',value:gender})
    if(ageMin!==null)filters.push({identifier:'age-general',min:Number(ageMin),max:Number(ageMax)})
    if(category)filters.push({identifier:'schemeCategory',value:categories.get(category)})
    const params=new URLSearchParams({lang:'en',q:JSON.stringify(filters),keyword,sort:'',from:String(from),size:String(size)})
    try{
      const response=await fetch(`${officialEndpoint}?${params}`,{
        signal:AbortSignal.timeout(15000),
        headers:{
          Referer:'https://www.myscheme.gov.in/search',
          'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/141.0 Safari/537.36',
          Accept:'application/json,text/plain,*/*',
          'X-Requested-With':'XMLHttpRequest'
        }
      })
      if(!response.ok)throw Error(`myScheme returned ${response.status}`)
      const payload=await response.json()
      if(!payload?.data?.hits?.items || !payload?.data?.hits?.page ||
        !Number.isInteger(payload.data.hits.page.total)){
        throw Error('myScheme returned an invalid response')
      }
      res.writeHead(200,{'Content-Type':'application/json'})
      return res.end(JSON.stringify(payload))
    }catch(error){
      console.error('Official scheme proxy failed:',error.message)
      res.writeHead(502,{'Content-Type':'application/json'})
      return res.end(JSON.stringify({error:'Official scheme catalogue is unavailable'}))
    }
  }
  if(!files.has(req.url))return res.writeHead(404).end()
  const [name,type]=files.get(req.url)
  res.writeHead(200,{'Content-Type':type+'; charset=utf-8'})
  fs.createReadStream(__dirname+'/'+name).pipe(res)
}).listen(port,'0.0.0.0',()=>console.log('http://0.0.0.0:'+port))
