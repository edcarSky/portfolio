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
 deck.append(hero);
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
  const profileCard=hero.querySelector(".hero-panel").cloneNode(true);
  profileCard.classList.add("deck-profile-panel");
  panel.querySelector(".hero-grid").append(profileCard);
  deck.append(panel);
 });
 const controls=document.createElement("div");
 controls.className="deck-controls";
 controls.setAttribute("role","group");
 controls.setAttribute("aria-label","Introduction slide controls");
 controls.innerHTML='<button type="button" class="deck-arrow" data-direction="-1" aria-label="Previous slide">‹</button>'+Array.from({length:slides.length+1},(_,i)=>i+1).map(n=>'<button type="button" class="deck-dot" data-index="'+(n-1)+'" aria-label="Go to slide '+n+'">'+String(n).padStart(2,"0")+'</button>').join("")+'<span class="deck-status" aria-live="polite">01 / "+String(slides.length+1).padStart(2,"0")+"</span><button type="button" class="deck-arrow" data-direction="1" aria-label="Next slide">›</button>';
 controls.style.flexWrap="wrap"; controls.style.maxWidth="100%"; deck.append(controls);
 const sideNav=document.createElement("div");
 sideNav.className="deck-side-navigation";
 sideNav.innerHTML='<button type="button" class="deck-side-arrow previous" aria-label="Previous slide">‹</button><button type="button" class="deck-side-arrow next" aria-label="Next slide">›</button>';
 deck.append(sideNav);
 main.insertBefore(deck,main.firstElementChild);
 let active=0;
 const all=[...deck.querySelectorAll(".deck-slide")];
 const dots=[...controls.querySelectorAll(".deck-dot")];
 const status=controls.querySelector(".deck-status");
 function show(index){
  active=(index+all.length)%all.length;
  all.forEach((node,i)=>{node.classList.toggle("is-active",i===active);node.setAttribute("aria-hidden",i===active?"false":"true");});
  dots.forEach((dot,i)=>dot.setAttribute("aria-current",i===active?"true":"false"));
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
 const startAuto=()=>{if(reduceMotion||autoSlide||deck.matches(":hover")&&window.matchMedia("(hover: hover)").matches||deck.contains(document.activeElement))return;autoSlide=setInterval(()=>show(active+1),deckInterval);};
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
