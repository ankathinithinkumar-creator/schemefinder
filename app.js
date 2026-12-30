const $ = id => document.getElementById(id)
let te=false, category=0, onlySaved=false, saved=new Set()
try { saved=new Set(JSON.parse(localStorage.getItem('scheme-finder-v1')||'[]')) } catch {}
const t=(en,tel)=>te?tel:en
function node(tag,text){
  const element=document.createElement(tag)
  element.textContent=text
  return element
}
function button(text,pressed,action){
  const b=node('button',text)
  b.setAttribute('aria-pressed',pressed)
  b.onclick=action
  return b
}
function options(id,labels){
  const select=$(id), index=select.selectedIndex
  select.replaceChildren(...labels.map(label=>node('option',label)))
  select.selectedIndex=Math.max(0,index)
  select.setAttribute('aria-label',labels[0])
  select.onchange=render
}
function labels(){
  document.documentElement.lang=t('en','te')
  $('language').textContent=t('తెలుగు','English')
  $('intro').textContent=t('Central government schemes · India','కేంద్ర ప్రభుత్వ పథకాలు')
  $('title').textContent=t('What do you need help with?','మీకు ఏ సహాయం కావాలి?')
  $('search').placeholder=t('Search by need or name, e.g. Mudra, DWCRA','పేరు లేదా అవసరం వెతకండి. ఉదా. ముద్ర, డ్వాక్రా')
  $('clear').textContent=t('Clear filters','ఫిల్టర్లు తొలగించండి')
  $('more').textContent=t('Explore myScheme ↗','మరిన్ని పథకాలు ↗')
  $('note').textContent=t('Independent guide to selected schemes. Matches are suggestions only. Confirm eligibility, rates and deadlines with the official provider. Banks decide loan approvals. Saved schemes stay in this browser when storage is available.','ఇది కొన్ని పథకాల సమాచార మార్గదర్శి మాత్రమే. అర్హత, వడ్డీ, గడువు అధికారికంగా నిర్ధారించుకోండి. రుణ మంజూరు బ్యాంకు నిర్ణయంపై ఆధారపడి ఉంటుంది. నిల్వ సదుపాయం ఉంటే ఎంపికలు ఈ బ్రౌజర్‌లో ఉంటాయి.')
  options('area',t(['All areas','Rural','Urban'],['అన్ని ప్రాంతాలు','గ్రామీణ','పట్టణ']))
  options('support',t(['All support','Loans & guarantees','Other assistance'],['అన్ని సహాయాలు','రుణాలు, హామీలు','ఇతర సహాయం']))
  render()
}
function matches(row,query,area,support){
  const words=query.toLowerCase().trim().replace(/loans/g,'loan').split(/\s+/)
  const text=[row.name,row.keywords,...row.en,...row.te].join(' ').toLowerCase()
  return (!category||category===row.category) &&
    (!onlySaved||saved.has(row.id)) &&
    (!area||row.area==='any'||row.area===['','rural','urban'][area]) &&
    (!support||row.credit===(support===1)) &&
    words.every(word=>text.includes(word))
}
function render(){
  const groups=t(['All schemes','Business','Women’s groups','Farmers','Water','Housing'],['అన్నీ','వ్యాపారం','మహిళా సంఘాలు','రైతులు','తాగునీరు','ఇల్లు'])
  $('categories').replaceChildren(...groups.map((name,i)=>button(name,i===category,()=>{
    category=i;render();$('categories').children[i].focus()
  })))
  $('saved').textContent=t('★ Saved ','★ దాచినవి ')+saved.size
  $('saved').setAttribute('aria-pressed',onlySaved)
  const results=catalog.filter(row=>matches(row,$('search').value,$('area').selectedIndex,$('support').selectedIndex))
  $('total').textContent=results.length+t(results.length===1?' scheme':' schemes',results.length===1?' పథకం':' పథకాలు')
  $('list').replaceChildren(...results.map(card))
  if(!results.length)$('list').textContent=t('No matches. Clear filters or try another search.','పథకాలు కనిపించలేదు. ఫిల్టర్లు తొలగించి మళ్లీ ప్రయత్నించండి.')
}
function card(row){
  const [name,short,type,description,next]=row[t('en','te')]
  const box=node('article',''), top=node('div',''), details=node('details','')
  top.className='line'
  box.id=row.id
  top.append(node('small',type))
  const link=node('a',t('Official information','అధికారిక సమాచారం')+(row.url.endsWith('.pdf')?' (PDF)':'')+' ↗')
  link.href=row.url;link.target='_blank';link.rel='noopener'
  details.append(node('summary',t('How to get started','ఎలా పొందాలి?')),node('p',next),link)
  box.append(top,node('h3',name),node('span',short),node('p',description),details)
  return box
}
$('search').oninput=render
$('language').onclick=()=>{te=!te;labels()}
$('saved').onclick=()=>{onlySaved=!onlySaved;render()}
$('clear').onclick=()=>{
  category=0;onlySaved=false;$('search').value=''
  $('area').selectedIndex=$('support').selectedIndex=0
  render()
}
labels()
