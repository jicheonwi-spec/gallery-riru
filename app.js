const $ = s => document.querySelector(s)
const icons = {
  search:'M17 17l5 5 M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0',
  heart:'M12 21 3.5 12.5C-2 6 6 0 12 6c6-6 14 0 8.5 6.5Z',
  link:'M10 14l4-4 M8 10l-3 3a4.25 4.25 0 1 0 6 6l3-3 M10 8l3-3a4.25 4.25 0 1 1 6 6l-3 3',
  reset:'M3 4v6h6 M4 9a8.5 8.5 0 1 1 0 7',
  sort:'M3 6h12M3 12h9M3 18h6M18 5v15m-4-4 4 4 4-4',
  close:'M5 5l14 14M19 5 5 19',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7'
}
for(const n of [2,3]){
  let path='', size=24/n-4
  for(let i=0;i<n*n;i++) path+='M'+(2+i%n*24/n)+' '+(2+Math.floor(i/n)*24/n)+'h'+size+'v'+size+'h-'+size+'Z'
  icons[n===2?'large':'small']=path
}
function draw(root){
  root.querySelectorAll('[data-icon]').forEach(el=>{
    const key=el.dataset.icon
    el.innerHTML='<svg aria-hidden="true" class="'+key+'" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[key]+'"/></svg>'
  })
}
draw(document)
draw($('#card').content)
const names='기본대화|살짝웃음|활짝웃음|화남|짜증|놀람|슬픔|의심|고민|어이없음|부끄럼|수줍은미소|설렘|질투|메롱|새침|유혹|사랑에 빠짐|감동|공포'.split('|')
const filters=[...document.querySelectorAll('select')]
const search=$('input[type=search]'), grid=$('#grid'), modal=$('dialog')
const collator=new Intl.Collator('ko',{numeric:true})
const url=path=>new URL(path.split('/').map(encodeURIComponent).join('/'),document.baseURI).href
function parse([path,thumb,w,h]){
  const [,world,char,outfit,file]=path.split('/')
  const num=file.replace(/\.[^.]+$/,'')
  const title=names[Number(num)-1] || num
  const info=world+' / 캐릭터 '+char+' / 의상 '+outfit
  return {path,src:url(path),thumb:url(thumb),w,h,num,title,info,keys:[world,char,outfit,num]}
}
let data=[],results=[],reverse=false,onlySaved=false,current=0,timer
let favorites=new Set()
try{favorites=new Set(JSON.parse(localStorage.getItem('riru.gallery.favs')||'[]'))}catch{}
function toast(msg){
  const el=$('#notice')
  el.textContent=msg
  el.showPopover()
  clearTimeout(timer)
  timer=setTimeout(()=>el.hidePopover(),1800)
}
async function copy(item){
  try{
    await navigator.clipboard.writeText(item.src)
    toast('원본 링크를 복사했습니다')
  }catch{
    show(results.indexOf(item))
    $('#url').select()
    toast('선택된 주소를 복사하세요')
  }
}
function card(item,index){
  const el=$('#card').content.firstElementChild.cloneNode(true)
  const find=s=>el.querySelector(s)
  const label=item.num+' '+item.title+' · '+item.info
  find('img').src=item.thumb
  find('img').alt=label
  find('.preview').onclick=()=>show(index)
  find('b').textContent=item.num.padStart(2,'0')
  find('.name span').textContent=item.title
  find('small').textContent=item.info
  find('small').title=item.info
  const fav=find('.favorite')
  fav.setAttribute('aria-label',label+' 즐겨찾기')
  fav.setAttribute('aria-pressed',favorites.has(item.path))
  fav.onclick=()=>{
    if(favorites.has(item.path)) favorites.delete(item.path)
    else favorites.add(item.path)
    try{localStorage.setItem('riru.gallery.favs',JSON.stringify([...favorites]))}catch{toast('이 창에서만 즐겨찾기가 유지됩니다')}
    fav.setAttribute('aria-pressed',favorites.has(item.path))
    if(onlySaved) render()
  }
  find('.copy').setAttribute('aria-label',label+' 원본 링크 복사')
  find('.copy').onclick=()=>copy(item)
  return el
}
const normalize=s=>s.toLowerCase().replace(/\s/g,'')
function render(){
  let list=data
  filters.forEach((select,i)=>{
    const old=select.value
    const values=[...new Set(list.map(x=>x.keys[i]))].sort(collator.compare)
    select.replaceChildren(new Option(['전체 세계관','전체 캐릭터','전체 의상','전체 상황'][i],''))
    for(const v of values){
      const text=[v,'캐릭터 '+v,'의상 '+v,names[+v-1]?v+' · '+names[+v-1]:v][i]
      select.add(new Option(text,v))
    }
    if(values.includes(old)){
      select.value=old
      list=list.filter(x=>x.keys[i]===old)
    }
  })
  const q=normalize(search.value)
  results=list.filter(x=>(!onlySaved||favorites.has(x.path))&&normalize(x.info+x.path+x.title).includes(q))
  results.sort((a,b)=>(reverse?-1:1)*collator.compare(a.num,b.num)||collator.compare(a.path,b.path))
  $('h1').textContent=onlySaved?'즐겨찾기':q||filters.some(x=>x.value)?'검색 결과':'전체 이미지'
  $('#count').textContent=results.length
  $('#empty').hidden=!!results.length
  $('#empty').textContent=onlySaved&&!favorites.size?'이미지의 하트를 눌러 즐겨찾기에 추가하세요.':'조건에 맞는 이미지가 없습니다.'
  grid.replaceChildren(...results.map(card))
}
function show(i){
  current=(i+results.length)%results.length
  const x=results[current]
  $('.stage img').src=x.src
  $('.stage img').alt=x.title
  $('h2').textContent=x.num+' · '+x.title
  $('.details small').textContent=x.info+(x.w?' · '+x.w+' × '+x.h:'')
  $('.details a').href=$('#url').value=x.src
  $('#copy').onclick=()=>copy(x)
  $('#prev').hidden=$('#next').hidden=results.length===1
  if(!modal.open)modal.showModal()
}
$('#url').onclick=e=>e.target.select()
$('#prev').onclick=()=>show(current-1)
$('#next').onclick=()=>show(current+1)
$('#close').onclick=()=>modal.close()
modal.onkeydown=e=>{
  if(e.target.id==='url')return
  if(e.key==='ArrowLeft')show(current-1)
  if(e.key==='ArrowRight')show(current+1)
}
filters.forEach((el,i)=>el.onchange=()=>{
  filters.slice(i+1).forEach(s=>s.value='')
  render()
})
search.oninput=render
$('#saved').onclick=()=>{
  onlySaved=!onlySaved
  $('#saved').setAttribute('aria-pressed',onlySaved)
  render()
}
$('#reset').onclick=()=>{
  filters.forEach(s=>s.value='')
  search.value=''
  onlySaved=false
  $('#saved').setAttribute('aria-pressed',false)
  render()
}
$('#sort').onclick=()=>{
  reverse=!reverse
  $('#sort span').textContent=reverse?'역순':'번호순'
  render()
}
const modes=document.querySelectorAll('.modes button')
modes.forEach((button,i)=>button.onclick=()=>{
  grid.classList.toggle('dense',i===1)
  modes.forEach(b=>b.setAttribute('aria-pressed',b===button))
})
fetch('gallery.json').then(r=>r.json()).then(rows=>{
  data=rows.map(parse)
  // Keep favorites saved before the character and outfit folders were renamed.
  for(const item of data){
    const oldPath=item.path.replace('photo/simdaeun/c1/d1/','photo/simdaeun/1/1/')
    if(oldPath!==item.path && favorites.delete(oldPath)) favorites.add(item.path)
  }
  render()
}).catch(()=>$('#empty').textContent='이미지 목록을 불러오지 못했습니다. 새로고침해 주세요.')
