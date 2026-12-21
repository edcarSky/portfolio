(() => {
 const el=id=>document.getElementById('tt-'+id)
 const ownerView=document.getElementById('tt-private')
 const cfg=window.PORTFOLIO_CONFIG
 const db=cfg&&window.supabase?.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'tt-public'}})
 const grid=el('grid'), dialog=el('dialog'), preview=dialog.querySelector('.tt-preview')
 // Mount the controls with their script so cached portfolio pages also work.
 if(!grid||!dialog)return
 if(!el('pages'))grid.insertAdjacentHTML('afterend',`<div id="tt-pages" hidden><button id="tt-back" class="tt-refresh" type="button" aria-label="Previous batch"><span aria-hidden="true">‹</span> Back</button><span id="tt-page" role="status"></span><button id="tt-more" class="tt-refresh" type="button" aria-label="Next batch">Next <span aria-hidden="true">›</span></button></div>`)
 // Provide a second, explicit entry point to the existing public album.
 if(!ownerView&&!el('open-full-album')){
   const a=document.createElement('a')
   a.id='tt-open-full-album'
   a.href='those-times-album-preview.html'
   a.textContent='To see full gallery, click here.'
   a.setAttribute('aria-haspopup','dialog')
   a.addEventListener('click',e=>{
     if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
     e.preventDefault();openSecondaryAlbum(a)
   })
   el('pages').classList.add('tt-public-pagination')
   el('pages').append(a)
 }
 // Keep batch rails beside the gallery without covering any photo tiles.
 const railFrame=document.createElement('div')
 railFrame.id='tt-gallery-rail-frame'
 const railButton=(direction,label,arrow)=>{
   const button=document.createElement('button')
   button.type='button'
   button.className='tt-edge-nav tt-edge-'+direction
   button.id='tt-edge-'+direction
   button.setAttribute('aria-label',label)
   button.setAttribute('aria-controls','tt-grid')
   button.title=label
   button.disabled=true
   const icon=document.createElement('span')
   icon.setAttribute('aria-hidden','true')
   icon.textContent=arrow
   button.append(icon)
   return button
 }
 const railBack=railButton('back','Previous photo batch','‹')
 const railNext=railButton('next','Next photo batch','›')
 grid.before(railFrame)
 railFrame.append(railBack,grid,railNext)
 if(!ownerView)railFrame.after(el('info'),el('filters'))
 const style=document.createElement('style')
 style.textContent=`#those-times #tt-gallery-rail-frame{min-width:0;display:grid;grid-template-columns:minmax(0,1fr);align-items:stretch}
#those-times #tt-gallery-rail-frame.tt-paged{--tt-rail:44px;display:grid;grid-template-columns:var(--tt-rail) minmax(0,1fr) var(--tt-rail);margin-inline:-12px}
#those-times #tt-gallery-rail-frame #tt-grid{width:100%;min-width:0}
html body #those-times #tt-gallery-rail-frame .tt-edge-nav{display:none!important}
html body #those-times #tt-gallery-rail-frame.tt-paged .tt-edge-nav{display:flex!important;align-items:center!important;justify-content:center!important;align-self:stretch!important;min-height:44px;min-width:44px;width:100%;margin:0!important;padding:0!important;border:1px solid transparent!important;border-radius:12px!important;background:transparent!important;color:#17354b!important;-webkit-text-fill-color:#17354b!important;box-shadow:none!important;opacity:1!important;cursor:pointer;touch-action:manipulation;transition:background .2s,box-shadow .2s,border-color .2s}
html body #those-times #tt-gallery-rail-frame .tt-edge-nav span{display:grid;place-items:center;width:100%;font:600 35px/1 system-ui,sans-serif;opacity:0;transition:opacity .2s;pointer-events:none}
html body #those-times #tt-gallery-rail-frame.tt-paged .tt-edge-nav:not(:disabled):is(:hover,:focus-visible,:active){background:rgba(255,255,255,.69)!important;border-color:rgba(79,108,129,.30)!important;box-shadow:0 5px 20px rgba(27,57,80,.22)!important}
html body #those-times #tt-gallery-rail-frame .tt-edge-nav:not(:disabled):is(:hover,:focus-visible,:active) span{opacity:1}
html body #those-times #tt-gallery-rail-frame .tt-edge-nav:disabled{visibility:hidden;pointer-events:none;cursor:default}
html body #those-times #tt-gallery-rail-frame .tt-edge-nav:focus-visible{outline:2px solid #315d79!important;outline-offset:-3px}
@media(min-width:1320px){#those-times #tt-gallery-rail-frame.tt-paged{--tt-rail:clamp(44px,calc((100vw - 1180px)/2 - 22px),88px);margin-inline:calc(-1 * var(--tt-rail))}}
@media(max-width:767px){#those-times #tt-gallery-rail-frame.tt-paged{margin-inline:-12px;--tt-rail:44px}}
@media(hover:none),(pointer:coarse){html body #those-times #tt-gallery-rail-frame .tt-edge-nav:not(:disabled) span{opacity:.65}html body #those-times #tt-gallery-rail-frame .tt-edge-nav:not(:disabled):active span{opacity:1}}
@media(prefers-reduced-motion:reduce){html body #those-times #tt-gallery-rail-frame .tt-edge-nav,html body #those-times #tt-gallery-rail-frame .tt-edge-nav span{transition:none}}
#those-times #tt-grid{max-width:100%;border-radius:9px;overflow:hidden}
#those-times #tt-grid[data-count="1"]{max-width:420px;margin-inline:auto}
#those-times #tt-grid[data-count="2"]{max-width:840px;margin-inline:auto}
#those-times #tt-grid{display:grid;grid-auto-rows:auto;grid-auto-flow:row;grid-template-columns:repeat(var(--groups,1),minmax(0,1fr));gap:4px;margin-inline:auto}
#those-times #tt-grid:is([data-count="1"],[data-count="2"],[data-count="3"],[data-count="4"]){max-width:470px}
#those-times #tt-grid:is([data-count="5"],[data-count="6"],[data-count="7"],[data-count="8"]){max-width:850px}
#those-times .tt-block{display:grid;width:100%;min-width:0;aspect-ratio:1.93;gap:4px}
#those-times #tt-grid[data-count="1"]{max-width:260px}
#those-times #tt-grid[data-count="1"] .tt-block{aspect-ratio:.88}
#those-times #tt-grid[data-count="2"] .tt-block{aspect-ratio:1.5}
#those-times #tt-pages:not([hidden]){display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:8px;margin-top:10px;max-width:360px;width:100%;box-sizing:border-box}
html body #those-times #tt-pages button.tt-refresh{display:flex;align-items:center;justify-content:center;gap:6px;min-width:0;min-height:44px;padding:6px 10px!important;border:1px solid #b8c7d3!important;border-radius:8px!important;font:500 13px/1.2 system-ui,sans-serif!important;white-space:nowrap;box-shadow:none!important}
#those-times #tt-pages button span{font-size:20px;line-height:1}
#those-times #tt-page{white-space:nowrap;text-align:center;font:500 12px/1.3 system-ui,sans-serif;font-variant-numeric:tabular-nums}
@media(max-width:767px){#those-times #tt-pages:not([hidden]){max-width:320px;width:100%;margin:12px auto 24px;gap:6px}html body #those-times #tt-pages button.tt-refresh{padding:6px 5px!important}#those-times #tt-page{font-size:11px}#those-times .tt-grid{min-width:0}}
#those-times #tt-pages.tt-public-pagination:not([hidden]){max-width:680px;grid-template-columns:minmax(0,136px) auto minmax(0,136px) minmax(0,1fr);width:100%;column-gap:8px}
html body #those-times #tt-open-full-album{display:inline-flex!important;align-items:center;justify-self:start;margin-left:8px;min-height:44px;color:#184d75!important;-webkit-text-fill-color:#184d75!important;background:transparent!important;border:0!important;font:600 13px/1.35 system-ui,sans-serif!important;text-decoration:underline!important;text-underline-offset:3px;text-wrap:balance}
html body #those-times #tt-open-full-album:hover{color:#0f3556!important;-webkit-text-fill-color:#0f3556!important;text-decoration-thickness:2px!important}
html body #those-times #tt-open-full-album:focus-visible{outline:2px solid #315d79;outline-offset:3px;border-radius:3px}
@media(max-width:767px){#those-times #tt-pages.tt-public-pagination:not([hidden]){max-width:360px;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:6px}html body #those-times #tt-open-full-album{grid-column:1/-1;justify-self:center;margin:0;text-align:center;min-height:44px}}
#those-times #tt-pages button:disabled{opacity:.55;cursor:default}
#those-times #tt-years{display:grid;grid-template-columns:repeat(16,minmax(0,1fr));gap:4px;flex:0 0 100%;min-width:0;margin:4px 0 0}
html body #those-times #tt-filters #tt-years button.tt-refresh{padding:6px 0!important;border-radius:6px!important;min-height:34px;font-variant-numeric:tabular-nums!important}
#those-times #tt-grid[aria-busy=true]{pointer-events:none;opacity:.55}
@media(max-width:960px){#those-times #tt-years{grid-template-columns:repeat(8,minmax(0,1fr))}}
@media(max-width:460px){#those-times #tt-years{grid-template-columns:repeat(4,minmax(0,1fr))}}
#those-times #tt-info{margin:4px 0 10px;font-size:14px}
@media(max-width:820px){#those-times #tt-grid{grid-template-columns:1fr;gap:3px}#those-times .tt-block{gap:3px;aspect-ratio:2.12}}
@media(min-width:600px) and (max-width:820px){#those-times #tt-grid{max-width:560px}}
#those-times #tt-grid .tt-tile{display:block;position:relative;min-height:0;min-width:0;flex:1 1 0;overflow:hidden;padding:0;border:0!important;border-radius:0!important}
#those-times #tt-grid .tt-tile img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover}
#those-times #tt-grid .tt-tile:focus-visible{outline:3px solid white;outline-offset:-5px}

`
 document.head.append(style)
 // Public All is the only entrance to the independent editorial album.
 // The existing inline gallery and its individual filters remain in place.
 let albumHost,albumFrame,albumTrigger,previousOverflow=''
 function openSecondaryAlbum(trigger){
   if(ownerView||albumHost?.open)return
   albumTrigger=trigger||el('filters')?.querySelector('[data-secondary-album]')
   if(!albumHost){
     const css=document.createElement('style')
     css.textContent=`html body #tt-secondary-album{position:fixed!important;inset:0!important;margin:auto!important;padding:0!important;width:min(1360px,calc(100vw - 52px))!important;height:min(880px,calc(100dvh - 48px))!important;max-width:none!important;max-height:none!important;border:1px solid #ffffffbb!important;border-radius:23px!important;background:#f4f8fc!important;box-shadow:0 30px 100px #0c182d66!important;overflow:hidden!important;box-sizing:border-box!important}
html body #tt-secondary-album:not([open]){display:none!important}
html body #tt-secondary-album[open]{display:block!important;animation:tt-secondary-in .4s cubic-bezier(.16,1,.3,1)}
html body #tt-secondary-album::backdrop{background:rgba(15,36,59,.57)!important;backdrop-filter:blur(14px) saturate(.72)!important}
html body #tt-secondary-album iframe{display:block!important;width:100%!important;height:100%!important;max-width:none!important;border:0!important;margin:0!important}
@keyframes tt-secondary-in{from{opacity:0;transform:translateY(16px) scale(.975)}to{opacity:1;transform:none}}
@media(max-width:900px){html body #tt-secondary-album{width:calc(100vw - 32px)!important;height:calc(100dvh - 32px)!important;border-radius:17px!important}}
@media(max-width:620px){html body #tt-secondary-album{width:100vw!important;height:100dvh!important;border:0!important;border-radius:0!important}}
@media(prefers-reduced-motion:reduce){html body #tt-secondary-album[open]{animation:none}}`
     document.head.append(css)
     albumHost=document.createElement('dialog')
     albumHost.id='tt-secondary-album'
     albumHost.setAttribute('aria-label','Those Times photo album')
     albumFrame=document.createElement('iframe')
     albumFrame.title='Those Times interactive photo album'
     albumHost.append(albumFrame)
     document.body.append(albumHost)
     albumHost.addEventListener('click',e=>{if(e.target===albumHost)albumHost.close()})
     albumHost.addEventListener('close',()=>{
       albumFrame.removeAttribute('src')
       document.body.style.overflow=previousOverflow;
       (albumTrigger?.isConnected?albumTrigger:el('filters')?.querySelector('[data-secondary-album]'))?.focus({preventScroll:true})
     })
     window.addEventListener('message',e=>{
       if(e.origin!==location.origin||e.source!==albumFrame.contentWindow||!albumHost.open)return
       if(e.data?.type==='edcarsky-album-edited')void refresh()
       else if(e.data?.type==='edcarsky-album-close')albumHost.close()
       else if(e.data?.type==='edcarsky-album-upload')el('add-photo')?.click()
     })
   }
   previousOverflow=document.body.style.overflow
   document.body.style.overflow='hidden'
   albumHost.showModal()
   albumFrame.src='those-times-album-preview.html?embed=1&v=20261221-details'
 }

 let all=[], list=[], tag='', index=0, start=0, generation=0
 const label=row=>[row.privateBlob?'Private Google Photos preview':'',row.caption,row.position,row.company,row.place,row.taken].filter(Boolean).join(' · ')||'Edcar in Riyadh'
 const clear=node=>{
   node.querySelectorAll('img').forEach(img=>URL.revokeObjectURL(img.src))
   node.replaceChildren()
 }
 async function readMemory(row,size){
   if(row.privateBlob)return {data:row.privateBlob,error:null}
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
 const actions=!ownerView&&window.PhotoDetails?.bind(window.portfolioSupabaseClient,dialog.querySelector('.tt-controls'),el('full-gallery'),
   ()=>el('add-photo').click(),item=>{
     if(dialog.open&&list[index]===item)show(index)
     filters()
     for(const img of grid.querySelectorAll('img'))if(img.dataset.id===item.id){
       img.alt=label(item);img.parentElement.setAttribute('aria-label','Open '+img.alt)
     }
     if(tag&&!(years.includes(tag)?match(item,tag):item.tags.includes(tag))){
       const repaint=()=>{setBatches();render()}
       if(dialog.open)dialog.addEventListener('close',repaint,{once:true});else repaint()
     }
   })
 function show(i){
   index=(i+list.length)%list.length
   const row=list[index]
   if(actions)actions(row)
   el('caption').textContent=(fallback?'Other Riyadh memories · ':'')+label(row)
   el('count').textContent=(index+1)+' / '+list.length
   clear(preview)
   const img=new Image()
   img.alt=label(row)
   img.memory=row
   img.dataset.id=row.id
   if(row.caption==='Outside Dar Al Arkan')img.dataset.scene='entrance'
   img.onclick=e=>{
     // The contain box includes empty margins beside portrait photographs.
     if(e.detail&&!img.classList.contains('zoom')&&img.naturalWidth){
       const box=img.getBoundingClientRect()
       const scale=Math.min(box.width/img.naturalWidth,box.height/img.naturalHeight)
       if(Math.abs(e.clientX-box.left-box.width/2)>img.naturalWidth*scale/2||
          Math.abs(e.clientY-box.top-box.height/2)>img.naturalHeight*scale/2){
         dialog.close()
         return
       }
     }
     img.classList.toggle('zoom')
   }
   preview.append(img)
   if(row.photo)img.src=row.photo
   else if(row.archive_copy&&row.thumbnail?.data)img.src=URL.createObjectURL(row.thumbnail.data)
   else load(img,'photo')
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
   el('pages').hidden=!batches.length
   el('page').textContent=batches.length?'Batch '+(batch+1)+' of '+batches.length:'No matching photos'
   el('back').disabled=batch===0
   el('more').disabled=batch+1>=batches.length
   railFrame.classList.toggle('tt-paged',batches.length>1)
   railBack.disabled=el('back').disabled
   railNext.disabled=el('more').disabled
 }
 const years=Array.from({length:16},(_,i)=>String(2005+i))
 const yearOf=r=>String(r.taken||'').match(/\b(?:200[5-9]|201\d|2020)\b/)?.[0]||''
 const storageKey='tt-opening-ids-v1'
 let prior=[]
 try{
   const saved=JSON.parse(localStorage.getItem(storageKey)||'[]')
   if(Array.isArray(saved))prior=saved.slice(0,12)
 }catch{}
 const {farewell,memories,normalize,match,undated}=window.ThoseTimesCatalog
 const requested=location.hash.toLowerCase()==="#medivisafarewell"?farewell:new URLSearchParams(location.search).get('memory')||''
 if(requested)tag=requested
 let fallback=false,filtered=!!ownerView||!!tag
 let latestIds=new Set()
 function setBatches(){
   const rows=all.filter(r=>!tag||(years.includes(tag)||tag===undated?match(r,tag):r.tags.includes(tag)))
   const recent=new Set(list.length?list.map(r=>r.id):prior)
   const rotated=items=>mix(items).sort((a,b)=>Number(recent.has(a.id))-Number(recent.has(b.id)))
   fallback=false
   let ordered
   // Rotate across the entire eligible collection on every visit or refresh.
   ordered=rotated(rows.slice())
   if(latestIds.size){
     ordered.sort((a,b)=>Number(latestIds.has(b.id))-Number(latestIds.has(a.id)))
     latestIds.clear()
   }
   batches=[]
   for(let i=0;i<ordered.length;i+=12)batches.push(ordered.slice(i,i+12))
   batch=0
   updateControls()
 }
 function filters(){
   const root=el('filters')
   root.replaceChildren()
   if(el('farewell'))el('farewell').hidden=tag!==farewell
   const tags=new Set(['',farewell,undated,...all.flatMap(r=>r.tags).filter(v=>!years.includes(v))])
   const dates=document.createElement('div')
   dates.id='tt-years'
   dates.setAttribute('role','group')
   dates.setAttribute('aria-label','Filter by year')
   for(const name of [...tags,...years]){
     if(!ownerView&&name===undated)continue
     const b=document.createElement('button')
     b.type='button'
     b.className='tt-refresh'
     b.textContent=years.includes(name)||name===undated?name:name?'#'+name:'All'
     if(years.includes(name)||name===undated){
       const count=all.filter(r=>match(r,name)).length
       b.title=name+' · '+count+' photos'
       b.setAttribute('aria-description',b.title)
     }
     b.setAttribute('aria-pressed',String(name===tag))
     if(!ownerView&&!name){
       b.dataset.secondaryAlbum=''
       b.setAttribute('aria-haspopup','dialog')
       b.title='Open the full photo album'
     }
     b.onclick=()=>{
       if(!ownerView&&!name){
         // Preserve the existing All filter/reset behavior, but do not reshuffle
         // an already-unfiltered inline gallery merely for opening the popup.
         if(tag){
           tag='';filtered=true
           const url=new URL(location.href)
           url.searchParams.delete('memory');url.hash='those-times'
           history.replaceState(null,'',url)
           setBatches();filters();render()
         }
         openSecondaryAlbum()
         return
       }
       filtered=true
       tag=name
       if(!ownerView){
         const url=new URL(location.href)
         if(name&&name!==farewell)url.searchParams.set('memory',name)
         else url.searchParams.delete('memory')
         url.hash=name===farewell?'MedivisaFarewell':'those-times'
         history.replaceState(null,'',url)
       }
       root.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))
       setBatches();filters();el('filters').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});return render()
     }
     ;(years.includes(name)?dates:root).append(b)
   }
   if(ownerView)root.append(dates);else root.prepend(dates)
 }
 async function render(){
   const run=++painting
   const rows=batches[batch]||[]
   const previous=list[0]?.id||prior[0]
   el('shuffle-only').disabled=rows.length<2
   el('info').textContent=rows.length?'Loading photographs…':years.includes(tag)?'No published photos with a confirmed date in '+tag+'.':all.length?'No photographs in this category yet.':'No photos published yet.'
   const tiles=await Promise.all(rows.map(async row=>{
     const img=new Image()
     img.alt=label(row)
     img.dataset.id=row.id
     try{
       if(row.photo){
         img.src=row.photo
         await img.decode()
         return {img,row,ratio:img.naturalWidth/img.naturalHeight}
       }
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
   if(rows.length&&!tiles.some(Boolean)&&list.length&&list.every(r=>rows.some(a=>a.id===r.id))){
     el('info').textContent='Photos could not load. Showing the previous selection. Try Refresh memories.'
     return
   }
   if(dialog.open)dialog.close()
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
       const top=row.caption==='Portrait with a yellow tie'?random(7,14):row.taken==='2009'?random(29,41):random(18,31)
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
   if(!ownerView&&!tag&&batch===0&&list.length){
     prior=list.map(row=>row.id)
     try{localStorage.setItem(storageKey,JSON.stringify(prior))}catch{}
   }
   const total=batches.reduce((n,items)=>n+items.length,0)
   const note=years.includes(tag)&&batches.flat().some(r=>r.taken==='2009–2010')?'Includes photos dated 2009–2010. ':''
   if(rows.length)el('info').textContent=note+(total>12?(batch*12+1)+'–'+(batch*12+list.length)+' of '+total:list.length)+' '+(total===1?'photograph':'photographs')+(rows.length===list.length?'':' · Some photos failed to load. Refresh memories to retry.')
   el('shuffle-only').disabled=list.length<2
   for(const row of all)if(!rows.includes(row))delete row.thumbnail
 }
 async function fetchRows(archive){
   const rows=[]
   for(let i=0;;i+=500){
     const {data,error}=await db.from('riyadh_memories').select('id,archive_copy,caption,tags,taken,place,company,position,created_at').eq('published',true).eq('solo_reviewed',true).eq('archive_copy',archive).order('created_at',{ascending:false}).order('id').range(i,i+499)
     if(error)throw error
     rows.push(...data)
     if(data.length<500)break
   }
   return rows.map(normalize)
 }
 async function refresh(focus=false){
   const run=++generation
   ++painting
   el('info').textContent='Loading photographs…'
   el('shuffle-only').disabled=true
   el('pages').hidden=false
   grid.setAttribute('aria-busy','true')
   try{
     const [uploads,picker,details]=await Promise.allSettled([fetchRows(true),fetchRows(false),window.PhotoDetails?.hydrate(db)])

     const originals=uploads.value||[],imports=picker.value||[]
     if(run!==generation)return
     const privateRows=ownerView?.getReviewed?.()||[]
     all=privateRows.concat(originals,imports,memories)
     if(tag&&!years.includes(tag)&&tag!==undated)tag=all.flatMap(r=>r.tags).find(t=>t.toLowerCase()===tag.toLowerCase())||tag
     if(ownerView)ownerView.textContent='Private view · '+privateRows.length+' reviewed Google Photos previews plus '+(originals.length+imports.length)+' published photographs. Only you see the previews.'
     setBatches()
     filters()
     if(focus===true)el('filters').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
     await render()
     if(run===generation&&(uploads.status==='rejected'||picker.status==='rejected'||details.status==='rejected'))el('info').textContent+=' Some sources are unavailable. Try Refresh memories.'
   }catch{
     if(run!==generation)return
     el('info').textContent=list.length?'Unable to refresh. Showing the previous selection. Try Refresh memories.':'Gallery unavailable. Select Refresh memories to retry.'
   }finally{
     if(run===generation){grid.setAttribute('aria-busy','false');if(albumHost?.open&&albumFrame?.contentWindow)albumFrame.contentWindow.postMessage({type:'edcarsky-album-refresh'},location.origin)}
   }
 }
 el('back').onclick=()=>{if(batch>0){batch--;updateControls();return render()}}
 el('more').onclick=()=>{if(batch+1<batches.length){batch++;updateControls();return render()}}
 railBack.onclick=()=>{if(!railBack.disabled)return el('back').onclick()}
 railNext.onclick=()=>{if(!railNext.disabled)return el('more').onclick()}

 window.showPublishedMemories=(ids,year)=>{
   latestIds=new Set(ids)
   tag=''
   filtered=true
   if(location.hash.toLowerCase()==='#medivisafarewell')history.replaceState(null,'','#those-times')
   return refresh()
 }
 el('shuffle').onclick=refresh
 el('shuffle-only').onclick=()=>{
   if(batches[batch])mix(batches[batch])
   return render()
 }
 el('close').onclick=()=>dialog.close()
 dialog.onclose=()=>clear(preview)
 dialog.addEventListener('click',e=>{
   if(e.target===dialog||e.target===preview)dialog.close()
 })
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
 const focusAlbum=()=>el("farewell").scrollIntoView({block:"start",behavior:"instant"})
 window.addEventListener("hashchange",()=>{
   if(location.hash.toLowerCase()==="#medivisafarewell"){tag=farewell;filtered=true;refresh().then(focusAlbum)}
   else if(location.hash==="#those-times"&&tag===farewell){tag="";refresh()}
 })
 if(requested===farewell)window.addEventListener("load",focusAlbum,{once:true})
 if(ownerView)ownerView.reloadGallery=()=>{tag='';return refresh()}
 refresh()
})()