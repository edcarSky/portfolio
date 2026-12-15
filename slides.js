(() => {
 const hero=document.querySelector("main .hero");
 if(!hero)return;
 const main=hero.parentElement;
 const deck=document.createElement("section");
 deck.className="intro-deck";
 deck.id="welcome";
 deck.setAttribute("aria-label","edcarSky portfolio division introductions");
 hero.classList.add("deck-slide","is-active");
 hero.dataset.slide="1";
 const originalPhoto=hero.querySelector(".hero-panel img")?.getAttribute("src"); if(originalPhoto){const art=document.createElement("div");art.className="deck-background-art deck-original-photo";art.style.backgroundImage='url("'+originalPhoto+'")';art.setAttribute("aria-hidden","true");hero.prepend(art);} hero.querySelector(".hero-panel")?.remove(); deck.append(hero); const motifs=[["briefcase","tie","document"],["camera","mic","monitor"],["album","mountain","camera"],["award","chart","monitor"],["notebook","cup","pen"],["document","folder","pen"],["phone","chat","globe"],["book","monitor","pen"],["monitor","chip","network"],["briefcase","chart","document"],["document","award","pen"],["phone","chat","envelope"],["monitor","document","search"],["briefcase","tie","document"]]; const shapes={"briefcase":"<rect x=\"12\" y=\"32\" width=\"96\" height=\"66\" rx=\"8\"/><path d=\"M43 32V20h34v12M12 56h96M52 56v10h16V56\"/>","tie":"<path d=\"M44 10h32l-8 18 12 66-20 20-20-20 12-66zM52 28h16\"/>","document":"<path d=\"M28 12h45l20 20v76H28zM73 12v20h20M42 48h36M42 62h36M42 76h28\"/>","camera":"<rect x=\"9\" y=\"32\" width=\"102\" height=\"68\" rx=\"8\"/><path d=\"M36 32l8-14h32l8 14\"/><circle cx=\"60\" cy=\"65\" r=\"23\"/>","mic":"<rect x=\"43\" y=\"10\" width=\"34\" height=\"66\" rx=\"17\"/><path d=\"M29 55v8a31 31 0 0062 0v-8M60 94v16M40 110h40\"/>","monitor":"<rect x=\"8\" y=\"15\" width=\"104\" height=\"73\" rx=\"5\"/><path d=\"M60 88v19M34 107h52M20 72h80\"/>","album":"<rect x=\"18\" y=\"15\" width=\"84\" height=\"92\" rx=\"5\"/><path d=\"M30 15v92M42 32h48v43H42zM42 70l15-19 12 12 9-10 12 17\"/>","mountain":"<path d=\"M8 98l37-66 21 34 16-25 30 57z\"/><circle cx=\"91\" cy=\"21\" r=\"10\"/>","award":"<circle cx=\"60\" cy=\"43\" r=\"30\"/><path d=\"M40 68l-9 40 29-16 29 16-9-40M60 25l6 12 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z\"/>","chart":"<path d=\"M12 12v96h100M28 91V65h17v26M53 91V46h17v45M78 91V24h17v67\"/>","notebook":"<rect x=\"22\" y=\"12\" width=\"80\" height=\"96\" rx=\"6\"/><path d=\"M36 12v96M12 30h20M12 50h20M12 70h20M12 90h20M48 36h40M48 52h40M48 68h30\"/>","cup":"<path d=\"M22 36h70v40a26 26 0 01-26 26H48a26 26 0 01-26-26zM92 42h10a14 14 0 010 28H92M15 110h92M42 26V10M65 26V10\"/>","pen":"<path d=\"M22 88l65-65 16 16-65 65-22 6zM77 33l16 16\"/>","folder":"<path d=\"M8 30h43l12 12h49v60H8zM8 30V18h43l12 12h49v12\"/>","phone":"<rect x=\"33\" y=\"8\" width=\"54\" height=\"104\" rx=\"9\"/><path d=\"M44 20h32M52 100h16\"/>","chat":"<path d=\"M12 20h96v65H48l-25 23V85H12zM30 42h60M30 60h42\"/>","globe":"<circle cx=\"60\" cy=\"60\" r=\"49\"/><ellipse cx=\"60\" cy=\"60\" rx=\"23\" ry=\"49\"/><path d=\"M11 60h98M20 35h80M20 85h80\"/>","book":"<path d=\"M60 25Q35 8 8 18v83q28-10 52 7 24-17 52-7V18Q85 8 60 25zM60 25v83\"/>","chip":"<rect x=\"30\" y=\"30\" width=\"60\" height=\"60\" rx=\"5\"/><rect x=\"43\" y=\"43\" width=\"34\" height=\"34\"/><path d=\"M42 12v18M60 12v18M78 12v18M42 90v18M60 90v18M78 90v18M12 42h18M12 60h18M12 78h18M90 42h18M90 60h18M90 78h18\"/>","network":"<circle cx=\"60\" cy=\"60\" r=\"14\"/><circle cx=\"20\" cy=\"20\" r=\"10\"/><circle cx=\"100\" cy=\"20\" r=\"10\"/><circle cx=\"20\" cy=\"100\" r=\"10\"/><circle cx=\"100\" cy=\"100\" r=\"10\"/><path d=\"M28 28l22 22M92 28L70 50M28 92l22-22M92 92L70 70\"/>","envelope":"<rect x=\"8\" y=\"25\" width=\"104\" height=\"70\" rx=\"5\"/><path d=\"M8 28l52 40 52-40\"/>","search":"<circle cx=\"48\" cy=\"48\" r=\"32\"/><path d=\"M72 72l36 36\"/>"};
 const slides=[
  {name:"Professional",kicker:"02 / PROFESSIONAL PROFILE",title:"Lead. Support.<br><em>Deliver.</em>",desc:"Executive administration, operations coordination, IT support and digital operations, backed by international work experience and a practical, service-focused approach.",primary:"Explore professional profile",href:"#professional",secondary:"View CV & documents",href2:"#documents",number:"02"},
  {name:"Content Creator",kicker:"03 / DIGITAL CONTENT CREATOR",title:"Create. Publish.<br><em>Grow.</em>",desc:"A portfolio of creator projects, video production, social platforms, digital promotion programs and channel development work.",primary:"View creator projects",href:"#creator",secondary:"Visit my main YouTube channel",href2:"https://www.youtube.com/channel/UCoz2lfYpVjxYmBp2Z9MZ25g/",number:"03"},
  {name:"Family",kicker:"04 / FAMILY & LIFE",title:"Family. Stories.<br><em>Milestones.</em>",desc:"A personal space for family memories, shared experiences and the Familia Thimawah journey, including our 100K YouTube Creator Award milestone.",primary:"Watch family milestone",href:"https://www.youtube.com/watch?v=XgGOPt9qHso",secondary:"Read our journey",href2:"#journey",number:"04"},
  {name:"Team edcarSky",kicker:"05 / TEAM EDCARSKY",title:"Creators. Community.<br><em>Grow together.</em>",desc:"Since 2021, Team edcarSky has developed creator-support programs and organic digital promotion workflows, with milestones documented in its program terms.",primary:"View Team achievements",href:"#community",secondary:"Ask about the programs",href2:"https://m.me/edcarSkyglive",number:"05"}
 ];
 const additions=[["Personal Profile","THE PERSON BEHIND THE PROFILE","More than.<br><em>A job title.</em>","Professional experience, independent work, technology and creativity.","Meet Edcar",".intro","Current engagements","#professional"],["Documents","PROFESSIONAL DOCUMENTS","Credentials.<br><em>One click away.</em>","Review my CV and professional cover letter through the secure document library.","View documents","#documents","Professional profile","#professional"],["Social","SOCIAL PLATFORMS","Connect.<br><em>Across platforms.</em>","Follow my creator work and online communities across social platforms.","Find me online","#social","Creator work","#creator"],["Creator Learning","MEMBERSHIP & PROGRAMS","Learn.<br><em>Grow with purpose.</em>","Creator education, published terms and community programs.","View programs","#join-team","Community","#community"],["Technology","AI & TECHNOLOGY","Technology.<br><em>Practical solutions.</em>","Technology coordination, digital workflows and AI-assisted projects.","View technology","#ai-technologies","Business Center","business/index.html"],["Career and Business","PROFESSIONAL OPPORTUNITIES","Experience.<br><em>Beyond a job title.</em>","Career history, functional expertise, business services and frontline opportunities.","Career Center","career/index.html","Business Center","business/index.html"],["Recommendations","PROFESSIONAL RECOMMENDATIONS","Trust.<br><em>Built through work.</em>","Read professional recommendations and feedback.","View recommendations","#recommendations","Career Center","career/index.html"],["Contact","START A CONVERSATION","Connect.<br><em>Work together.</em>","Discuss professional opportunities, collaborations and service requirements.","Contact me","#contact","Business Center","business/index.html"],["Find Jobs","JOB SEARCH CENTER","Find work.<br><em>Move forward.</em>","Access the job search center for employment resources.","Find Jobs","job-search.html","Career Center","career/index.html"],["Hire Me","HIRE ME! · OPEN TO OPPORTUNITIES","HIRE ME!<br><em>Ready to contribute.</em>","Executive operations, finance and audit coordination, technology, digital services and frontline employment.","View Career Center","career/index.html","View Business Center","business/index.html"]]; document.querySelector(".intro")?.setAttribute("id","personal-profile"); additions.forEach(([name,kicker,title,desc,primary,href,secondary,href2])=>{slides.push({name,kicker,title,desc,primary,href:href===".intro"?"#personal-profile":href,secondary,href2})}); slides.forEach((s,i)=>{s.number=String(i+2).padStart(2,"0");s.kicker=s.number+" / "+s.kicker.replace(/^\d+\s*\/\s*/,"");
  const panel=document.createElement("section");
  panel.className="hero deck-slide";
  panel.dataset.slide=String(i+2);
  panel.setAttribute("aria-label",s.name+" introduction");
  panel.innerHTML='<div class="hero-grid"><div class="hero-copy deck-copy"><div class="deck-kicker">'+s.kicker+'</div><h1 class="deck-title" data-content-key="slide_title_'+s.number+'">'+s.title+'</h1><p class="deck-description" data-content-key="slide_desc_'+s.number+'">'+s.desc+'</p><div class="deck-actions"><a class="button button-light" href="'+s.href+'">'+s.primary+' <span>↗</span></a><a class="button button-outline" href="'+s.href2+'">'+s.secondary+'</a></div></div></div>';
  const art=document.createElement("div");art.className="deck-background-art deck-object-art";art.setAttribute("aria-hidden","true");const keys=motifs[i];art.innerHTML='<svg viewBox="0 0 600 460" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#b9d1e7" stroke-linejoin="round" stroke-linecap="round"><g opacity=".23" stroke-width="2" transform="translate(40 235) scale(1.35)">'+shapes[keys[1]]+'</g><g opacity=".55" stroke-width="1.7" transform="translate(175 60) scale(2.7)">'+shapes[keys[0]]+'</g><g opacity=".30" stroke-width="2" transform="translate(430 285) scale(1.1)">'+shapes[keys[2]]+'</g></svg>';panel.prepend(art);deck.append(panel);
 });
 const controls=document.createElement("div");
 controls.className="deck-controls";
 controls.setAttribute("role","group");
 controls.setAttribute("aria-label","Introduction slide controls");
 controls.innerHTML='<button type="button" class="deck-arrow" data-direction="-1" aria-label="Previous slide">‹</button>'+Array.from({length:slides.length+1},(_,i)=>i+1).map(n=>'<button type="button" class="deck-dot" data-index="'+(n-1)+'" aria-label="Go to slide '+n+'">'+String(n).padStart(2,"0")+'</button>').join("")+'<span class="deck-status" aria-live="polite">01 / 15</span><button type="button" class="deck-arrow" data-direction="1" aria-label="Next slide">›</button>';
 controls.style.flexWrap="nowrap"; controls.style.maxWidth="100%"; deck.append(controls);
 const sideNav=document.createElement("div");
 sideNav.className="deck-side-navigation";
 sideNav.innerHTML='<button type="button" class="deck-side-arrow previous" aria-label="Previous slide">‹</button><button type="button" class="deck-side-arrow next" aria-label="Next slide">›</button>';
 deck.append(sideNav);
 main.insertBefore(deck,main.firstElementChild);
 let active=0;
 const all=[...deck.querySelectorAll(".deck-slide")];
 const dots=[...controls.querySelectorAll(".deck-dot")];
 const status=controls.querySelector(".deck-status");
 const picker=document.createElement("select");
 picker.className="deck-picker";
 picker.setAttribute("aria-label","Choose introduction slide");
 all.forEach((slide,i)=>picker.add(new Option(String(i+1).padStart(2,"0")+" / "+String(all.length).padStart(2,"0")+" ▾",String(i))));
 status.after(picker);
 picker.addEventListener("change",()=>show(Number(picker.value)));
 picker.addEventListener("keydown",e=>e.stopPropagation());
 function show(index){
  active=(index+all.length)%all.length;
  all.forEach((node,i)=>{node.classList.toggle("is-active",i===active);node.setAttribute("aria-hidden",i===active?"false":"true");});
  dots.forEach((dot,i)=>dot.setAttribute("aria-current",i===active?"true":"false"));
  picker.selectedIndex=active;
  status.textContent=String(active+1).padStart(2,"0")+" / "+String(all.length).padStart(2,"0");
 }
 controls.addEventListener("click",e=>{
  const dot=e.target.closest("[data-index]");
  const arrow=e.target.closest("[data-direction]");
  if(dot)show(Number(dot.dataset.index));
  if(arrow)show(active+Number(arrow.dataset.direction));
 });
 deck.addEventListener("keydown",e=>{if(e.key==="ArrowRight"){show(active+1)}else if(e.key==="ArrowLeft"){show(active-1)}});
 let touchX=0;
 deck.addEventListener("touchstart",e=>{touchX=e.changedTouches[0].clientX},{passive:true});
 deck.addEventListener("touchend",e=>{const dx=e.changedTouches[0].clientX-touchX;if(Math.abs(dx)>65)show(active+(dx<0?1:-1))},{passive:true});
 show(0);
 const reduceMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 const deckInterval=6000;
 let autoSlide=null;
 const stopAuto=()=>{if(autoSlide){clearInterval(autoSlide);autoSlide=null;}};
 const startAuto=()=>{if(reduceMotion||autoSlide||deck.matches(":hover")&&window.matchMedia("(hover: hover)").matches||deck.contains(document.activeElement))return;autoSlide=setInterval(()=>{if(!document.body.hasAttribute("data-owner-edit"))show(active+1)},deckInterval);};
 const restartAuto=()=>{stopAuto();startAuto();};
 controls.addEventListener("click",e=>{if(e.target.closest("[data-index],[data-direction]"))restartAuto();});
 deck.addEventListener("mouseenter",stopAuto);
 deck.addEventListener("mouseleave",startAuto);
 deck.addEventListener("focusin",stopAuto);
 deck.addEventListener("focusout",e=>{if(!deck.contains(e.relatedTarget))startAuto();});
 deck.addEventListener("touchstart",stopAuto,{passive:true});
 deck.addEventListener("touchend",()=>{stopAuto();startAuto();},{passive:true});
 sideNav.addEventListener("click",e=>{const button=e.target.closest("button");if(button){show(active+(button.classList.contains("previous")?-1:1));restartAuto();}});
 startAuto();

})();
