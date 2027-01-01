export const apps = ['whatsapp','telegram','wechat'] as const

// The UI and server accept the same reply formats.
export function validReply(method:string, value:string) {
  if(!value || value.length>180) return false
  if(method==='email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value)
  if(method==='whatsapp') return /^\+?[0-9 ().-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g,''))
  if(method==='telegram') return /^@?[a-zA-Z0-9_]{5,32}$/.test(value)
  return method==='wechat' && /^[a-zA-Z0-9_-]{3,64}$/.test(value)
}
