(() => {
 const el=id=>document.getElementById('tt-'+id)
 const cfg=window.PORTFOLIO_CONFIG
 const db=cfg&&window.supabase?.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'tt-public'}})
 const grid=el('grid'), dialog=el('dialog'), preview=dialog.querySelector('.tt-preview')
 // Mount the controls with their script so cached portfolio pages also work.
 if(!grid||!dialog)return
 if(!el('pages'))grid.insertAdjacentHTML('afterend',`<div id="tt-pages" hidden><button id="tt-back" class="tt-refresh" type="button">Previous batch</button><span id="tt-page" role="status"></span><button id="tt-more" class="tt-refresh" type="button">Next batch</button></div>`)
 const style=document.createElement('style')
 style.textContent=`#those-times #tt-grid{max-width:100%;border-radius:9px;overflow:hidden}
#those-times #tt-grid[data-count="1"]{max-width:420px;margin-inline:auto}
#those-times #tt-grid[data-count="2"]{max-width:840px;margin-inline:auto}
#those-times #tt-grid{display:grid;grid-auto-rows:auto;grid-auto-flow:row;grid-template-columns:repeat(var(--groups,1),minmax(0,1fr));gap:4px;margin-inline:auto}
#those-times #tt-grid:is([data-count="1"],[data-count="2"],[data-count="3"],[data-count="4"]){max-width:470px}
#those-times #tt-grid:is([data-count="5"],[data-count="6"],[data-count="7"],[data-count="8"]){max-width:850px}
#those-times .tt-block{display:grid;width:100%;min-width:0;aspect-ratio:1.93;gap:4px}
#those-times #tt-grid[data-count="1"]{max-width:260px}
#those-times #tt-grid[data-count="1"] .tt-block{aspect-ratio:.88}
#those-times #tt-grid[data-count="2"] .tt-block{aspect-ratio:1.5}
#those-times #tt-pages:not([hidden]){display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:10px}
#those-times #tt-pages button:disabled{opacity:.55;cursor:default}
#those-times #tt-info{margin:4px 0 10px;font-size:14px}
@media(max-width:820px){#those-times #tt-grid{grid-template-columns:1fr;gap:3px}#those-times .tt-block{gap:3px;aspect-ratio:2.12}}
@media(min-width:600px) and (max-width:820px){#those-times #tt-grid{max-width:560px}}
#those-times #tt-grid .tt-tile{display:block;position:relative;min-height:0;min-width:0;flex:1 1 0;overflow:hidden;padding:0;border:0!important;border-radius:0!important}
#those-times #tt-grid .tt-tile img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover}
#those-times #tt-grid .tt-tile:focus-visible{outline:3px solid white;outline-offset:-5px}

`
 document.head.append(style)
 let all=[], list=[], tag='', index=0, start=0, generation=0
 const label=row=>[row.caption,row.position,row.company,row.place,row.taken].filter(Boolean).join(' · ')||'Edcar in Riyadh'
 const clear=node=>{
   node.querySelectorAll('img').forEach(img=>URL.revokeObjectURL(img.src))
   node.replaceChildren()
 }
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
 // Each group fills two tracks. Pair landscape shots and keep portraits tall.
 function mix(items){
   for(let i=items.length-1;i>0;i--){
     const j=Math.floor(Math.random()*(i+1))
     ;[items[i],items[j]]=[items[j],items[i]]
   }
   return items
 }
 function plan(items,previous){
   const count=Math.ceil(items.length/4)
   const sizes=Array.from({length:count},(_,i)=>Math.ceil((items.length-i)/count))
   const pairs=sizes.filter(n=>n>=3).length
   // Prefer a wider frame for the seated portrait with room around the face.
   const fit=t=>t.row.caption==='Portrait with a yellow tie' ? 0.98:t.ratio
   const ranked=mix(items.slice()).sort((a,b)=>fit(b)-fit(a))
   const wide=mix(ranked.splice(0,pairs*2)), tall=mix(ranked)
   const groups=sizes.map(n=>{
     const columns=[]
     if(n>=3)columns.push(wide.splice(0,2))
     for(const tile of tall.splice(0,n>=3?n-2:n))columns.push([tile])
     return mix(columns)
   })
   if(items.length>1&&groups[0][0][0].row.id===previous)groups[0].push(groups[0].shift())
   return groups
 }
 let batches=[],batch=0,painting=0
 const random=(a,b)=>a+Math.random()*(b-a)
 function updateControls(){
   el('pages').hidden=batches.length<2
   el('page').textContent='Batch '+(batch+1)+' of '+batches.length
   el('back').disabled=batch===0
   el('more').disabled=batch+1>=batches.length
 }
 function setBatches(){
   batches=[]
   for(const archive of [true,false]){
     const rows=all.filter(r=>r.archive_copy===archive&&(!tag||r.tags.includes(tag)))
     for(let i=0;i<rows.length;i+=12)batches.push(rows.slice(i,i+12))
   }
   batch=0
   updateControls()
 }
 function filters(){
   el('filters').replaceChildren()
   const tags=new Set(['','Saudi Arabia','Riyadh','Office','Corporate Life','Professional Portraits','Travel','Personal Memories','Pandemic 2020',...all.flatMap(r=>r.tags)])
   for(const name of tags){
     const b=document.createElement('button')
     b.className='tt-refresh'
     b.textContent=name?'#'+name:'All'
     b.setAttribute('aria-pressed',String(name===tag))
     b.onclick=()=>{tag=name;setBatches();filters();render();el('filters').querySelector('[aria-pressed=true]').focus()}
     el('filters').append(b)
   }
 }
 async function render(){
   const run=++painting
   const rows=batches[batch]||[]
   const previous=list[0]?.id
   el('shuffle-only').disabled=rows.length<2
   el('info').textContent=rows.length?'Loading photographs…':all.length?'No photographs in this category yet.':'No photos published yet.'
   const tiles=await Promise.all(rows.map(async row=>{
     const img=new Image()
     img.alt=label(row)
     img.dataset.id=row.id
     try{
       const file=row.thumbnail||await readMemory(row,'thumb')
       if(!file.data)throw Error()
       img.src=URL.createObjectURL(file.data)
       await img.decode()
       if(run===painting)row.thumbnail=file
       return {img,row,ratio:img.naturalWidth/img.naturalHeight}
     }catch{
       if(img.src)URL.revokeObjectURL(img.src)
       return null
     }
   }))
   if(run!==painting){
     tiles.forEach(t=>{if(t)URL.revokeObjectURL(t.img.src)})
     return
   }
   const groups=plan(tiles.filter(Boolean),previous)
   const fragment=document.createDocumentFragment()
   list=[]
   groups.forEach(columns=>{
     const block=document.createElement('div')
     block.className='tt-block'
     block.style.gridTemplateColumns=columns.map(col=>{
       const ratio=col.length===2?(col[0].ratio+col[1].ratio)/4:col[0].ratio
       return (Math.max(.62,Math.min(.88,ratio))*random(.9,1.1))+'fr'
     }).join(' ')
     block.style.gridTemplateRows='minmax(0,'+random(.86,1.14)+'fr) minmax(0,1fr)'
     columns.forEach((col,x)=>col.forEach(({img,row},y)=>{
       const i=list.push(row)-1
       const b=document.createElement('button')
       b.type='button'
       b.className='tt-tile'
       b.style.gridColumn=String(x+1)
       b.style.gridRow=col.length===2?String(y+1):'1 / 3'
       const focus=row.caption==='Outside Dar Al Arkan'?76:row.caption==='Portrait in pink'?60:50
       const top=row.caption==='Portrait with a yellow tie'?random(7,14):random(18,31)
       img.style.objectPosition=(focus+random(-4,4))+'% '+top+'%'
       b.setAttribute('aria-label','Open '+label(row))
       b.append(img)
       b.onclick=()=>{show(i);dialog.showModal()}
       block.append(b)
     }))
     fragment.append(block)
   })
   clear(grid)
   grid.dataset.count=String(list.length)
   grid.style.setProperty('--groups',String(groups.length||1))
   grid.append(fragment)
   if(rows.length)el('info').textContent=list.length+' '+(list.length===1?'photograph':'photographs')+(rows.length===list.length?'':' · Some photos failed to load. Refresh memories to retry.')
   el('shuffle-only').disabled=list.length<2
   for(const row of all)if(!rows.includes(row))delete row.thumbnail
 }
 async function fetchRows(archive){
   const rows=[]
   for(let i=0;;i+=500){
     const {data,error}=await db.from('riyadh_memories').select('id,archive_copy,caption,tags,taken,place,company,position').eq('published',true).eq('solo_reviewed',true).eq('archive_copy',archive).order('created_at',{ascending:false}).order('id').range(i,i+499)
     if(error)throw error
     rows.push(...data)
     if(data.length<500)break
   }
   return rows.map(r=>({...r,tags:r.tags.map(category).filter(Boolean)}))
 }
 async function refresh(){
   const run=++generation
   const initial=!all.length
   try{
     const originals=await fetchRows(true)
     if(run!==generation)return
     if(initial&&originals.length){
       all=originals
       setBatches();filters();await render()
     }
     const imports=await fetchRows(false)
     if(run!==generation)return
     all=originals.concat(imports)
     if(!all.some(r=>r.tags.includes(tag)))tag=''
     setBatches();filters()
     if(!initial||!originals.length||!list.length)await render()
   }catch{
     if(run===generation)el('info').textContent=list.length?'Showing available photos. Refresh memories to retry.':'Gallery unavailable. Select Refresh memories to retry.'
   }
 }
 el('back').onclick=()=>{if(batch>0){batch--;updateControls();render()}}
 el('more').onclick=()=>{if(batch+1<batches.length){batch++;updateControls();render()}}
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