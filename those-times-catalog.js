(()=>{
'use strict';
 const farewell="MedivisaFarewell"
 const memories=["The group under the MediVisa sign", "Three colleagues at reception", "A colleague at reception", "The team around a workstation", "Thumbs up from the team", "Three colleagues by the window", "Standing beside a colleague", "A selfie by the window", "A candid selfie", "Two colleagues smiling", "A handshake across a desk", "Gathered around a desk", "A desk selfie", "Standing by the office window", "At my desk", "Elevator mirror portrait", "Seated portrait", "One last mirror photo"].map((caption,i)=>({
   curated:true,published:true,solo_reviewed:true,id:"medivisa-farewell-"+i,caption,company:"MediVisa",place:"Riyadh",taken:"January 2017",
   tags:[farewell,"MediVisa","Riyadh","Saudi Arabia","Office","Personal Memories"],
   photo:"assets/medivisa-farewell/"+String(i+1).padStart(2,"0")+".webp"
 }))
 function category(raw){
   const key=String(raw).trim().replace(/^#+/,'').replace(/\s+/g,' ').trim()
   const alias={'ksa':'Saudi Arabia','saudiarabia':'Saudi Arabia','saudi arabia':'Saudi Arabia','riyadh':'Riyadh','office':'Office','travel':'Travel','corporate life':'Corporate Life','professional portraits':'Professional Portraits','personal memories':'Personal Memories','officememories':'Office Moments','technicalsupport':'Technical Support','satellitetv':'Satellite TV','ofwlife':'OFW Life','pandemic2020':'Pandemic 2020','pandemic 2020':'Pandemic 2020'}
   if(key.length>48||!/^[\p{L}\p{N}][\p{L}\p{N} &'-]*$/u.test(key))return '';
   return alias[key.toLowerCase()]||key
 }

 const undated='Date unconfirmed';
 function match(row,year){
   const dates=String(row.taken||'').match(/\b(?:200[5-9]|201\d|2020)\b/g)||[];
   if(year===undated)return !dates.length;
   if(dates.length===2&&/[–—-]/.test(row.taken))return year>=dates[0]&&year<=dates[1];
   return dates.includes(year);
 }
 function normalize(row){
   const companies={'innovative solutions':'Innovative Solutions','medivisa':'MediVisa','fawaz alhokair':'Alhokair','fawaz alhokair group':'Alhokair','dar al arkan':'Dar Al Arkan'};
   const company=companies[String(row.company).trim().toLowerCase()]||'';
   const categories=[...(row.tags||[]),company].map(category).filter(Boolean).map(t=>t==='Joing team Innovative Solutions'?'Joining Innovative Solutions':t);
   return {...row,tags:[...new Set(categories)]};
 }
 function missingCategory(row){
   return !(row.tags||[]).some(value=>{
     const name=category(value);
     return name&&!/^(?:200[5-9]|201\d|2020|unconfirmed|date unconfirmed|category unconfirmed)$/i.test(name);
   });
 }
 window.ThoseTimesCatalog={farewell,memories,category,normalize,match,undated,missingCategory};
})();
