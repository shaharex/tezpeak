import type { APIRoute } from 'astro'
import { getSecret } from 'astro:env/server'
import { apps, validReply } from '../../enquiry'
import { services } from '../../i18n'

export const prerender = false

function json(body:object,status=200) {
  return Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
}

// Small, bounded per-process limit. Use the server's address, never a client-supplied IP.
const attempts=new Map<string,{until:number; count:number}>()
function allow(address:string) {
  const now=Date.now()
  const previous=attempts.get(address)
  if(previous && previous.until>now) return ++previous.count<=5
  if(attempts.size>=5000) {
    for(const [ip,record] of attempts) if(record.until<=now) attempts.delete(ip)
    if(attempts.size>=5000) return false
  }
  attempts.set(address,{until:now+60000,count:1})
  return true
}

async function sheets(action:'status'|'submit', row?:Record<string,string>) {
  const url=getSecret('GOOGLE_SCRIPT_URL')?.trim()
  const secret=getSecret('GOOGLE_SCRIPT_SECRET')?.trim()
  if(!url || !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url) || !secret || secret.length<32) return false
  try {
    const response=await fetch(url,{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action,secret,row}),signal:AbortSignal.timeout(action==='status' ? 7000 : 12000),
    })
    if(!response.ok) return false
    const result=await response.json()
    return result.ok===true && (action==='status' ? result.verified===true : result.id===row?.id)
  } catch {
    return false
  }
}

// Share a verification request across concurrent visitors. Apps Script also
// checks the saved test row on every write, even during the cache lifetime.
let verification:Promise<boolean> | undefined
let expires=0
function verified() {
  if(!verification || Date.now()>expires) {
    expires=Date.now()+300000
    verification=sheets('status').then(ok=>{
      if(!ok) expires=Date.now()+15000
      return ok
    })
  }
  return verification
}
export const GET:APIRoute = async () => json({live:await verified()})

async function parse(request:Request) {
  if(!request.body || Number(request.headers.get('content-length'))>20000) return
  const reader=request.body.getReader()
  const decoder=new TextDecoder()
  let body='', size=0
  while(true) {
    const {done,value}=await reader.read()
    if(done) break
    size+=value.length
    if(size>20000) { await reader.cancel(); return }
    body+=decoder.decode(value,{stream:true})
  }
  const data=JSON.parse(body+decoder.decode())
  if(!data || typeof data!=='object' || Array.isArray(data)) return
  const field=(key:string):string=>typeof data[key]==='string' ? data[key].trim() : ''
  const id=field('id'), direction=field('direction'), name=field('name')
  const channel=field('channel'), app=field('app'), contact=field('contact')
  const message=field('message'), consent=field('consent')
  if(data.website!=='' || consent!=='yes' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) return
  if(!services.some(key=>key===direction) || !name || name.length>100 || message.length>2400) return
  if(channel==='messenger' ? !apps.some(key=>key===app) : channel!=='email' || app) return
  if(!validReply(app || channel,contact)) return
  return {id,direction,name,channel,app,contact,message,consent}
}

export const POST:APIRoute = async ({request,url,clientAddress})=>{
  const origin=request.headers.get('origin')
  if((origin && origin!==url.origin) || request.headers.get('sec-fetch-site')==='cross-site') return json({ok:false},403)
  if(request.headers.get('content-type')?.split(';')[0]!=='application/json') return json({ok:false},415)
  if(!allow(clientAddress)) return json({ok:false},429)
  const row=await parse(request).catch(()=>undefined)
  if(!row) return json({ok:false},400)
  if(!await verified()) return json({ok:false},503)
  if(!await sheets('submit',row)) return json({ok:false},502)
  return json({ok:true,id:row.id})
}
