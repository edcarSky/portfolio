(()=>{
const cfg=window.PORTFOLIO_CONFIG||{},$=s=>document.querySelector(s);
const ready=cfg.SUPABASE_URL&&cfg.SUPABASE_ANON_KEY&&window.supabase;
const sb=ready?window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
if(!sb){$("#loginMessage").textContent="Supabase configuration is missing.";$("#login").disabled=true;return;}
async function render(){
$("#loadStatus").textContent="Loading editable text...";
const {data,error}=await sb.from("site_content").select("content_key,section_name,field_label,content,max_chars").order("section_name").order("field_label");
if(error){$("#loadStatus").textContent="Could not load text fields: "+error.message;return;}
const groups=new Map();
(data||[]).forEach(x=>{if(!groups.has(x.section_name))groups.set(x.section_name,[]);groups.get(x.section_name).push(x);});
$("#editorSections").innerHTML=[...groups.entries()].map(([name,items])=>'<section class="editor-section"><h2>'+esc(name)+'</h2><p>Text fields only. Each field saves independently.</p><div class="fields">'+items.map(x=>'<div class="field"><label for="field-'+esc(x.content_key)+'">'+esc(x.field_label)+'</label><textarea id="field-'+esc(x.content_key)+'" data-key="'+esc(x.content_key)+'" maxlength="'+Number(x.max_chars)+'">'+esc(x.content)+'</textarea><small><span data-count="'+esc(x.content_key)+'">'+String(x.content||"").length+'</span> / '+Number(x.max_chars)+' characters</small><button type="button" class="button button-dark" data-save="'+esc(x.content_key)+'">Save text</button><span class="status" data-status="'+esc(x.content_key)+'"></span></div>').join("")+'</div></section>').join("");
 document.querySelectorAll("textarea[data-key]").forEach(field=>{field.dataset.original=field.value;});
$("#loadStatus").textContent=(data||[]).length+" editable text fields loaded.";
}
async function check(){
 const {data:{session}}=await sb.auth.getSession();
 if(!session){$("#loginPanel").hidden=false;$("#editorRoot").hidden=true;return;}
 const {data:allowed,error}=await sb.rpc("is_portfolio_owner");
 if(error||allowed!==true){
  await sb.auth.signOut();
  $("#loginPanel").hidden=false;$("#editorRoot").hidden=true;
  $("#loginMessage").textContent="This account is not authorized to edit the portfolio.";
  return;
 }
 $("#loginPanel").hidden=true;$("#editorRoot").hidden=false;await render();
}
$("#login").addEventListener("click",async()=>{const {error}=await sb.auth.signInWithPassword({email:$("#email").value,password:$("#password").value});$("#loginMessage").textContent=error?error.message:"Signed in.";if(!error)await check();});
$("#logout").addEventListener("click",async()=>{await sb.auth.signOut();location.href="admin.html";});
$("#editorSections").addEventListener("input",e=>{
 const t=e.target;
 if(!t.matches("textarea[data-key]"))return;
 const n=document.querySelector('[data-count="'+CSS.escape(t.dataset.key)+'"]');
 if(n)n.textContent=t.value.length;
 const s=document.querySelector('[data-status="'+CSS.escape(t.dataset.key)+'"]');
 if(s)s.textContent=t.value===t.dataset.original?"":" Unsaved changes";
});
$("#editorSections").addEventListener("click",async e=>{
 const b=e.target.closest("[data-save]");if(!b)return;
 const key=b.dataset.save;
 const field=document.querySelector('textarea[data-key="'+CSS.escape(key)+'"]');
 const status=document.querySelector('[data-status="'+CSS.escape(key)+'"]');
 if(!field||!status)return;
 b.disabled=true;status.textContent=" Saving...";
 try{
  const {error}=await sb.from("site_content").update({content:field.value,updated_at:new Date().toISOString()}).eq("content_key",key);
  if(error)throw error;
  const {data, error:verifyError}=await sb.from("site_content").select("content").eq("content_key",key).maybeSingle();
  if(verifyError)throw verifyError;
  if(!data||data.content!==field.value)throw new Error("Saved value could not be verified. Your text remains in the editor.");
  field.dataset.original=field.value;
  status.textContent=" Saved and verified";
 }catch(error){
  status.textContent=" Save failed: "+String(error?.message||error)+". Your text remains in the editor.";
 }finally{
  b.disabled=false;
 }
});
sb.auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT")location.href="admin.html";});
check();
})();