const {test,expect}=require('@playwright/test')
async function enterDashboard(page){
  await page.goto('/')
  await page.getByRole('button',{name:'Create account'}).click()
  await page.getByLabel('Full name').fill('Test User')
  await page.getByLabel('Email address').fill(`test-${Date.now()}-${Math.random()}@example.com`)
  await page.getByLabel('Password').fill('test-password')
  await page.locator('form').getByRole('button',{name:'Create account'}).click()
  await page.getByRole('button',{name:/Looking for government schemes/}).click()
}
test('SQLite listings, search, details and language',async({page,request})=>{
  const rows=await (await request.get('/api/schemes')).json()
  expect(rows.length).toBeGreaterThanOrEqual(9)
  expect((await request.get('/directory.db')).status()).toBe(404)
  await enterDashboard(page)
  await expect(page.locator('article')).toHaveCount(rows.length)
  const links=await page.locator('article a.video').evaluateAll(nodes=>nodes.map(a=>a.href))
  expect(new Set(links).size).toBe(rows.length)
  await page.getByRole('searchbox').fill('DAY-NRLM')
  await expect(page.locator('a.video')).toHaveAttribute('href','https://www.youtube.com/watch?v=Cg0-4QAL3Mw')
  await expect(page.locator('article')).toHaveCount(1)
  await page.locator('summary').click()
  await expect(page.locator('article details a')).toHaveAttribute('href',rows.find(r=>r.id==='shg').url)
  await page.getByText('తెలుగు').click()
  await page.getByRole('searchbox').fill('రైతు')
  await expect(page.locator('article')).toHaveCount(2)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy()
})
test('combined filters, empty results and no save button',async({page})=>{
  await enterDashboard(page)
  await page.getByText('Farmers',{exact:true}).click()
  await page.getByLabel('All support').selectOption({label:'Loans & guarantees'})
  await expect(page.locator('h3')).toHaveText('Kisan Credit Card')
  await expect(page.locator('article button')).toHaveCount(0)
  await page.getByRole('button',{name:'Clear filters'}).click()
  await page.getByLabel('All areas').selectOption({label:'Urban'})
  await expect(page.locator('article')).toHaveCount(14)
})
test('handles database endpoint failure',async({page})=>{
  await page.route('**/api/schemes',route=>route.fulfill({status:500}))
  await enterDashboard(page)
  await expect(page.getByText(/Cannot load/)).toBeVisible()
})


test('separates loan types and scopes state offers',async({page})=>{
  await enterDashboard(page)
  const cards=page.locator('article')
  await page.getByText('0% interest',{exact:true}).click()
  await expect(cards).toHaveCount(3)
  await page.getByLabel('All jurisdictions').selectOption({label:'Kerala'})
  await expect(cards).toHaveCount(2)
  await page.getByText('All benefits').click()
  await page.getByText('Loan subsidies',{exact:true}).click()
  await expect(page.locator('h3')).toHaveText('Saranya')
  await page.getByRole('button',{name:'Clear filters'}).click()
  await page.getByText('0% if paid on time').click()
  await expect(cards).toHaveCount(2)
  await page.getByText('Loan subsidies',{exact:true}).click()
  await expect(cards).toHaveCount(6)
  await page.getByText('తెలుగు').click()
  await expect(cards).toHaveCount(6)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy()
})
test('bilingual content is readable',async({page})=>{
  await enterDashboard(page)
  await expect(page.locator('article')).toHaveCount(16)
  await expect(page.locator('body')).not.toContainText('??')
  await page.getByText('తెలుగు').click()
  await expect(page.locator('body')).not.toContainText('??')
  await expect(page.getByText('శరణ్య',{exact:true})).toBeVisible()
})
test('shows the project explanation and overview video',async({page,request})=>{
  await enterDashboard(page)
  expect((await request.get('/how-it-works.webm')).status()).toBe(200)
  await page.getByRole('button',{name:'How this project works'}).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.locator('video source')).toHaveAttribute('src','/how-it-works.webm')
  const duration=await page.locator('video').evaluate(video=>new Promise(resolve=>{
    if(video.readyState>=1)resolve(video.duration)
    else video.onloadedmetadata=()=>resolve(video.duration)
  }))
  expect(duration).toBeGreaterThan(0)
  await page.getByRole('button',{name:'Close explanation'}).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('loads official Government schemes with demographic filters',async({page})=>{
  let requestUrl=''
  await page.route('**/api/official-schemes?*',route=>{
    requestUrl=route.request().url()
    return route.fulfill({json:{
      data:{hits:{items:[{
        fields:{
          slug:'official-test',
          level:'State',
          beneficiaryState:['Tamil Nadu'],
          schemeName:'Official Test Scheme',
          schemeShortTitle:'OTS',
          briefDescription:'Official test description.',
          schemeCategory:['Women and Child'],
          tags:['Women']
        }
      }],page:{total:123}}}
    }})
  })
  await enterDashboard(page)
  await page.getByRole('button',{name:'All Government schemes'}).click()
  await expect(page.locator('h3')).toHaveText('Official Test Scheme')
  await page.getByLabel('All jurisdictions').selectOption({label:'Tamil Nadu'})
  await page.getByLabel('All genders').selectOption({label:'Female'})
  await page.getByLabel('All ages').selectOption({label:'18–25'})
  await expect.poll(()=>requestUrl).toContain('state=Tamil+Nadu')
  expect(requestUrl).toContain('gender=Female')
  expect(requestUrl).toContain('ageMin=18')
  expect(requestUrl).toContain('ageMax=25')
})

test('uses exact official category labels',async({page})=>{
  let requestUrl=''
  await page.route('**/api/official-schemes?*',route=>{
    requestUrl=route.request().url()
    return route.fulfill({json:{data:{hits:{items:[{
      fields:{
        slug:'farmer-test',
        level:'Central',
        schemeName:'Farmer Test Scheme',
        schemeShortTitle:'FTS',
        briefDescription:'Farmer test description.',
        schemeCategory:['Agriculture,Rural & Environment']
      }
    }],page:{total:60}}}}})
  })
  await enterDashboard(page)
  await page.getByRole('button',{name:'All Government schemes'}).click()
  await page.getByText('Farmers',{exact:true}).click()
  await page.getByLabel('All genders').selectOption({label:'Male'})
  await expect.poll(()=>requestUrl).toContain('category=3')
  await expect(page.locator('h3')).toHaveText('Farmer Test Scheme')
})

test('stores login details and visit purpose in local SQLite',async({request})=>{
  const email=`local-${Date.now()}@example.com`
  const signup=await request.post('/api/signup',{data:{name:'Local Test User',email,password:'secret123'}})
  expect(signup.status()).toBe(200)
  const {token}=await signup.json()
  const purpose=await request.post('/api/purpose',{
    headers:{Authorization:'Bearer '+token},
    data:{purpose:'schemes'}
  })
  expect(purpose.status()).toBe(200)
  const {DatabaseSync}=require('node:sqlite')
  const db=new DatabaseSync('directory.db',{readOnly:true})
  const row=db.prepare('SELECT name,email,purpose,password_hash FROM users WHERE email=?').get(email)
  db.close()
  expect(row).toMatchObject({name:'Local Test User',email,purpose:'schemes'})
  expect(row.password_hash).not.toBe('secret123')
})
