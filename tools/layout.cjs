require('./browser-harness.cjs')(async({evaluate:e,send})=>{
for(let id of ['title','prologue']){
if(id==='prologue')await e("document.querySelector('#forest-quest-start').click()");
console.log(await e(`Array.from(document.querySelectorAll('#${id}>*,#hero-creation>*,.hero-identity>*')).map(x=>[x.tagName,x.id,x.className,x.offsetHeight,x.textContent.trim().slice(0,25)].join(' ')).join('\\n')`))
}
});
