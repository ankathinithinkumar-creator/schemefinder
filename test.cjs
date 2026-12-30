const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
class Element{
  children=[];value='';selectedIndex=-1
  setAttribute(k,v){this[k]=v}
  focus(){}
  append(...kids){this.children.push(...kids)}
  replaceChildren(...kids){this.children=kids}
  querySelector(tag){return tag==='details'?this.children[4]:this.children[0].children[1]}
}
const dom={}
for(const [,id] of fs.readFileSync('index.html','utf8').matchAll(/id="(.*?)"/g))dom[id]=new Element()
const document={createElement:()=>new Element(),documentElement:{},getElementById:id=>dom[id]||dom.list.children.find(e=>e.id===id)}
const localStorage={getItem(){return this.data},setItem(k,v){this.data=v}}
vm.runInNewContext(['data.js','app.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n'),{document,localStorage})
const count=n=>assert.equal(dom.list.children.length,n)
count(9)
for(const [word,n] of [['DWCRA',1],['రైతు',2],['MSME',4],['xyz',0],['Mudra',1]]){
 dom.search.value=word;dom.search.oninput();count(n)
}
assert.equal(dom.list.children[0].querySelector('button'),undefined)
dom.clear.onclick()
dom.language.onclick();assert.equal(document.documentElement.lang,'te');count(1)
dom.clear.onclick();dom.categories.children[3].onclick();count(2)
dom.support.selectedIndex=1;dom.support.onchange();count(1)
dom.clear.onclick();dom.area.selectedIndex=2;dom.area.onchange();count(7)
console.log('Directory tests passed')
