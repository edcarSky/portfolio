(() => {
 const el=id=>document.getElementById('tt-'+id)
 const cfg=window.PORTFOLIO_CONFIG
 const db=cfg&&window.supabase?.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'tt-public'}})
 const grid=el('grid'), dialog=el('dialog'), preview=dialog.querySelector('.tt-preview')
 let all=[], list=[], tag='', index=0, start=0, generation=0
 const label=row=>[row.caption,row.position,row.company,row.place,row.taken].filter(Boolean).join(' · ')||'Edcar in Riyadh'
 const clear=node=>{
   node.querySelectorAll('img').forEach(img=>URL.revokeObjectURL(img.src))
   node.replaceChildren()
 }
 const queue=new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(!entry.isIntersecting)return
   queue.unobserve(entry.target)
   load(entry.target,'thumb')
 }),{rootMargin:'240px'})
 async function readMemory(row,size){
   if(!row.archive_copy)return db.storage.from('riyadh-memories').download(row.id+'/'+size+'.webp')
   try{
     const {data,error}=await db.from('riyadh_archive').select('webp').eq('id',row.id).single()
     if(error)throw error
     const bytes=Uint8Array.from(atob(data.webp),ch=>ch.charCodeAt(0))
     return {data:new Blob([bytes],{type:'image/webp'}),error:null}
   }catch(error){return {data:null,error}}
 }
 async function load(img,size){
   const {data,error}=await readMemory(img.memory,size)
   if(!img.isConnected)return
   if(error){img.replaceWith('Photo unavailable. Refresh memories.');return}
   img.src=URL.createObjectURL(data)
 }
 function show(i){
   index=(i+list.length)%list.length
   const row=list[index]
   el('caption').textContent=label(row)
   el('count').textContent=(index+1)+' / '+list.length
   clear(preview)
   const img=new Image()
   img.alt=label(row)
   img.memory=row
   img.dataset.id=row.id
   if(row.caption==='Outside Dar Al Arkan')img.dataset.scene='entrance'
   img.onclick=()=>img.classList.toggle('zoom')
   preview.append(img)
   load(img,'photo')
 }
 function category(raw){
   const key=String(raw).trim().replace(/^#+/,'').replace(/\s+/g,' ').trim()
   const alias={'ksa':'Saudi Arabia','saudiarabia':'Saudi Arabia','saudi arabia':'Saudi Arabia','riyadh':'Riyadh','office':'Office','travel':'Travel','corporate life':'Corporate Life','professional portraits':'Professional Portraits','personal memories':'Personal Memories','pandemic2020':'Pandemic 2020','pandemic 2020':'Pandemic 2020'}
   return alias[key.toLowerCase()]||key
 }
 // Divide every selection into complete rows. Keep the same DOM order for
 // keyboard access, swipes and Previous / Next in the viewer.
 const mobile=matchMedia('(max-width:599px)')
 const tablet=matchMedia('(max-width:959px)')
 function arrange(){
   const tiles=Array.from(grid.querySelectorAll('.tt-tile'))
   const total=tiles.length
   if(!total)return
   const perRow=mobile.matches?2:tablet.matches?3:4
   const rows=Math.max(1,Math.round(total/perRow))
   const fragment=document.createDocumentFragment()
   const active=grid.contains(document.activeElement)?document.activeElement:null
   for(let n=0;n<rows;n++){
     const start=Math.round(n*total/rows),end=Math.round((n+1)*total/rows)
     const line=document.createElement('div')
     line.className='tt-line'
     line.style.aspectRatio=String((end-start)*(0.96+Math.random()*.14))
     line.append(...tiles.slice(start,end))
     fragment.append(line)
   }
   grid.dataset.count=String(total)
   grid.replaceChildren(fragment)
   active?.focus({preventScroll:true})
 }
 for(const query of [mobile,tablet])query.addEventListener('change',arrange)
 function render(){
   queue.disconnect()
   clear(grid)
   const previous=list[0]?.id
   list=all.filter(r=>!tag||r.tags.includes(tag))
   for(let i=list.length-1;i>0;i--){
     const j=Math.floor(Math.random()*(i+1))
     ;[list[i],list[j]]=[list[j],list[i]]
   }
   if(list.length>1&&list[0].id===previous)list.push(list.shift())
   el('filters').replaceChildren()
   const tags=new Set(['','Saudi Arabia','Riyadh','Office','Corporate Life','Professional Portraits','Travel','Personal Memories','Pandemic 2020',...all.flatMap(r=>r.tags)])
   for(const name of tags){
     const b=document.createElement('button')
     b.className='tt-refresh'
     b.textContent=name?'#'+name:'All'
     b.setAttribute('aria-pressed',String(name===tag))
     b.onclick=()=>{tag=name;render();el('filters').querySelector('[aria-pressed=true]').focus()}
     el('filters').append(b)
   }
   el('info').textContent=list.length?list.length+' '+(list.length===1?'photograph':'photographs'):all.length?'No photographs in this category yet.':'No photos published yet.'
   el('shuffle-only').disabled=list.length<2
   list.forEach((row,i)=>{
     const b=document.createElement('button'),img=new Image()
     b.className='tt-tile'
     const weight=0.91+Math.random()*.18
     b.style.flexGrow=String(weight)
     img.onload=()=>{
       const ratio=img.naturalWidth/img.naturalHeight
       b.style.flexGrow=String(weight*Math.min(1.32,Math.max(.78,ratio)))
     }
     const x=row.caption==='Outside Dar Al Arkan'?76:row.caption==='Portrait in pink'?60:50
     img.style.objectPosition=(x+Math.random()*6-3)+'% '+(20+Math.random()*10)+'%'
     b.setAttribute('aria-label','Open '+label(row))
     img.memory=row
   img.dataset.id=row.id
   if(row.caption==='Outside Dar Al Arkan')img.dataset.scene='entrance'
     img.alt=label(row)
     b.append(img)
     b.onclick=()=>{show(i);dialog.showModal()}
     grid.append(b)
     queue.observe(img)
   })
   arrange()
 }
 async function refresh(){
   const run=++generation
   try{
     const rows=[]
     for(let i=0;;i+=500){
       const {data,error}=await db.from('riyadh_memories').select('id,archive_copy,caption,tags,taken,place,company,position').eq('published',true).order('id').range(i,i+499)
       if(error)throw error
       rows.push(...data)
       if(data.length<500)break
     }
     if(run!==generation)return
     all=rows.map(r=>({...r,tags:r.tags.map(category).filter(Boolean)}))
     if(!all.some(r=>r.tags.includes(tag)))tag=''
     render()
   }catch{el('info').textContent='Gallery unavailable. Select Refresh memories to retry.'}
 }
 el('shuffle').onclick=refresh
 el('shuffle-only').onclick=render
 el('close').onclick=()=>dialog.close()
 dialog.onclose=()=>clear(preview)
 el('prev').onclick=()=>show(index-1)
 el('next').onclick=()=>show(index+1)
 dialog.onkeydown=e=>{
   if(e.key==='ArrowLeft')show(index-1)
   if(e.key==='ArrowRight')show(index+1)
 }
 preview.ontouchstart=e=>start=e.touches[0].clientX
 preview.ontouchend=e=>{
   const dx=e.changedTouches[0].clientX-start
   if(Math.abs(dx)>55&&!preview.querySelector('.zoom'))show(index-Math.sign(dx))
 }
 el('zoom').onclick=()=>preview.querySelector('img')?.click()
 refresh()
})()