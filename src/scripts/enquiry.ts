import { validReply } from '../enquiry'

const slot = document.querySelector<HTMLElement>('.sheet-slot')!
const sheet = document.querySelector<HTMLDialogElement>('.contact-sheet')!
const paper = slot.querySelector<HTMLElement>('.enquiry-paper')!
const close = paper.querySelector<HTMLButtonElement>('.close-sheet')!
const form = paper.querySelector<HTMLFormElement>('#enquiry')!
const cards = form.querySelector<HTMLFieldSetElement>('#direction')!
const apps = form.querySelector<HTMLFieldSetElement>('.apps')!
const reply = form.querySelector<HTMLInputElement>('#reply')!
const label = form.querySelector<HTMLLabelElement>('label[for=reply]')!
const note = form.querySelector<HTMLTextAreaElement>('#message')!
const submit = form.querySelector<HTMLButtonElement>('button[type=submit]')!
const status = form.querySelector<HTMLElement>('[role=status]')!
const receipt = paper.querySelector<HTMLElement>('.receipt')!
const choices = form.querySelectorAll<HTMLInputElement>('input[name=direction]')
const replies = new Map<string,string>()
let method = 'email'

const defaultHint=note.placeholder
function hint() {
  note.placeholder = cards.querySelector<HTMLInputElement>(':checked')?.dataset.hint ?? defaultHint
}
function showError(field:HTMLElement,text:string) {
  const error = field.closest('.field')!.querySelector<HTMLElement>('.invalid')!
  error.textContent = text
  error.hidden = !text
  error.id = field.id+'-error'
  if(text) {
    field.setAttribute('aria-invalid','true')
    field.setAttribute('aria-describedby',error.id)
  } else {
    field.removeAttribute('aria-invalid')
    field.removeAttribute('aria-describedby')
  }
}

function chooseChannel() {
  const email = form.querySelector<HTMLInputElement>('[name=channel]:checked')!.value==='email'
  apps.hidden = apps.disabled = email
  const app = apps.querySelector<HTMLInputElement>(':checked')!
  replies.set(method,reply.value)
  method = email ? 'email' : app.value
  reply.type = email ? 'email' : method==='whatsapp' ? 'tel' : 'text'
  reply.autocomplete = email ? 'email' : method==='whatsapp' ? 'tel' : 'off'
  reply.value = replies.get(method) ?? ''
  reply.placeholder = method==='whatsapp' ? '+86 …' : method==='telegram' ? '@username' : ''
  label.textContent = email ? label.dataset.email! : app.dataset.label!
  showError(reply,'')
}
function validate() {
  let first:HTMLElement | undefined
  const missing = !cards.querySelector(':checked')
  showError(cards,missing ? form.dataset.choose! : '')
  if(missing) first=choices[0]
  for(const field of form.querySelectorAll<HTMLInputElement>('input[required]:not([type=radio])')) {
    const value=field.value.trim()
    let error=''
    if(field.id==='consent' && !field.checked) error=form.dataset.consent!
    else if(!value) error=form.dataset.invalid!
    else if(field===reply && (!field.validity.valid || !validReply(method,value))) {
      error=form.dataset[method==='email' ? 'email' : method==='whatsapp' ? 'number' : 'user']!
    }
    showError(field,error)
    if(error) first ??= field
  }
  first?.focus()
  return !first
}

form.addEventListener('input',event=>{
  const field=event.target as HTMLInputElement
  if(field.name==='direction') {
    showError(cards,'')
    hint()
  } else if(field.name==='channel' || field.name==='app') chooseChannel()
  else if(field.hasAttribute('aria-invalid')) showError(field,'')
  status.textContent=''
})
function showForm() {
  receipt.hidden=true
  form.hidden=false
  status.textContent=''
  hint()
}
receipt.querySelector('button')!.addEventListener('click',()=>{
  showForm()
  choices[0].focus()
})

// Keep a single draft and reserve the space it occupied in the document.
let trigger:HTMLAnchorElement | undefined
let position=0
for(const link of document.querySelectorAll<HTMLAnchorElement>('a[href="#contact"]')) {
  link.setAttribute('aria-haspopup','dialog')
  link.addEventListener('click',event=>{
    if(event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
    event.preventDefault()
    trigger=link
    position=scrollY
    slot.style.height=slot.offsetHeight+'px'
    sheet.append(paper)
    if(!submit.disabled) {
      const current=document.querySelector<HTMLElement>('.chapter.current')
      const id=link.dataset.service || (current && current.getBoundingClientRect().bottom>innerHeight/2 ? current.id : '')
      const choice=Array.from(choices).find(input=>input.value===id)
      if(choice) {
        choice.checked=true
        showError(cards,'')
      }
      showForm()
    }
    sheet.showModal()
    sheet.scrollTop=0
    close.focus({preventScroll:true})
  })
}
close.addEventListener('click',()=>sheet.close())
sheet.addEventListener('click',event=>{
  if(event.target!==sheet) return
  const r=sheet.getBoundingClientRect()
  if(event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) sheet.close()
})
sheet.addEventListener('keydown',event=>{
  if(event.key!=='Tab') return
  const last=receipt.hidden ? submit.disabled ? close : submit : receipt.querySelector('button')!
  if(event.shiftKey && document.activeElement===close) {
    event.preventDefault()
    last.focus()
  } else if(!event.shiftKey && document.activeElement===last) {
    event.preventDefault()
    close.focus()
  }
})
sheet.addEventListener('close',()=>{
  slot.append(paper)
  slot.style.height=''
  trigger?.focus({preventScroll:true})
  window.scrollTo(0,position)
})

let pending:{fingerprint:string; id:string} | undefined
form.addEventListener('submit', async event=>{
  event.preventDefault()
  if(submit.disabled) return
  status.textContent=''
  status.classList.remove('failed')
  if(!validate()) return
  if(form.dataset.live!=='true') {
    status.textContent=status.dataset.check!
    return
  }
  const payload=Object.fromEntries(Array.from(new FormData(form),([key,value])=>[key,String(value).trim()]))
  if(payload.website) return
  const fingerprint=JSON.stringify(payload)
  if(pending?.fingerprint!==fingerprint) pending={fingerprint,id:crypto.randomUUID()}
  const controls=form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLButtonElement>('input,textarea,button')
  controls.forEach(input=>input.disabled=true)
  form.setAttribute('aria-busy','true')
  status.textContent=status.dataset.sending!
  try {
    const response=await fetch(form.action,{
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({...payload,id:pending.id}), signal:AbortSignal.timeout(22000),
    })
    if(!response.ok) throw new Error()
    const result=await response.json()
    if(result.ok!==true || result.id!==pending.id) throw new Error()
    pending=undefined
    form.reset()
    replies.clear()
    chooseChannel()
    form.hidden=true
    receipt.hidden=false
    status.textContent=''
    if(sheet.open || slot.getBoundingClientRect().top<innerHeight) receipt.focus()
  } catch {
    status.classList.add('failed')
    status.textContent=status.dataset.failure!
  } finally {
    form.removeAttribute('aria-busy')
    controls.forEach(input=>input.disabled=false)
  }
})
form.noValidate=true
submit.disabled=false
// Before verification (or when the endpoint is unavailable), validation stays local.
fetch(form.action,{cache:'no-store'}).then(response=>response.json()).then(result=>{
  if(result.live!==true) return
  form.dataset.live='true'
  paper.querySelector<HTMLElement>('.preview')!.hidden=true
}).catch(()=>{})
