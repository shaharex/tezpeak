const form = document.querySelector<HTMLFormElement>('#enquiry')!
const service = form.querySelector<HTMLSelectElement>('#direction')!
const reply = form.querySelector<HTMLInputElement>('#reply')!
const label = form.querySelector<HTMLLabelElement>('label[for=reply]')!
const note = form.querySelector<HTMLTextAreaElement>('#message')!
const submit = form.querySelector<HTMLButtonElement>('button[type=submit]')!
const status = form.querySelector<HTMLElement>('[role=status]')!
const receipt = document.querySelector<HTMLElement>('.receipt')!
const replies = new Map<string, string>()
const hint = () => { note.placeholder = service.selectedOptions[0].dataset.hint ?? '' }
function chooseChannel() {
  const email = form.querySelector<HTMLInputElement>('input[name=channel]:checked')!.value === 'email'
  replies.set(reply.type, reply.value)
  reply.type = email ? 'email' : 'text'
  reply.value = replies.get(reply.type) ?? ''
  reply.autocomplete = email ? 'email' : 'off'
  reply.placeholder = email ? '' : reply.dataset.example!
  label.textContent = email ? label.dataset.emailLabel! : label.dataset.appLabel!
  showError(reply, '')
}
function showError(field: HTMLElement, text: string) {
  const error = field.closest('.field')!.querySelector<HTMLElement>('.invalid')!
  error.textContent = text
  error.hidden = !text
  error.id = field.id + '-error'
  if (text) {
    field.setAttribute('aria-invalid','true')
    field.setAttribute('aria-describedby', error.id)
  } else {
    field.removeAttribute('aria-invalid')
    field.removeAttribute('aria-describedby')
  }
}

function validate() {
  let first: HTMLElement | undefined
  for (const field of form.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[required]')) {
    const valid = field.validity.valid && field.value.trim() !== ''
    const message = field.id === 'consent' ? form.dataset.consent :
      field.validity.typeMismatch ? form.dataset.email : form.dataset.invalid
    showError(field, valid ? '' : message!)
    if (!valid && !first) first = field
  }
  first?.focus()
  return !first
}

function showForm() {
  receipt.hidden = true
  form.hidden = false
  status.textContent = ''
  hint()
}
receipt.querySelector('button')!.addEventListener('click', () => {
  showForm()
  service.focus()
})
document.querySelectorAll<HTMLAnchorElement>('a[href="#contact"]').forEach(link => {
  link.addEventListener('click', () => {
    if (submit.disabled) return
    if (link.dataset.service) {
      service.value = link.dataset.service
      showError(service, '')
    }
    showForm()
  })
})
form.addEventListener('input', event => {
  const field = event.target as HTMLInputElement
  if (field.hasAttribute('aria-invalid')) showError(field, '')
  if (!submit.disabled) status.textContent = ''
})
service.addEventListener('change', hint)
form.querySelectorAll('[name=channel]').forEach(input => input.addEventListener('change', chooseChannel))
chooseChannel()
hint()

let pending: { fingerprint: string; id: string } | undefined
form.addEventListener('submit', async event => {
  event.preventDefault()
  if (submit.disabled) return
  status.textContent = ''
  if (!validate()) return
  status.classList.remove('failed')
  if (form.dataset.live !== 'true') {
    status.textContent = status.dataset.check!
    return
  }
  const payload = new URLSearchParams()
  for (const [key, value] of new FormData(form)) payload.set(key, String(value).trim())
  if (payload.get('website')) return
  // Keep the same ID when a user retries an unchanged request after a timeout.
  const fingerprint = payload.toString()
  if (pending?.fingerprint !== fingerprint) pending = { fingerprint, id: crypto.randomUUID() }
  payload.set('id', pending.id)
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 16000)
  const controls = form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | HTMLButtonElement>('input,select,textarea,button')
  controls.forEach(control => control.disabled = true)
  form.setAttribute('aria-busy','true')
  status.textContent = status.dataset.sending!
  try {
    const response = await fetch(form.action, { method: 'POST', body: payload, signal: controller.signal, credentials: 'omit' })
    if (!response.ok) throw new Error()
    const result = await response.json()
    if (result.ok !== true || result.id !== pending.id) throw new Error()
    pending = undefined
    status.textContent = ''
    form.reset()
    replies.clear()
    chooseChannel()
    form.hidden = true
    receipt.hidden = false
    receipt.focus()
  } catch {
    status.classList.add('failed')
    status.textContent = status.dataset.failure!
  } finally {
    clearTimeout(timeout)
    form.removeAttribute('aria-busy')
    controls.forEach(control => control.disabled = false)
  }
})
form.noValidate = true
submit.disabled = false
export {}
