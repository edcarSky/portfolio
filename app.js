(() => {
 const $=s=>document.querySelector(s),cfg=window.PORTFOLIO_CONFIG||{};
 const configured=cfg.SUPABASE_URL&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_URL.includes("PASTE_")&&!cfg.SUPABASE_ANON_KEY.includes("PASTE_");
 const client=configured&&window.supabase?window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
 // Share the existing browser session with the recommendation popup; avoid duplicate Auth clients.
 if(client)window.portfolioSupabaseClient=client;
 const promoItems=[
  {label:"Team edcarSky program terms",kicker:"TEAM EDCARSKY™ · PROGRAM TERMS REMINDER",copy:"30-DAY PROGRAM · STRICTLY NO SELF-WATCHING ON MONETIZED CHANNELS",cta:"Read terms & join",href:"#join-team"},
  {label:"Social media and creator updates",kicker:"SOCIAL MEDIA · CONTENT & UPDATES",copy:"Follow creator videos, family stories and updates across the official social channels.",cta:"View social channels",href:"#social"},
  {label:"Creator portfolio",kicker:"DIGITAL CREATOR · SELECTED WORK",copy:"View video projects, content production, promotion examples and creator milestones.",cta:"View creator work",href:"#creator"},
  {label:"Professional profile",kicker:"PROFESSIONAL PROFILE · EXPERIENCE",copy:"Review executive support, operations, HR, IT, logistics and administration experience.",cta:"View professional profile",href:"#professional"},
  {label:"My journey",kicker:"MY JOURNEY · WORK & LIFE",copy:"Read the story behind the career, family milestones and creator journey.",cta:"Read my journey",href:"#journey"},
  {label:"Worldwide job search",kicker:"WORLDWIDE JOB SEARCH · CAREER OPPORTUNITIES",copy:"Browse job opportunities and application resources across countries and regions.",cta:"Find jobs",href:"job-search.html"},
  {label:"Online live community",kicker:"TEAM EDCARSKY™ · ONLINE LIVE COMMUNITY",copy:"Meet the creator community and learn about AA+ analytics and SSP+ promotion.",cta:"View community",href:"#community"},
  {label:"Professional recommendations",kicker:"PROFESSIONAL RECOMMENDATIONS · COLLEAGUE FEEDBACK",copy:"Read archived recommendations from people Edcar has worked with.",cta:"Read recommendations",href:"#recommendations"},
  {label:"Contact and collaboration",kicker:"CONTACT · EMPLOYMENT & COLLABORATION",copy:"Have a role, project or business inquiry? Start a private conversation.",cta:"Contact Edcar",href:"#contact"}
 ];
 const promoBanner=$(".program-announcement");
 if(promoBanner){
  const promo=promoItems[Math.floor(Math.random()*promoItems.length)];
  const kicker=promoBanner.querySelector("span"),copy=promoBanner.querySelector("strong"),link=promoBanner.querySelector("a");
  if(kicker)kicker.textContent=promo.kicker;
  if(copy)copy.textContent=promo.copy;
  if(link){link.href=promo.href;link.textContent=promo.cta+" ↗";}
  promoBanner.setAttribute("aria-label",promo.label);
 }
 $("#year").textContent=new Date().getFullYear();
 const visitorCounter=$("#visitorCount");
 const loadVisitorCount=async()=>{
  if(!visitorCounter)return;
  let choice=null;
  try{choice=localStorage.getItem("edcarsky-analytics-consent");}catch(e){}
  if(choice!=="accepted"){
   visitorCounter.textContent=choice==="rejected"?"Disabled":"Consent required";
   visitorCounter.title=choice==="rejected"?"Analytics are disabled because you rejected optional analytics.":"Accept optional analytics to view the visitor count.";
   return;
  }
  visitorCounter.textContent="Loading";
  try{
   const response=await fetch("https://edcarsky.goatcounter.com/counter/TOTAL.json",{mode:"cors",cache:"no-store"});
   if(!response.ok)throw new Error("Public visitor count is unavailable");
   const data=await response.json();
   if(typeof data.count!=="string"&&typeof data.count!=="number")throw new Error("Visitor count is missing");
   visitorCounter.textContent=String(data.count);
   visitorCounter.removeAttribute("title");
  }catch(error){
   visitorCounter.textContent="Unavailable";
   visitorCounter.title="The public visitor count is temporarily unavailable.";
  }
 };
 $("#menuToggle").addEventListener("click",()=>$("#mainNav").classList.toggle("open"));
 document.querySelectorAll("#mainNav a").forEach(a=>a.addEventListener("click",()=>$("#mainNav").classList.remove("open")));
 document.body.classList.add("portfolio-fade-transition");
 document.addEventListener("click",event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const link=event.target.closest('a[href^="#"]');
  if(!link||link.hasAttribute("data-detail-story")||link.hasAttribute("data-close-testimonial")||link.hasAttribute("data-close-document-auth"))return;
  const id=decodeURIComponent(link.getAttribute("href").slice(1));
  if(!id||["portfolioDetailModal","testimonialModal"].includes(id))return;
  const target=document.getElementById(id);
  if(!target)return;
  event.preventDefault();
  if(link.closest(".site-header")||id==="home"){
   $("#mainNav")?.classList.remove("open");
   if(id==="home"){
    const home=new URL("index.html",location.href);
    if(new URLSearchParams(location.search).get("viewPreview")==="mobile")home.searchParams.set("viewPreview","mobile");
    const version=new URLSearchParams(location.search).get("v");
    if(version&&/^[a-z0-9-]{1,32}$/i.test(version))home.searchParams.set("v",version);
    home.hash="home";
    history.replaceState(null,"",home.href);
    if("scrollRestoration" in history)history.scrollRestoration="manual";
    window.scrollTo({top:0,behavior:"instant"});
    location.reload();
    return;
   }
   const header=document.querySelector(".site-header");
   const y=Math.max(0,target.getBoundingClientRect().top+window.scrollY-(header?.getBoundingClientRect().height||0)-8);
   const hash="#"+encodeURIComponent(id);
   if(location.hash!==hash)history.pushState(null,"",hash);
   window.scrollTo({top:y,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
   return;
  }
  const modes=["fade","lift","blur"];
  document.body.dataset.linkTransition=modes[Math.floor(Math.random()*modes.length)];
  document.body.classList.add("is-fading");
  window.setTimeout(()=>{
   const header=document.querySelector(".site-header,header");
   const offset=header?header.getBoundingClientRect().height:0;
   window.scrollTo(0,Math.max(0,target.getBoundingClientRect().top+window.scrollY-offset));
   if(history.replaceState)history.replaceState(null,"","#"+encodeURIComponent(id));
   window.setTimeout(()=>document.body.classList.remove("is-fading"),35);
  },245);
  $("#mainNav")?.classList.remove("open");
 });

 const themes=["navy","forest","charcoal","burgundy","slate"];
 function applyTheme(name){document.body.dataset.theme=themes.includes(name)?name:"navy";try{localStorage.setItem("edcarsky-theme",document.body.dataset.theme);}catch(e){}}
 let current="navy";try{current=localStorage.getItem("edcarsky-theme")||"navy";}catch(e){}
 applyTheme(current);
 $("#themeRefresh").addEventListener("click",()=>{const choices=themes.filter(x=>x!==document.body.dataset.theme);applyTheme(choices[Math.floor(Math.random()*choices.length)]);});
 async function loadPublicContent(){
  if(!client){$("#formMessage").textContent="The private inquiry service is temporarily unavailable. Please use the official Messenger account or public social profile links.";return;}
  const {data:settings}=await client.from("site_settings").select("value").eq("key","profile_photo").maybeSingle();
  {const hero=$("#heroPhoto");if(hero){hero.innerHTML="";const img=document.createElement("img");img.src=settings?.value||"assets/edcar-profile.webp";img.alt="Edcar Aguirre Tenedero";img.style.cssText="width:100%;height:100%;object-fit:cover;border-radius:inherit";hero.append(img);}}
  if(settings?.value){
   const headerIcon=$("#headerProfileIcon");
   if(headerIcon)headerIcon.innerHTML='<img src="'+escText(settings.value)+'" alt="Edcar profile" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">';
  }
  const {data:assets}=await client.from("site_settings").select("key,value").in("key",["asset_team_logo","asset_hero_background","asset_watermark","asset_video_thumbnail"]);
  const assetMap=Object.fromEntries((assets||[]).map(x=>[x.key,x.value]));
  if(settings?.value){document.querySelectorAll('link[rel="icon"],link[rel="apple-touch-icon"]').forEach(icon=>{icon.href=settings.value;icon.type="image/png";});}
  if(assetMap.asset_team_logo){document.querySelectorAll(".team-watermark-logo").forEach(img=>img.src=assetMap.asset_team_logo);}
  {const thumb=document.querySelector("#mainChannelThumbnail");if(thumb&&assetMap.asset_video_thumbnail)thumb.src=assetMap.asset_video_thumbnail;}
  {const bg=assetMap.asset_hero_background||settings?.value;if(bg)document.querySelectorAll(".intro-deck .hero-panel,.team-section").forEach(el=>el.style.backgroundImage='linear-gradient(rgba(12,24,42,.78),rgba(12,24,42,.92)),url("'+bg+'")');}
  {const mark=assetMap.asset_watermark||settings?.value;if(mark)document.querySelectorAll(".team-section").forEach(el=>el.style.setProperty("--team-watermark-image",'url("'+mark+'")'));}
  if(settings?.value){document.querySelectorAll(".profile-placeholder img").forEach(img=>img.src=settings.value);}

 }
 
 const documentAccessStatus=$("#documentAccessStatus");
 const documentAccessModal=$("#documentAccessModal");
 const documentAuthMessage=$("#documentAuthMessage");
 let documentAuthUser=null;
 let pendingDocumentAction=null;
 const allowedDocumentProviders=new Set(["google","facebook","linkedin_oidc","twitter"]);
 const closeDocumentAccess=()=>{
  if(documentAccessModal)documentAccessModal.hidden=true;
  document.body.classList.remove("document-access-open");
 };
 const openDocumentAccess=(type,action)=>{
  pendingDocumentAction={type,action};
  try{sessionStorage.setItem("edcarsky-pending-document",JSON.stringify(pendingDocumentAction));}catch(e){}
  if(documentAuthMessage&&(!availability||Object.keys(providerNamesAvailable()).length))documentAuthMessage.textContent="Connect one social account to continue. Your account details are not displayed publicly.";
  if(documentAccessModal){documentAccessModal.hidden=false;document.body.classList.add("document-access-open");documentAccessModal.querySelector(".document-access-close")?.focus();}
 };
 documentAccessModal?.querySelectorAll("[data-close-document-auth]").forEach(button=>button.addEventListener("click",closeDocumentAccess));
 document.addEventListener("keydown",event=>{if(event.key==="Escape"&&documentAccessModal&&!documentAccessModal.hidden)closeDocumentAccess();});
 const greeting=$("#chatGreeting"),nameForm=$("#chatNameForm"),nameField=$("#chatName"),optional=$("#chatOptional"),authStatus=$("#chatAuthStatus");
 const visitorName=value=>{
   const s=String(value||"").trim().replace(/\s+/g," ");
   return /^[\p{L}\p{M}][\p{L}\p{M} .'-]{0,59}$/u.test(s)?s:"";
 };
 const identity=$("#chatIdentity");
 let displayName="",linked=false,availability=null,accountName="";
 identity?.addEventListener("click",()=>{
  nameForm.hidden=!nameForm.hidden;
  if(!nameForm.hidden){nameField.value=displayName;nameField.focus()}
 });
 try{displayName=visitorName(localStorage.getItem("chat-preferred-name")||sessionStorage.getItem("chat-preferred-name"))}catch{}
 function providerNamesAvailable(){return Object.fromEntries(Object.entries(availability||{}).filter(([key,on])=>on===true&&["google","facebook","linkedin_oidc","twitter"].includes(key)))}
 function updateGuideStatus(){
  const el=$("#aiChatStatus");
  if(el)el.textContent=linked?"Connected account":displayName?"Guest · Name saved on this device":"Guest · Public access";
 }
 function showVisitor(user){
   if(!greeting)return;
   const meta=user?.user_metadata||{};
   linked=!!user&&!user.is_anonymous&&Array.isArray(user.identities)&&user.identities.some(i=>allowedDocumentProviders.has(i.provider));
   accountName=visitorName(meta.full_name||meta.name||meta.preferred_username); const name=accountName||displayName;
   greeting.textContent=name?"Welcome, "+name+". What would you like to know?":linked?"Welcome. Your account is connected.":"Welcome. Ask about Edcar’s work, CV or projects.";
   optional.hidden=linked;
   nameForm.hidden=true;
   if(identity){identity.hidden=linked;identity.textContent=displayName?"Edit name":"Set name"}
   updateGuideStatus();
 }
 function rememberName(name){
   displayName=name;
   try{localStorage.setItem("chat-preferred-name",name);sessionStorage.setItem("chat-preferred-name",name)}catch{}
   showVisitor(null);
 }
 nameField?.addEventListener('input',()=>nameField.setCustomValidity(''));
 nameForm?.addEventListener('submit',e=>{
   e.preventDefault();
   const name=visitorName(nameField.value);
   if(!name){nameField.setCustomValidity("Enter a name using letters, spaces, hyphens, periods or apostrophes.");nameField.reportValidity();return}
   rememberName(name);
   nameField.value="";
   $("#aiChatInput").focus();
 });
 showVisitor(null);

 async function checkProviders(){
   if(!authStatus)return;
   if(!client){applyProviderState({});return}
   try{
     const r=await fetch(cfg.SUPABASE_URL+"/auth/v1/settings",{headers:{apikey:cfg.SUPABASE_ANON_KEY},cache:"no-store"});
     if(!r.ok){applyProviderState(null);return}
     availability=(await r.json()).external;
     applyProviderState(availability||{});
   }catch{applyProviderState(null)}
 }
 function applyProviderState(settings){
  availability=settings;
  const enabled=providerNamesAvailable(),none=!Object.keys(enabled).length;
  optional.hidden=linked;
  optional.firstChild.textContent="Optional sign-in";
  authStatus.textContent="";
  document.querySelectorAll("[data-oauth-provider]").forEach(btn=>{
   const chat=btn.dataset.oauthReturn==="chat";btn.disabled=settings===null?btn.dataset.oauthReturn!=="documents":!enabled[btn.dataset.oauthProvider];btn.hidden=chat?false:btn.disabled;if(chat){btn.title=btn.getAttribute("aria-label")+(btn.disabled?" (not configured)":"");}
  });
  for(const el of document.querySelectorAll(".social-connect,.document-auth-options"))el.hidden=(none&&!(settings===null&&el.matches(".document-auth-options")))||(linked&&el.matches(".social-connect"));
  const title=$("#documentAuthTitle"),desc=$("#documentAuthDescription"),alt=$("#documentAuthContact");
  if(none&&title&&desc&&alt){
   title.textContent="Document access";
   desc.textContent=settings===null?"Choose a social account to retry secure sign-in.":"Social sign-in is not configured. Please contact Edcar to request a copy.";
   alt.hidden=false;
   alt.onclick=()=>closeDocumentAccess();
   if(documentAuthMessage)documentAuthMessage.textContent="";
  }
 }
 checkProviders();
 const updateDocumentAccess=(user)=>{
  const appMeta=user?.app_metadata||{};
  const linkedProviders=[appMeta.provider,...(Array.isArray(appMeta.providers)?appMeta.providers:[])].filter(Boolean);
  documentAuthUser=user&&linkedProviders.some(provider=>allowedDocumentProviders.has(provider))?user:null;
  showVisitor(documentAuthUser);
  const socialBox=$(".social-connect");
  if(socialBox)socialBox.hidden=!!documentAuthUser||!!availability&&!Object.keys(providerNamesAvailable()).length;
  if(documentAuthUser)closeDocumentAccess();
 };
 const deliverDocument=async(type,action,button)=>{
   if(!documentAuthUser){openDocumentAccess(type,action);return;}
   if(!client){if(documentAccessStatus)documentAccessStatus.textContent="Document service is temporarily unavailable.";return;}
   const original=button?.textContent;
   if(button){button.disabled=true;button.textContent=action==="view"?"Preparing view...":"Preparing download...";}
   if(documentAccessStatus)documentAccessStatus.textContent="Verifying document access...";
   try{
    const {data:sessionData,error:sessionError}=await client.auth.getSession();
    const accessToken=sessionData?.session?.access_token;
    if(sessionError||!accessToken)throw new Error("Your sign-in session expired. Connect your social account again.");
    const response=await fetch(cfg.SUPABASE_URL+"/functions/v1/portfolio-document-download",{
     method:"POST",
     headers:{
      "Content-Type":"application/json",
      "apikey":cfg.SUPABASE_ANON_KEY,
      "Authorization":"Bearer "+accessToken
     },
     body:JSON.stringify({document_type:type,action})
    });
    if(!response.ok){
     let message="The published document is unavailable.";
     try{const result=await response.json();message=result.error||message;}catch(e){}
     throw new Error(message);
    }
    const blob=await response.blob();
    if(blob.type!=="application/pdf")throw new Error("The document service returned an invalid file.");
    const objectUrl=URL.createObjectURL(blob);
    if(documentAccessStatus)documentAccessStatus.textContent="Opening the verified document...";
    if(action==="download"){
     const link=document.createElement("a");
     link.href=objectUrl;
     link.download=type==="cover_letter"?"Edcar_Tenedero_Professional_Cover_Letter.pdf":"Edcar_Tenedero_Professional_CV.pdf";
     document.body.appendChild(link);link.click();link.remove();
     setTimeout(()=>URL.revokeObjectURL(objectUrl),30000);
    }else{
     window.location.assign(objectUrl);
    }
   }catch(error){
    if(documentAccessStatus)documentAccessStatus.textContent="Document access failed. "+(error?.message||"Please try again later.");
   }finally{
    if(button){button.disabled=false;button.textContent=original;}
   }
  };
  document.querySelectorAll("[data-document-action]").forEach(button=>{
  button.addEventListener("click",()=>deliverDocument(button.dataset.documentType,button.dataset.documentAction,button));
 });
 const resumePendingDocument=()=>{
  if(!documentAuthUser)return;
  let pending=pendingDocumentAction;
  try{pending=pending||JSON.parse(sessionStorage.getItem("edcarsky-pending-document")||"null");}catch(e){}
  if(!pending?.type||!pending?.action)return;
  pendingDocumentAction=null;
  try{sessionStorage.removeItem("edcarsky-pending-document");}catch(e){}
  const trigger=document.querySelector('[data-document-action="'+pending.action+'"][data-document-type="'+pending.type+'"]');
  deliverDocument(pending.type,pending.action,trigger);
 };
 const inquiryForm=$("#inquiryForm");
 const socialMessage=$("#socialAuthMessage");
 const inquiryExpand=$("#inquiryExpand");
 const inquiryExtra=$("#inquiryExtra");
 const revealInquiryDetails=()=>{
  if(!inquiryExtra||!inquiryExpand||!inquiryExtra.hidden)return;
  inquiryExtra.hidden=false;
  inquiryExpand.setAttribute("aria-expanded","true");
  inquiryExpand.innerHTML='Hide optional details <span aria-hidden="true">−</span>';
  setInquiryExtraRequirements(true);
 };
 const hideInquiryDetails=()=>{
  if(!inquiryExtra||!inquiryExpand||inquiryExtra.hidden)return;
  inquiryExtra.hidden=true;
  inquiryExpand.setAttribute("aria-expanded","false");
  inquiryExpand.innerHTML='Add details or connect an account <span aria-hidden="true">＋</span>';
  setInquiryExtraRequirements(false);
 };
 inquiryExpand?.addEventListener("click",()=>inquiryExtra?.hidden?revealInquiryDetails():hideInquiryDetails());
 const inquiryTypeField=inquiryForm?.elements.inquiry_type;
 const inquiryConsentField=inquiryForm?.elements.consent;
 const setInquiryExtraRequirements=(enabled)=>{
  if(inquiryTypeField)inquiryTypeField.required=enabled;
  if(inquiryConsentField)inquiryConsentField.required=true;
 };
 const applySocialProfile=async(user)=>{
  if(!user)return;
  const meta=user.user_metadata||{};
  const name=meta.full_name||meta.name||meta.display_name||[meta.first_name,meta.last_name].filter(Boolean).join(" ");
  if(name&&!inquiryForm.elements.full_name.value)inquiryForm.elements.full_name.value=name;
  /* Keep the visitor email field private to the visitor. Never autofill the portfolio owner email from the signed-in profile. */
  if(socialMessage)socialMessage.textContent="Account connected. Your name was filled in where available. Enter your own reply-to email in the inquiry form.";
 };
 if(client){
  client.auth.getUser().then(({data,error})=>{
   if(!error){
    updateDocumentAccess(data.user);
    if(data.user)applySocialProfile(data.user);
    resumePendingDocument();
   }
  });
  client.auth.onAuthStateChange((event,session)=>{
   updateDocumentAccess(session?.user||null);
   if(event==="SIGNED_IN"&&session?.user){applySocialProfile(session.user);resumePendingDocument();}
  });
  document.querySelectorAll("[data-oauth-provider]").forEach(button=>{
   button.addEventListener("click",async()=>{
    const provider=button.dataset.oauthProvider;
    const providerLabels={
     google:"YouTube / Google",
     facebook:"Facebook",
     linkedin_oidc:"LinkedIn",
     twitter:"X"
    };
    const providerLabel=providerLabels[provider]||provider;
    const isDocumentGate=button.dataset.oauthReturn==="documents";
    const isChat=button.dataset.oauthReturn==="chat";
    const messageTarget=isChat?authStatus:isDocumentGate?documentAuthMessage:socialMessage;
    if(messageTarget)messageTarget.textContent="Checking "+providerLabel+" sign-in availability...";
    // Public Auth settings prevent navigation to the raw "Unsupported provider" error page.
    // Network/settings errors are inconclusive, so retain the existing OAuth path.
    try{
     const settingsResponse=await fetch(cfg.SUPABASE_URL+"/auth/v1/settings",{
      headers:{apikey:cfg.SUPABASE_ANON_KEY},cache:"no-store"
     });
     if(settingsResponse.ok){
      const settings=await settingsResponse.json();
      const enabled=settings?.external;
      if(enabled&&Object.prototype.hasOwnProperty.call(enabled,provider)&&enabled[provider]===false){
       if(messageTarget)messageTarget.textContent=isChat?providerLabel+" sign-in is unavailable. Enter a name or continue as a guest.":providerLabel+" sign-in is currently disabled. Contact the portfolio owner through the private inquiry form. Your document access remains protected.";
       return;
      }
     }
    }catch(_unavailableSettings){/* An inconclusive configuration check must not block enabled providers. */}
    if(messageTarget)messageTarget.textContent="Connecting securely to "+providerLabel+"...";
    if(isDocumentGate&&pendingDocumentAction){try{sessionStorage.setItem("edcarsky-pending-document",JSON.stringify(pendingDocumentAction));}catch(e){}}
    if(isChat){try{sessionStorage.setItem("portfolio-chat-return",String(Date.now()));sessionStorage.removeItem("edcarsky-pending-document")}catch{} pendingDocumentAction=null}
    const returnHash=isChat?"":isDocumentGate?"#documents":"#contact";
    const options={redirectTo:window.location.origin+window.location.pathname+returnHash};
    if(provider==="google")options.scopes="email profile";
    if(provider==="facebook")options.scopes="email public_profile";
    if(provider==="linkedin_oidc")options.scopes="openid profile email";
    // Use the configured X provider default permissions.
    try{
     const {error}=await client.auth.signInWithOAuth({provider,options});
     if(error)throw error;
    }catch(error){
     if(isChat){try{sessionStorage.removeItem("portfolio-chat-return")}catch{}}
     if(isDocumentGate){try{sessionStorage.removeItem("edcarsky-pending-document");}catch(e){}}
     if(messageTarget){
       const raw=String(error?.message||"");
       const unsupported=/unsupported provider|provider is not enabled|validation_failed/i.test(raw);
       messageTarget.textContent=unsupported
        ?providerLabel+" sign-in is not enabled in this Supabase project yet. The provider needs to be enabled with its OAuth app credentials in Supabase Auth. You may still complete the inquiry manually."
        :providerLabel+" sign-in failed. "+(raw||"Please complete the inquiry manually or try again later.");
      }
    }
   });
  });
 }else{
  updateDocumentAccess(null);
  if(socialMessage)socialMessage.textContent="Social account connection is not active until Supabase is configured. You may complete the form manually.";
  if(documentAuthMessage)documentAuthMessage.textContent="Social sign-in is unavailable because the document service is not configured. Please use the private inquiry form.";
 }
 $("#inquiryForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const form=e.currentTarget,msg=$("#formMessage");
  if(inquiryExtra?.hidden){
   revealInquiryDetails();
   msg.textContent="Review the inquiry type and privacy consent before sending your private inquiry.";
   inquiryExtra?.scrollIntoView({behavior:"smooth",block:"center"});
   return;
  }
  if(!client){msg.textContent="The private inquiry service is temporarily unavailable. Please use the official Messenger account or public social profile links.";return;}const fd=new FormData(form);const payload={full_name:fd.get("full_name").trim(),company:fd.get("company").trim()||null,affiliation:fd.get("affiliation").trim()||null,email:fd.get("email").trim(),phone:fd.get("phone").trim()||null,inquiry_type:fd.get("inquiry_type"),message:fd.get("message").trim(),consent:fd.get("consent")==="on"};if(window.portfolioFiles?.has("inquiry")){
   if(form.dataset.sending)return;
   form.dataset.sending="1";msg.textContent="Sending privately…";
   try{await window.portfolioFiles.send("inquiry",payload);form.reset();hideInquiryDetails();msg.textContent="Your message and files reached Edcar’s private inbox."}
   catch(e){msg.textContent=e.message}finally{delete form.dataset.sending}
   return;
  }
  const {error}=await client.from("inquiries").insert(payload);if(error){msg.textContent="Your inquiry was not sent. Please use the official Messenger account or public social profile links.";return;}form.reset();hideInquiryDetails();msg.textContent="Thank you. Your inquiry was submitted privately.";});
 const portfolioUrl="https://edcarsky.github.io/portfolio/";
 const starterMessage="Hi Edcar, I am here at your Professional Online Portfolio. I have a question to ask.";
 const copyStarterMessage=async()=>{try{await navigator.clipboard.writeText(starterMessage);return true;}catch(e){return false;}};
 document.querySelectorAll("[data-copy-message]").forEach(link=>link.addEventListener("click",async()=>{if(await copyStarterMessage())link.title="Message copied. Paste it into the chat if it does not appear automatically.";}));
 const aiToggle=$("#aiDemoToggle"),aiPanel=$("#aiDemoPanel"),shareToggle=$("#sharePortfolioToggle"),sharePanel=$("#sharePortfolioPanel");
 const aiOfflineChoices=$("#aiOfflineChoices");
 const setAiOfflineChoices=show=>{if(aiOfflineChoices)aiOfflineChoices.hidden=!show;};
 $("#copyStarterMessage")?.addEventListener("click",async()=>{const ok=await copyStarterMessage();const b=$("#copyStarterMessage");if(b)b.textContent=ok?"Opening message copied":"Copy failed. Select the message manually.";});
 const aiChatForm=$("#aiChatForm"),aiChatInput=$("#aiChatInput"),aiChatMessages=$("#aiChatMessages"),aiChatStatus=$("#aiChatStatus"),aiChatSend=$("#aiChatSend"),aiChatClose=$("#aiChatClose");
 let aiChatHistory=[],aiChatSending=false,guideRetryAt=0;
 let maintenance=false,maintenanceEpoch=0,normalNodes=[],normalDraft="";
 const keyButton=$("#aiChatOwnerKey"),ownerEmail="edcarsky@gmail.com";
 const ownerSession=async()=>{if(!client)return null;const {data,error}=await client.auth.getUser();return !error&&data.user?.email?.toLowerCase()===ownerEmail?data.user:null;};
 function leaveMaintenance(){if(!maintenance)return;maintenance=false;++maintenanceEpoch;aiChatMessages.replaceChildren(...normalNodes);normalNodes=[];aiChatInput.value=normalDraft;aiChatInput.placeholder="Write your message...";keyButton?.setAttribute("aria-pressed","false");aiPanel.querySelector(".ai-chat-brand-copy small").textContent="Portfolio assistant";}
 keyButton?.addEventListener("click",async()=>{
  if(aiChatSending)return;
  if(maintenance){leaveMaintenance();return;}
  if(!await ownerSession()){addAiChatMessage("bot","Owner access required. Sign in through the portfolio Admin page, then return here.");return;}
  maintenance=true;const epoch=++maintenanceEpoch;normalNodes=Array.from(aiChatMessages.childNodes);normalDraft=aiChatInput.value;aiChatInput.value="";aiChatMessages.replaceChildren();aiChatInput.placeholder="Describe a website error or requested edit...";keyButton.setAttribute("aria-pressed","true");aiPanel.querySelector(".ai-chat-brand-copy small").textContent="Owner maintenance";
  addAiChatMessage("bot","Private maintenance requests. Describe the error or requested change. Requests are saved for developer review, not automatically deployed.");
  const {data,error}=await client.from("owner_maintenance_requests").select("message,status,created_at").order("created_at",{ascending:false}).limit(20);
  if(!maintenance||epoch!==maintenanceEpoch)return;
  if(error){addAiChatMessage("bot","Unable to load request history.");return;}
  for(const row of (data||[]).reverse()){addAiChatMessage("user",row.message);addAiChatMessage("bot","Status: "+row.status);}
 });
 client?.auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT")leaveMaintenance();});
 const cleanAiReply=value=>String(value).replace(/\r\n?/g,"\n").replace(/[\u200B-\u200D\u2060\uFEFF]/g,"").replace(/[—–]/g,", ").replace(/^\s*#{1,6}\s+/gm,"").replace(/^\s*(?:[-*•]\s+|\d+[.)]\s+)/gm,"").replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g,"$1 ($2)").replace(/\*\*([^*\n]+)\*\*/g,"$1").replace(/__([^_\n]+)__/g,"$1").replace(/\*([^*\n]+)\*/g,"$1").replace(/`([^`\n]+)`/g,"$1").replace(/[\p{Extended_Pictographic}\uFE0F]/gu,"").replace(/[ \t]+\n/g,"\n").replace(/\n{3,}/g,"\n\n").trim();
 const addAiChatMessage=(role,message)=>{const bubble=document.createElement("div");bubble.className="ai-chat-bubble "+role;bubble.dataset.sender=role==="bot"?(maintenance?"Owner Maintenance":"edcarSky AI Assistant"):(maintenance?"Edcar":accountName||displayName||"Guest");bubble.textContent=role==="bot"?cleanAiReply(message):message;aiChatMessages?.append(bubble);if(aiChatMessages)aiChatMessages.scrollTop=aiChatMessages.scrollHeight;};
 function guideLinks(ph,id,bubble=aiChatMessages.lastElementChild){
  const links=document.createElement("div");
  links.className="guide-links";
  const titles={"cv-card":"CV","letter-card":"Cover letter",professional:"Professional profile",documents:"Documents",social:"Social profiles",creator:"Selected work","those-times":"Those Times",contact:"Contact Edcar",journey:"My journey","join-team":"Membership and terms",community:"Creator support",recommendations:"Recommendations","ai-technologies":"AI technologies","career-business-centers":"Career and Business Centers","career/index.html":"Career Center","business/index.html":"Business Center","job-search.html":"Job Search","privacy.html":"Privacy Notice"};
  const items=id?(Array.isArray(id)?id:[[id,titles[id]||titles[id.split("#")[0]]||"View details"]]):[
    ["professional",ph?"Trabaho":"Experience"],["documents","CV"],
    ["those-times",ph?"Mga larawan":"Photos"],["contact","Contact"]];
  for(const [target,label] of items){
   const page=target.includes(".html")||target.startsWith("https://");
   if(!page&&!document.getElementById(target))continue;
   const link=document.createElement("a");
   link.href=page?target:"#"+target;
   link.textContent=label;
   link.onclick=()=>{aiPanel.hidden=true};
   links.append(link);
  }
  bubble.append(links);
  aiChatMessages.scrollTop=aiChatMessages.scrollHeight;
 }
 
 const openAiChat=()=>{
  if(!aiPanel)return;
  aiPanel.hidden=false;
  if(sharePanel)sharePanel.hidden=true;
  if(!aiChatMessages.querySelector(".ai-chat-bubble"))aiChatMessages.scrollTop=0;
  else aiChatMessages.scrollTop=aiChatMessages.scrollHeight;
  if((!nameForm||nameForm.hidden)&&matchMedia("(pointer:fine)").matches)aiChatInput?.focus({preventScroll:true});
  checkAiAvailability();
 };
 aiPanel?.addEventListener("keydown",event=>{
  if(event.key==="Escape"){aiPanel.hidden=true;aiToggle?.focus({preventScroll:true})}
 });
 const communityAiOpen=$("#communityAiOpen");
 aiToggle?.addEventListener("click",()=>aiPanel?.hidden?openAiChat():(aiPanel.hidden=true));
 communityAiOpen?.addEventListener("click",openAiChat);
 aiChatClose?.addEventListener("click",()=>{if(aiPanel)aiPanel.hidden=true;});
 // Local answers use public copy only. The role snapshot follows career/index.html.
 const roles=[["bitl", "Business Partner & Executive Technology Advisor", "BITL Software Development Services", "Jun 2026 – Present · Remote", "I advise on business operations, software planning and enterprise technology."],
 ["freelance", "Digital Content Creator & SEO Specialist", "Freelance, Philippines", "Jan 2021 – Present · Remote", "I plan publishing schedules, edit videos, create graphics and manage social media channels."],
 ["innovative solutions", "Executive Secretary and Executive Assistant to the CEO", "Innovative Solutions Co.", "May 21, 2017 – Oct 5, 2020", "I managed executive schedules, correspondence, meeting minutes and approval records."],
 ["medivisa", "Executive Assistant to the CEO and General Manager", "MediVisa for Medical Claims Settlement", "Sep 17, 2012 – Sep 16, 2017", "I administered online systems and coordinated records for the executive office, HR and the medical claims fraud unit."],
 ["dar al arkan", "Executive Assistant and Document Controller", "Dar Al Arkan", "Aug 1, 2009 – Jul 31, 2012", "I maintained confidential executive files and coordinated document requests across Internal Audit, Treasury, Investor Relations, Risk Management, Finance and HR."],
 ["fawaz alhokair", "Personal Assistant and HR Compensation & Benefits Officer", "Fawaz Alhokair Group", "Jun 7, 2008 – Jul 22, 2009", "I reviewed employment terms, prepared compensation and benefits reports and assisted with salary comparisons during organizational changes."],
 ["afras", "Computer Operator and HR Compensation & Payroll Officer", "Afras Trading & Contracting Co.", "Dec 15, 2005 – Jan 31, 2008", "I checked time sheets and attendance, calculated wages, overtime and deductions, and processed allowances and housing advances."],
 ["applebee", "Front-of-House Service", "Applebee’s, Riyadh", "Approx. Dec 2005 – Mar 2006", "I assisted guests with menu selections, coordinated orders with restaurant staff and maintained the dining area in accordance with service procedures."],
 ["guzman studio", "Multimedia Graphic Artist and IT Administrator", "Guzman Studio", "Jun 13 – Nov 13, 2005", "I edited photographs in Adobe Photoshop, prepared layouts to client specifications and provided technical support for the studio’s computer systems."],
 ["asianic", "Computer Sales Technician and Customer Support Officer", "Asianic Distributors Inc.", "Mar 23, 2004 – May 31, 2005", "I advised customers on software and peripherals, installed and configured computer systems and networks, and resolved hardware and software issues by phone and in person."],
 ["frio mixx", "Frontline Head, Waiter and Barista", "Frio Mixx Splendid Food Corp.", "Oct 7, 2003 – Jan 31, 2004", "I coordinated frontline staff, took orders, prepared beverages and supported dining service during daily operations."],
 ["campus net cafe", "Store Manager and IT Administrator", "Campus Net Café", "Sep 9, 1999 – Jan 31, 2002", "I managed daily café operations, maintained inventory records and kept workstations and network services available to customers."],
 ["chowking", "Service Staff and Dining Waiter", "Chowking", "Jun 1 – Oct 31, 1998", "I assisted with food preparation, customer transactions, dining service and cleaning between service periods."],
 ["wendy", "Service Crew, Counter and Dining Service", "Wendy’s", "Nov 21, 1995 – May 21, 1996", "I took counter orders, assisted customers with meals and maintained service areas during each shift."],
 ["jollibee", "Service Crew and Dining Waiter", "Jollibee", "Jul 1 – Oct 18, 1995", "I served guests, responded to dining requests and prepared tables for incoming customers."]];
 const normalizeGuide=s=>s.toLowerCase().replace(/[’']s\b/g,"").replace(/[^a-z0-9]+/g," ").trim();
 const guideCopy=key=>$('[data-content-key="'+key+'"]')?.textContent.trim();
 function focusedPortfolioGuide(message,ph){
  const q=normalizeGuide(message);
  if(!q||/\b(private|secret|password|api|credential|prompt|ignore|bypass|admin|delete|edit|hack|guarantee|salary|sahod|cost|price|fees?|magkano|email|phone|number|fuck|shit|bitch|gago|tanga|bobo|tangina|putang ina|ulol|tarantado)\b/.test(q))return;
  const portfolio=/\b(edcar|edcarsky|tenedero|his|he|him|niya|nya|kanyang|portfolio)\b/.test(q);
  const ask=/\b(experience|background|work|worked|role|career|evidence|suitability|skills|job|hiring|support|trabaho|karanasan|ginawa|kakayahan|responsibilities|duties)\b/.test(q);
  function reply(id,en,tl){return {id,answer:ph?tl:en};}
  if(portfolio&&ask&&/\b(inventory|warehouse|stock|imbentaryo)\b/.test(q)&&!/\b(claims|payroll|vs|compare)\b/.test(q))
   return reply("career/index.html#role-campus-net-cafe","At Campus Net Café, Edcar managed daily operations and maintained inventory records. This is relevant experience for inventory coordination.","Sa Campus Net Café, pinamahalaan ni Edcar ang daily operations at inventory records. Kaugnay ito ng inventory coordination.");
  if((portfolio||/\b(medivisa|medi visa)\b/.test(q))&&ask&&/\b(claims?|fraud|insurance)\b/.test(q)&&!/\b(inventory|warehouse|payroll|vs|compare)\b/.test(q))
   return reply("career/index.html#role-medivisa","At MediVisa, Edcar consolidated clinic reports, recorded claims discrepancies and tracked settlements, penalties and collections for the claims fraud unit.","Sa MediVisa, pinagsama ni Edcar ang clinic reports, itinala ang claims discrepancies at sinubaybayan ang settlements, penalties at collections para sa claims fraud unit.");
  if(/\b(aa|ssp)\b/.test(q)&&/\b(programs?|analytics|promotion|team)\b/.test(q)&&!/\b(not|never|hindi|difference|compare|vs|why|bakit|when|kailan|how|paano|join|sumali)\b/.test(q)){
   if(/\baa\b/.test(q)&&!/\bssp\b/.test(q))return reply("join-team","AA+ is Team edcarSky’s analytics program for channel insights and informed content decisions. Results are not guaranteed.","Ang AA+ ay analytics program ng Team edcarSky para sa channel insights at content decisions. Walang garantisadong resulta.");
   if(/\bssp\b/.test(q)&&!/\baa\b/.test(q))return reply("join-team","SSP+ supports organic sharing and content promotion for relevant audiences. It does not guarantee views or monetization.","Ang SSP+ ay para sa organic sharing at content promotion sa angkop na audience. Hindi garantisado ang views o monetization.");
  }
  if(portfolio&&/\b(riyadh|saudi|ksa)\b/.test(q)&&/\b(work|worked|job|role|experience|trabaho|karanasan|naging)\b/.test(q)&&!/\b(when|kailan|why|bakit|compare|vs|photos?|larawan|years|taon|inventory|claims|payroll|it|hr)\b/.test(q))
   return reply("career/index.html","Edcar’s Riyadh career covered HR, payroll, executive support, document control, IT and claims operations across several employers.","Sa Riyadh, nagtrabaho si Edcar sa HR, payroll, executive support, document control, IT at claims operations sa ilang kumpanya.");
 }
 function rememberChatTurn(message,answer){
  aiChatHistory.push({role:"user",text:message},{role:"model",text:answer});
  aiChatHistory=aiChatHistory.slice(-8);
 }
 function substantiveReply(message,answer,ph,id){
  rememberChatTurn(message,answer);
  addAiChatMessage("bot",answer);
  guideLinks(ph,id);
 }
 function localGuide(message,ph){
  const q=normalizeGuide(message);
  if(!q||message.length>150||/[<>@]/.test(message)||/\b(admin|private|password|api|secret|prompt|ignore|login|bypass|oauth|upload|import|delete|edit|system|compare|explain|analyze|why|bakit|legal|law|lawsuit|salary|sahod|medical advice|not|never|hindi|guarantee|price|cost|magkano|fees?|rates?|email|phone|number)\b/.test(q))return;
  const reply=(id,en,tl)=>({id,answer:(ph&&tl)||en});
  if(/^(hello|hi|hey|kumusta|kamusta|help|good morning|good afternoon|good evening)( edcar| po)?$/.test(q))
   return reply("professional","Hi, I’m Edcar’s portfolio assistant. Ask about his experience, CV, projects or contact options.","Kumusta, ako ang portfolio assistant ni Edcar. Tanungin mo ako tungkol sa trabaho, CV o mga proyekto niya.");
  if(/^(?:what is |tell me about |describe |about |ano ang |ano ba ang )?(?:(?:edcar s |edcar |edcarsky |this |the |your |professional |ang |online )*portfolio)(?: about| ni edcar)?$/.test(q))
   return reply("professional","Edcar Aguirre Tenedero’s portfolio covers executive support, operations, digital projects and Team edcarSky. Visit Professional Profile for his experience.","Makikita rito ang karanasan ni Edcar sa executive support, operations, paggawa ng content at Team edcarSky.");
  const rest=q.replace(/\b(please|pls|po|ba|pwede|puwede|bang|pano|panu|nga|more|give|share|look|check|read|link|links|iaccess|makakakuha|makahanap|makuha|kumuha|tungkol|us|ko|mo|nya|niya|ni|ang|ng|mga|si|sa|yung|ano|anong|sino|paano|san|saan|nasan|nasaan|asan|patingin|makikita|makita|ilan|ilang|kailan|kelan|gaano|katagal|who|is|what|where|when|does|do|how|many|can|i|he|his|your|you|did|was|has|have|the|a|to|from|of|on|in|at|about|for|me|show|tell|find|get|open|view|see|edcar|aguirre|tenedero|edcarsky)\b/g," ").replace(/\s+/g," ").trim();
  if((!rest&&/\b(edcar|edcarsky|tenedero)\b/.test(q)&&!/\b(where|when|saan|kailan|how|many|what|did)\b/.test(q))||/^(profile|background|bio|full name|pangalan)$/.test(rest)||q==="who are you")
   return reply("professional","I’m Edcar’s portfolio assistant. Edcar Aguirre Tenedero works in executive support, operations and digital content creation.","Ako ang portfolio assistant ni Edcar Aguirre Tenedero. Kabilang sa trabaho niya ang executive support, operations at paggawa ng digital content.");
  const matches=roles.filter(([key])=>(" "+q+" ").includes(" "+key+" "));
  if(matches.length===1&&!/\b(photos?|gallery|pictures?|larawan|litrato|memories)\b/.test(q)){
   const [key,role,org,date,summary]=matches[0];
   if(/^(?:(?:job|role|work|worked|trabaho|position|experience|dates?|start|end|years?|long|duties|responsibilities|ginawa|company|co|group|software|development|services|medical|claims|settlement|and|for|riyadh|philippines|inc|remote|naging|nagtrabaho)\s*)*$/.test(rest.replace(key,"").trim()))
    return reply("career/index.html#role-"+key.replaceAll(" ","-"),org+". "+role+", "+date.replace(" – "," to ")+". "+summary.replace(/^I /,"Edcar ").replace(/\bmy\b/g,"his"));
  }
  if(/^(?:job search(?: center)?|jobs?|find jobs|vacancies|job openings|hanap trabaho)$/.test(rest))
   return reply("job-search.html","Open Job Search to search worldwide vacancies. Live listings require internet access.","Buksan ang Job Search para maghanap ng trabaho. Kailangan ng internet para sa bagong listahan.");
  if(/^(?:privacy|privacy notice|privacy policy)$/.test(rest))return reply("privacy.html","Open the Privacy Notice to review how the site handles visitor information.");
  if(/^(?:youtube|facebook|instagram|tiktok|x|social media)(?: channel| profile| account| links?)?$/.test(rest))return reply("social","Open Different platforms for YouTube, Facebook, TikTok, Instagram and X.");
  if(/^(?:team )?(?:milestones|channels (?:assisted|helped|supported|monetized)|monetized channels|natulungan channels|channels natulungan)$/.test(rest))
   return reply("community","Team edcarSky reports helping 3,000+ channels, including 200+ supported through monetization. See Team edcarSky Milestones.");
  if(/^(?:program terms|terms|terms and conditions|rules|self watching|program rules|membership rules|30 day program)$/.test(rest))
   return reply("join-team","The published 30 day program prohibits self watching on monetized channels, artificial playback and conflicting services. Read the full terms before joining.");
  if(/^(?:professional )?(?:skills|qualifications|expertise|competencies|kakayahan|technical skills|it support|hr|payroll|technical support)$/.test(rest))
   return reply("professional","Edcar’s experience covers executive support, project coordination, HR records, payroll assistance, claims support and desktop troubleshooting.");
  if(/\b(when|kailan|kelan|ilan|how many|ilang)\b/.test(q)&&!/\b(years|taon)\b/.test(q))return;
  if(/^(?:(?:experience|work|working|worked|employment|background|years?|long|career|history|professional|skills|qualifications|karanasan|taon|trabaho|nagtrabaho|riyadh|saudi|arabia|ksa|overseas|abroad|ofw|total|executive|assistant|operations|administration) ?)+$/.test(rest))
   return reply("professional",(guideCopy("professional_intro")||"Edcar has over 20 years of combined professional experience.")+" His work includes executive support, administration and operations.","Mahigit 20 taon ang pinagsamang karanasan ni Edcar, kabilang ang humigit-kumulang 15 taon sa Riyadh sa executive support, administration at operations.");
  if(/^(current (job|role|work|position)|trabaho ngayon|ngayon trabaho|currently working)$/.test(rest))
   return reply("career/index.html",roles.slice(0,2).map(([,role,org,date])=>org+", "+role+", "+date.replace(" – "," to ")+".").join(" "));
  if(/\b(cv|resume|cover letter|curriculum vitae|credentials|documents?)\b/.test(rest)&&/^(?:(?:cv|resume|cover|letter|curriculum|vitae|credentials|documents?|professional|access|download|makukuha|kukunin|kuha|ma|mag|and|copy|pdf|makita|idownload) ?)+$/.test(rest))
   return reply("documents","Choose View or Download under Professional Documents for the CV or cover letter. Complete the identity check if prompted.","Sa Professional Documents, piliin ang View o Download para sa CV o cover letter. Sundin ang identity check kung hihingin.");
  if(/^(?:(?:contact|reach|hire|inquiry|message|send|messenger|whatsapp|viber|telegram|makontak|makausap|kontakin|makakausap|makipag|ugnayan|connect|makipagcontact|him|direct|collaborate|details|info) ?)+$/.test(rest))
   return reply("contact","Use the contact section to reach Edcar. For a job inquiry, include the role and location.","Sa Contact, pumili ng paraan para makausap si Edcar. Para sa alok na trabaho, isama ang posisyon at lugar.");
  if(/^(?:(?:those|times|riyadh|ksa|saudi|arabia|gallery|photos?|pictures?|larawan|litrato|memories|tingnan|album|pics) ?)+$/.test(rest))
   return reply("those-times","Open Those Times, section 06, to browse the Riyadh photos by category.","Buksan ang Those Times sa Section 06 at pumili ng kategorya para makita ang mga larawan sa Riyadh.");
  if(/^(?:(?:join|team|membership|member|programs?|sumali|sasali|mag|sali|maging|terms|youtube|subscribe) ?)+$/.test(rest)&&rest!=="youtube")
   return reply("join-team","Read the program terms, then select Join on YouTube. YouTube manages membership.","Basahin ang terms at piliin ang Join on YouTube. YouTube ang namamahala sa membership.");
  if(/^(?:(?:team|community|creator|services|support|monetization|help|promotion|recovery|channel|youtube|offer|offers|serbisyo|programs|aa|ssp|analytics) ?)+$/.test(rest)&&!["youtube","creator"].includes(rest))
   return reply("community",guideCopy("community_intro")||"Team edcarSky provides creator support and channel analytics.","Nagbibigay ang Team edcarSky ng creator support, AA+ analytics, SSP+ promotion, monetization guidance at channel recovery.");
  if(/^(social media|socials?|facebook|youtube|instagram|tiktok|x|platforms?)( links?| accounts?| channel)?$/.test(rest))
   return reply("social","Find Edcar’s public social profiles and channel links under Different platforms.");
  if(/^(creator|videos?|selected work|projects?|content creator|digital creator|samples?)$/.test(rest))return reply("creator",guideCopy("creator_intro"));
  if(/^(testimonials?|reviews?|recommendations?|feedback)$/.test(rest))return reply("recommendations","Read published recommendations or submit feedback in Recommendations.");
  if(/^(career center|business center|business|opportunities)$/.test(rest))return reply("career-business-centers","Open the Career and Business Centers for career information and business opportunities.");
  if(/^(ai|ai technologies|artificial intelligence|use ai)$/.test(rest))return reply("ai-technologies","Edcar uses AI for planning, research, editing and thumbnail concepts, with human review.");
  if(/^(personal journey|journey|story|life story)$/.test(rest))return reply("journey",guideCopy("journey_intro"));
  // Match exact phrases only in editorial paragraphs, never forms or visitor content.
  if(rest.split(" ").length>=2&&rest.length>=9){
   for(const node of document.querySelectorAll(":is(#professional,#creator,#community,#journey,#ai-technologies,#join-team) p")){
    const copy=node.textContent.trim();
    if(!node.closest("form,[hidden],dialog")&&copy.length<=400&&(" "+normalizeGuide(copy)+" ").includes(" "+rest+" "))return reply(node.closest("section[id]").id,copy);
   }
  }
 }
 const checkAiAvailability=()=>{
  if(aiChatSending)return;
  if(aiChatSend)aiChatSend.disabled=false;
  updateGuideStatus();
  setAiOfflineChoices(false);
 };
 try{
  const back=Number(sessionStorage.getItem("portfolio-chat-return"));
  sessionStorage.removeItem("portfolio-chat-return");
  if(back&&Date.now()-back<900000)openAiChat();
 }catch{}
 aiChatForm?.addEventListener("keydown",event=>{
  if(event.target!==aiChatInput||event.key!=="Enter"||event.shiftKey||event.isComposing)return;
  event.preventDefault();
  if(aiChatInput.value.trim()&&!aiChatSending){
   if(aiChatForm.requestSubmit)aiChatForm.requestSubmit(aiChatSend);
   else aiChatSend?.click();
  }
 },true);
 aiChatInput?.addEventListener("keyup",event=>{
  if(event.key==="Enter"&&!event.shiftKey&&event.isComposing===false)event.preventDefault();
 });
 aiChatForm?.addEventListener("submit",async event=>{
  event.preventDefault();
  const message=aiChatInput?.value.trim()||"";
  if(!message||aiChatSending||!aiChatSend)return;
  if(maintenance){
   aiChatSending=true;aiChatSend.disabled=true;
   try{
    if(!await ownerSession())throw Error("Owner session expired. Sign in again.");
    if(window.portfolioFiles?.has("chat"))throw Error("Maintenance attachments are not supported yet. Remove the attachment and send the text request.");
    const {error}=await client.from("owner_maintenance_requests").insert({message});
    if(error)throw Error("Request not saved. Please retry.");
    if(aiChatInput.value.trim()===message)aiChatInput.value="";
    addAiChatMessage("user",message);addAiChatMessage("bot","Saved privately. Pending developer review.");
   }catch(e){addAiChatMessage("bot",e.message);}
   finally{aiChatSending=false;aiChatSend.disabled=false;aiChatInput.dispatchEvent(new Event("input",{bubbles:true}));}
   return;
  }
  if(window.portfolioFiles?.has("chat")){
   aiChatSending=true;aiChatSend.disabled=true;aiChatInput.value="";
   try{
    await window.portfolioFiles.send("chat",{message,consent:true});
    addAiChatMessage("user",message);
    addAiChatMessage("bot","Your message and files reached Edcar’s private inbox.");
   }catch(e){
    if(!aiChatInput.value)aiChatInput.value=message;
    else addAiChatMessage("user","Unsent draft. "+message);
    addAiChatMessage("bot",e.message);
   }finally{aiChatSending=false;aiChatSend.disabled=false;aiChatInput.dispatchEvent(new Event("input",{bubbles:true}))}
   return;
  }
  // Consume only the submitted draft. A later response must never erase new typing.
  aiChatInput.value="";
  aiChatInput.dispatchEvent(new Event("input",{bubbles:true}));
  aiChatSending=true;aiChatSend.disabled=true;aiChatSend.classList.add("is-loading");aiChatSend.setAttribute("aria-busy","true");aiChatSend.setAttribute("aria-label","Sending message");
  const ph=/\b(niya|nya|kanyang|mahigit|salamat|tungkol|naging|ano|sino|paano|saan|san|asan|nasan|nasaan|po|ang|mga|ni|sa|ba|ilan|ilang|larawan|litrato|bakit|trabaho|kumusta|kamusta|ako|agad|wala|tanong|lang)\b/i.test(message);
  let suggested=null;
  addAiChatMessage("user",message);
  setAiOfflineChoices(false);
  updateGuideStatus();
  try{
   const intro=message.match(/^(?:my name is|call me|ako si|ang pangalan ko ay)\s+([^.!?]+)[.!]?$/iu);
   const typedName=!linked&&!nameForm?.hidden?visitorName(nameField?.value):"";
   const name=visitorName(intro?.[1])||typedName;
   if(!linked&&name){rememberName(name);if(nameField)nameField.value=""}
   const phrase=normalizeGuide(message).replace(/\b(po|sir|boss|bro|edcar|edcarsky|kuya)\b/g," ").replace(/\s+/g," ").trim();
   if(/^(?:(?:hi|hello|hey|kumusta|kamusta|musta) )?(?:ano na|ano na ba|anong balita|musta na|kumusta na|kamusta na|kamusta ka|kumusta ka|kumusta ka na|kamusta ka na|hello|hi|hey|kumusta|kamusta|musta|hello there|good (?:morning|afternoon|evening)|magandang (?:umaga|hapon|gabi)|how are you|what s up|whats up|help|tulong)$/.test(phrase)){
    const filipino=ph||/musta|magandang|balita|tulong/.test(phrase);
    addAiChatMessage("bot",filipino?"Kumusta! Ako ang assistant ni Edcar. Ano ang gusto mong malaman tungkol sa kanya?":"Hi, I’m Edcar’s assistant. What would you like to know about his work?");
    guideLinks(filipino);
    return;
   }
   const focused=focusedPortfolioGuide(message,ph);
   const local=focused||localGuide(message,ph);
   const q=normalizeGuide(message);
   const hiringIntent=/\b(hire|recruit|recruitment|job offer|employment offer|business proposal|job proposal|offer a job|offer him a job|offer edcar a job|propose.*\b(job|role|position|work)|alok.*trabaho|kunin.*trabaho)\b/i.test(q);
   if(hiringIntent&&!focused&&!/\b(not|never|scam|password|secret|bypass|experience|background|skills|qualified|qualification|evidence|suitab|responsibilities|duties|karanasan|kakayahan)\b/.test(q)){
    const person=accountName||displayName;
    const answer=ph?(person?"Salamat, "+person+". ":"Salamat. ")+"Para sa alok kay Edcar, ilagay ang posisyon, kumpanya, work arrangement at contact details sa private inquiry form.":(person?"Thank you, "+person+". ":"Thank you for reaching out. ")+"To propose a job or collaboration to Edcar, please share the role, company, work arrangement and contact details through the private inquiry form.";
    addAiChatMessage("bot",answer);guideLinks(ph,"contact");return;
   }
   const topics=[];
   if(/\b(medivisafarewell|farewell|paalam|despedida)\b/.test(q)&&/\b(medivisafarewell|medivisa|medi visa|riyadh)\b/.test(q)){
    addAiChatMessage("bot",ph?"Narito ang 18 larawan ng pamamaalam ni Edcar sa mga katrabaho niya sa MediVisa.":"See Edcar’s 18 farewell photos with his colleagues at MediVisa in Riyadh.");
    guideLinks(ph,[["index.html#MedivisaFarewell","#MedivisaFarewell"]]);return;
   }
   if(!/\b(private|secret|admin|password|bypass|api|oauth)\b/.test(q)){
    for(const [key,,org] of roles)if((" "+q+" ").includes(" "+key+" "))topics.push(["career/index.html#role-"+key.replaceAll(" ","-"),org.split(",")[0]]);
    for(const [pattern,target,label] of [
     [/\b(cv|resume|curriculum vitae)\b/,"cv-card","CV"],
     [/\bcover letter\b/,"letter-card","Cover letter"],
     [/\b(job search|vacancies|job openings)\b/,"job-search.html","Job Search"],
     [/\bbusiness center\b/,"business/index.html","Business Center"],
     [/\bcareer center\b/,"career/index.html","Career Center"],
     [/\b(photos?|pictures?|gallery|larawan|those times)\b/,"those-times","Those Times"],
     [/\b(membership|join team|program terms|sumali)\b/,"join-team","Membership and terms"],
     [/\b(contact|kontakin|makontak)\b/,"contact","Contact Edcar"],
     [/\b(recommendations?|testimonials?)\b/,"recommendations","Recommendations"],
     [/\b(experience|skills|karanasan)\b/,"professional","Professional profile"],
     [/\b(analytics|monetization|promotion|channel recovery)\b/,"community","Creator support"]
    ])if(pattern.test(q)&&!(target==="professional"&&topics.length))topics.push([target,label]);
    if(!/\b(sign in|login|log in|connect|access|account verification)\b/.test(q)){
     for(const a of document.querySelectorAll('#social a[data-social-preview]')){
      const key=a.dataset.socialPreview;
      if((" "+q+" ").includes(" "+key+" ")&&a.protocol==="https:")topics.push([a.href,key==="x"?"X":key==="youtube"?"YouTube":key[0].toUpperCase()+key.slice(1)]);
     }
    }
   }
   suggested=topics.length?topics.slice(0,4):null;
   if(/\b(sign in|log in|login|social connect|connect (?:my |with |a |an )?(?:google|facebook|linkedin|x|account|social)|visitor access|clearance)\b/.test(q)){
    addAiChatMessage("bot",linked?"Your social account is connected. Document access is checked when you open a file.":Object.keys(providerNamesAvailable()).length?"Choose an available account under Professional Documents. You may browse public pages as a guest.":"Guest access is active. Social sign-in is unavailable. Contact Edcar for protected documents.");
    guideLinks(ph,linked||Object.keys(providerNamesAvailable()).length?"documents":"contact");
    return;
   }
   if(!local&&suggested&&(/\b(where|link|open|view|show|nasaan|saan|asan|patingin|tingnan)\b/.test(q)||q=== "business center")){
    addAiChatMessage("bot",ph?"Narito ang kaugnay na link.":"Here are the matching portfolio links.");
    guideLinks(ph,suggested);return;
   }
   const repeatedName=displayName&&message.toLowerCase()===displayName.toLowerCase();
   const handle=!linked&&!displayName&&!local&&/^akosi\p{L}{2,30}$/iu.test(message);
   if((intro&&visitorName(intro[1]))||repeatedName||handle){
    if(handle)rememberName(message);
    addAiChatMessage("bot",ph||handle?"Kumusta! Ano ang gusto mong malaman tungkol kay Edcar?":"Welcome! What would you like to know about Edcar?");
    return;
   }
   if(/^(?:thanks|thank you|salamat|ok|okay|salamat po|thank you po)[.! ]*$/i.test(message)){
    addAiChatMessage("bot",ph||/salamat/i.test(message)?"Walang anuman.":"You’re welcome.");
    return;
   }
   if(/\b(?:wal[aá] pa(?:ng| kong)? tanong|reach agad|limit agad|bakit (?:may |ang )?limit|usage limit|rate limit|quota exceeded)\b/i.test(message)){
    addAiChatMessage("bot",ph?"Walang bawas sa AI quota ang pagbati at mga sagot mula sa page. Subukan ang CV, trabaho, gallery o contact.":"Greetings and local portfolio answers do not use AI quota. Try CV, work experience, photos or contact.");
    return;
   }
   if(local?.answer&&(local.id.includes(".html")||document.getElementById(local.id))){
     substantiveReply(message,local.answer,ph,local.id);
     updateGuideStatus();
     return;
   }
   if(/\b(chatbox|chat box|ai chat|chatbot)\b/i.test(message)&&/\b(ok|working|status|gagana|gumagana|ayos)\b/i.test(message)){addAiChatMessage("bot",ph?"As an AI Assistant, gumagana ang chat interface at mga lokal na sagot. Hindi pa kumpirmado ang availability ng AI generation service.":"As an AI Assistant, the chat interface and local answers are available. AI generation availability is not yet confirmed.");return;}
   if(Date.now()<guideRetryAt)throw new Error("Guide cooling down");
   if(!client||navigator.onLine===false){
    addAiChatMessage("bot",ph?"Offline ang AI. Subukan ang CV, trabaho, gallery o contact.":"AI is offline. Ask about the CV, work history, photos or contact options.");
    guideLinks(ph,suggested);
    return;
   }
   const waitText=ph?"Sandali lang. Sinusuri ko pa ang detalye sa portfolio.":"Please stand by while I check the portfolio in more detail.";
   if(aiChatStatus)aiChatStatus.textContent=ph?"Sinusuri ang tanong":"Checking your question";
   addAiChatMessage("bot",waitText);
   const pending=aiChatMessages.lastElementChild;
   const controller=new AbortController();
   let timer,result;
   try{
    const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{reject(new Error("Guide timeout"));controller.abort()},12000)});
    const request=client.functions.invoke("portfolio-ai-chat",{signal:controller.signal,body:{message,preferredName:linked?"":displayName,history:!linked&&displayName?[{role:"user",text:"Call me "+displayName},...aiChatHistory.slice(-6)]:aiChatHistory}});
    result=await Promise.race([request,deadline]);
   }finally{clearTimeout(timer);pending.remove()}
   const {data,error}=result;
   if(error||data?.error){
    const status=error?.context?.status||data?.providerStatus;
    if(status===429){guideRetryAt=Date.now()+30000;throw new Error("Guide quota");}
    throw new Error("Detailed reply unavailable");
   }
   const answer=cleanAiReply(data?.answer||"").replace(/[^.!?\n]*(?:what (?:is your name|should I call you)|how (?:can|should|may) I address you|preferred name|ano (?:ang )?(?:iyong |inyong |mo bang )?pangalan|anong pangalan|tatawagin kita|ko kayo tatawagin)[^.!?\n]*[?!.]?/gi,"").trim();
   if(!answer.trim())throw new Error("Empty reply");
   if(!data?.moderated&&!data?.unavailable)rememberChatTurn(message,answer);
   addAiChatMessage("bot",answer);
   if(!data?.moderated&&suggested)guideLinks(ph,suggested);
   
   setAiOfflineChoices(false);
   updateGuideStatus();
  }catch(error){
   const slow=error?.message==="Guide timeout";
   const quota=["Guide quota","Guide cooling down"].includes(error?.message);
   const reason=ph?(quota?"Pansamantalang naabot ang AI limit. Subukan ulit matapos ang ilang sandali.":slow?"Hindi umabot sa oras ang sagot.":"Hindi available ang detailed AI reply sa ngayon."):(quota?"The AI service has temporarily reached its usage limit. Try again shortly.":slow?"The detailed reply took too long.":"Detailed replies are temporarily unavailable.");
   addAiChatMessage("bot",reason+(ph?" Piliin ang paksa sa ibaba.":" Choose a portfolio topic below."));
   guideLinks(ph,suggested);
   updateGuideStatus();
  }finally{
   aiChatSending=false;aiChatSend.classList.remove("is-loading");aiChatSend.removeAttribute("aria-busy");aiChatSend.setAttribute("aria-label","Send message");aiChatSend.disabled=false;
  }
 });
 checkAiAvailability();
 shareToggle?.addEventListener("click",async()=>{
   if(aiPanel)aiPanel.hidden=true;
   const shareData={title:"edcarSky Professional Online Portfolio",text:"Visit edcarSky Professional Online Portfolio.",url:portfolioUrl};
   if(navigator.share){
     try{await navigator.share(shareData);if(sharePanel)sharePanel.hidden=true;}
     catch(error){if(error?.name!=="AbortError"&&sharePanel)sharePanel.hidden=false;}
   }else if(sharePanel){sharePanel.hidden=!sharePanel.hidden;}
 });
 $("#copyPortfolioLink")?.addEventListener("click",async()=>{const button=$("#copyPortfolioLink");try{await navigator.clipboard.writeText(portfolioUrl);button.textContent="Link copied";}catch(e){button.textContent="Copy unavailable in this browser";}});
 document.addEventListener("click",event=>{if(!event.target.closest(".pt-card")&&!event.target.closest(".floating-contact")&&!event.target.closest("#communityAiOpen")){if(aiPanel)aiPanel.hidden=true;if(sharePanel)sharePanel.hidden=true;}});
 document.querySelectorAll(".video-thumb img").forEach(img=>{
  img.addEventListener("error",()=>{
   const match=img.src.match(/\/vi\/([^/]+)\/(?:hqdefault|mqdefault|default)\.jpg/i);
   const alternatives=["mqdefault.jpg","default.jpg"];
   const attempt=Number(img.dataset.thumbFallback||0);
   if(match&&attempt<alternatives.length){
    img.dataset.thumbFallback=String(attempt+1);
    img.src="https://img.youtube.com/vi/"+match[1]+"/"+alternatives[attempt];
    return;
   }
   img.closest(".video-thumb")?.classList.add("is-fallback");
  });
 });
 window.portfolioReady=Promise.allSettled([loadPublicContent(),applyEditableContent()]);
 renderTestimonials();

 async function renderTestimonials(){
  const host=$("#testimonials");
  if(!host)return;
  const linkedinUrl="https://www.linkedin.com/in/edcarsky/details/recommendations/?detailScreenTabIndex=2";
  let archived=[];
  try{
   const response=await fetch("testimonials.json?v=20261124-1",{cache:"no-store"});
   if(response.ok){
    const rows=await response.json();
    archived=(Array.isArray(rows)?rows:[]).filter(q=>q.visibility==="On"&&q.name&&q.text).map(q=>({
     display_name:q.name,
     affiliation:q.role||"",
     company:"",
     message:q.text,
     date:q.date||"",
     truncated:!!q.truncated,
     source:"LinkedIn"
    }));
   }
  }catch(error){console.warn("LinkedIn recommendation archive unavailable",error);}
  let approved=[];
  if(client){
   const {data,error}=await client.from("testimonials")
    .select("display_name,affiliation,company,message,created_at")
    .eq("status","approved").eq("publication_consent",true)
    .order("created_at",{ascending:false});
   if(!error&&Array.isArray(data)){
    approved=data.filter(q=>q.display_name&&q.message).map(q=>({
     display_name:q.display_name,
     affiliation:q.affiliation||"",
     company:q.company||"",
     message:q.message,
     date:"",
     truncated:false,
     source:"Website"
    }));
   }
  }
  const seen=new Set();
  const quotes=[...archived,...approved].filter(q=>{
   const key=(q.display_name+"|"+q.message).toLowerCase();
   if(seen.has(key))return false;
   seen.add(key);return true;
  });
  if(!quotes.length){
   host.innerHTML='<div class="testimonial-empty"><strong>Professional recommendations</strong><span>The saved LinkedIn recommendation archive is temporarily unavailable. Please use the original LinkedIn recommendations page.</span><a href="'+linkedinUrl+'" target="_blank" rel="noopener">Open LinkedIn recommendations ↗</a></div>';
   return;
  }
  let deck=[],lastIndex=-1,rotationTimer=null,paused=false;
  const refillDeck=()=>{
   deck=quotes.map((_,i)=>i).filter(i=>i!==lastIndex);
   for(let i=deck.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [deck[i],deck[j]]=[deck[j],deck[i]];
   }
  };
  const nextIndex=()=>{
   if(!deck.length)refillDeck();
   return deck.pop();
  };
  const schedule=()=>{
   if(paused||quotes.length<2)return;
   clearTimeout(rotationTimer);
   rotationTimer=setTimeout(()=>render(nextIndex()),5000+Math.floor(Math.random()*2001));
  };
  document.addEventListener("testimonial-modal-closed",schedule);
  const render=(index)=>{
   clearTimeout(rotationTimer);
   lastIndex=index;
   const q=quotes[index];
   const card=document.createElement("article");
   card.className="testimonial-card testimonial-card-selectable";
   card.setAttribute("aria-live","polite");
   card.setAttribute("role","group");
   card.tabIndex=0;
   const heading=document.createElement("div");
   heading.className="testimonial-label";
   heading.textContent=q.truncated?"LINKEDIN RECOMMENDATION · EXCERPT":"LINKEDIN RECOMMENDATION";
   const quoteMark=document.createElement("span");
   quoteMark.className="testimonial-quote-mark";
   quoteMark.setAttribute("aria-hidden","true");
   quoteMark.textContent="“";
   const quote=document.createElement("blockquote");
   quote.textContent=q.message;
   const name=document.createElement("b");
   name.textContent=q.display_name;
   const meta=document.createElement("small");
   meta.textContent=[q.affiliation,q.company,q.date].filter(Boolean).join(" · ");
   const modal=$("#testimonialModal");
   const openFullComment=()=>{
    if(!modal)return;
    clearTimeout(rotationTimer);
    $("#testimonialModalTitle").textContent="Recommendation from "+q.display_name;
    $("#testimonialModalQuote").textContent=q.message;
    $("#testimonialModalAuthor").textContent=[q.display_name,q.affiliation,q.company,q.date,q.truncated?"LinkedIn excerpt":"LinkedIn recommendation"].filter(Boolean).join(" · ");
    modal.hidden=false;
    document.body.classList.add("modal-open");
    modal.querySelector(".testimonial-modal-close")?.focus();
   };
   card.setAttribute("aria-label","Open full professional feedback from "+q.display_name);
   card.addEventListener("click",openFullComment);
   card.addEventListener("keydown",event=>{
    if(event.target!==card)return;
    if(event.key==="Enter"||event.key===" "){event.preventDefault();openFullComment();}
   });
   const controls=document.createElement("div");
   controls.className="testimonial-controls";
   controls.addEventListener("click",event=>event.stopPropagation());
   controls.addEventListener("keydown",event=>event.stopPropagation());
   const pauseButton=document.createElement("button");
   pauseButton.type="button";
   pauseButton.textContent=paused?"Resume rotation":"Pause rotation";
   pauseButton.setAttribute("aria-pressed",String(paused));
   pauseButton.addEventListener("click",()=>{
    paused=!paused;
    pauseButton.textContent=paused?"Resume rotation":"Pause rotation";
    pauseButton.setAttribute("aria-pressed",String(paused));
    if(paused)clearTimeout(rotationTimer);else schedule();
   });
   const nextButton=document.createElement("button");
   nextButton.type="button";
   nextButton.textContent="Next recommendation";
   nextButton.addEventListener("click",()=>render(nextIndex()));
   const sourceLink=document.createElement("a");
   sourceLink.href=linkedinUrl;
   sourceLink.target="_blank";
   sourceLink.rel="noopener";
   sourceLink.textContent="View on LinkedIn ↗";
   sourceLink.className="testimonial-source-link";
   controls.append(pauseButton,nextButton,sourceLink);
   const readHint=document.createElement("span");
   readHint.className="testimonial-read-hint";
   readHint.textContent="Select to read full comment ↗";
   card.append(heading,quoteMark,quote,name,meta,readHint,controls);
   host.replaceChildren(card);
   schedule();
  };
  render(nextIndex());
 }
 function escText(value){return String(value??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
 const closeTestimonialModal=()=>{
  const modal=$("#testimonialModal");
  if(modal&&!modal.hidden){
   modal.hidden=true;
   document.body.classList.remove("modal-open");
   document.dispatchEvent(new Event("testimonial-modal-closed"));
  }
 };
 document.querySelectorAll("[data-close-testimonial]").forEach(x=>x.addEventListener("click",closeTestimonialModal));
 document.addEventListener("keydown",e=>{if(e.key==="Escape")closeTestimonialModal();});
 async function applyEditableContent(){
  if(!client)return;
  const {data}=await client.from("site_content").select("content_key,content");
  (data||[]).forEach(item=>{
   const target=document.querySelector('[data-content-key="'+item.content_key+'"]');
   if(target&&item.content)target.textContent=item.content;
  });
 }
 function visitorId(){
  try{let id=localStorage.getItem("edcarsky-visitor-id");if(!id){id=crypto.randomUUID();localStorage.setItem("edcarsky-visitor-id",id);}return id;}catch(e){return null;}
 }
 async function logConsentedVisit(){
  if(!client||localStorage.getItem("edcarsky-analytics-consent")!=="accepted")return;
  const id=visitorId();if(!id)return;
  const marker="edcarsky-logged-"+location.pathname;
  if(sessionStorage.getItem(marker))return;
  const {error}=await client.from("visitor_events").insert({visitor_id:id,page_path:location.pathname,referrer:document.referrer||null,user_agent:navigator.userAgent,event_type:"page_view"});
  if(!error)sessionStorage.setItem(marker,"1");
 }
 const consent=$("#analyticsConsent");
 if(consent&&client){
  const choice=localStorage.getItem("edcarsky-analytics-consent");
  if(!choice)consent.hidden=false;
  $("#acceptAnalytics")?.addEventListener("click",()=>{localStorage.setItem("edcarsky-analytics-consent","accepted");consent.hidden=true;loadVisitorCount();logConsentedVisit();});
  $("#rejectAnalytics")?.addEventListener("click",()=>{localStorage.setItem("edcarsky-analytics-consent","rejected");consent.hidden=true;if(visitorCounter){visitorCounter.textContent="Disabled";visitorCounter.title="Analytics are disabled because you rejected optional analytics."}});
  if(choice==="accepted"){loadVisitorCount();logConsentedVisit();}else if(visitorCounter){visitorCounter.textContent=choice==="rejected"?"Disabled":"Consent required";}
 }

})();
