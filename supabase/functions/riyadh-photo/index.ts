const headers = {
 'Access-Control-Allow-Origin':'https://edcarsky.github.io',
 'Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type',
 'Access-Control-Allow-Methods':'POST, OPTIONS', 'Cache-Control':'no-store'
}
Deno.serve(async req=>{
 if(req.method==='OPTIONS') return new Response('ok',{headers})
 const fail=(status:number)=>Response.json({error:'Photo unavailable'},{headers,status})
 try {
  if(req.method!=='POST') return fail(405)
  const owner=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/is_portfolio_owner',{
   method:'POST',headers:{apikey:Deno.env.get('SUPABASE_ANON_KEY')!,Authorization:req.headers.get('authorization')||'', 'Content-Type':'application/json'},body:'{}'
  })
  if(!owner.ok||await owner.json()!==true) return fail(403)
  const {baseUrl,token}=await req.json()
  const url=new URL(baseUrl)
  if(url.protocol!=='https:'||!/^lh[0-9]+\.googleusercontent\.com$/.test(url.host)||url.username||url.password||url.search||url.hash||!token) return fail(400)
  url.pathname+='=w2048-h2048'
  const photo=await fetch(url,{redirect:'error',headers:{Authorization:'Bearer '+token}})
  const type=photo.headers.get('content-type')||''
  if(!photo.ok||!/^image\/(jpeg|png|webp|avif|gif)$/i.test(type)) return fail(photo.status===401?401:422)
  return new Response(photo.body,{headers:{...headers,'Content-Type':'application/octet-stream'}})
 } catch {return fail(502)}
})