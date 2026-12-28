// A page stays live HTML while reading. Only the turning leaf needs a printed copy.
export function drawing(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width)
  canvas.height = Math.round(height)
  return canvas.getContext('2d')!
}
type Brush = CanvasRenderingContext2D

function grain(ctx: Brush, scale = 8) {
  const { width, height } = ctx.canvas
  const pixels = ctx.getImageData(0, 0, width, height)
  const { data } = pixels
  for (let i = 0; i < data.length; i += 4) {
    const noise = (Math.random() - .5) * scale
    data[i] += noise
    data[i+1] += noise
    data[i+2] += noise
  }
  ctx.putImageData(pixels, 0, 0)
}

function wash(ctx: Brush, start: number, end: number, stops: [number,string][]) {
  const g = ctx.createLinearGradient(start, 0, end, 0)
  stops.forEach(([position, color]) => g.addColorStop(position, color))
  ctx.fillStyle = g
  ctx.fillRect(start, 0, end - start, ctx.canvas.height)
}

function crop(ctx: Brush, img: HTMLImageElement, width: number, height: number, fy: number) {
  if (!img.naturalWidth) return
  const ratio = Math.max(width / img.naturalWidth, height / img.naturalHeight)
  const w = width / ratio, h = height / ratio
  ctx.drawImage(img, (img.naturalWidth-w)/2, (img.naturalHeight-h)*fy, w,h, 0,0,width,height)
}

export function binding(image: HTMLImageElement) {
  const ctx = drawing(840, 1200)
  ctx.fillStyle = '#a3141d'
  ctx.fillRect(0,0,840,1200)
  ctx.drawImage(image, 84,0,756,1200)
  wash(ctx, 0, 86, [[0,'#7f0d17'],[.1,'#bf1624'],[.24,'#d12029'],[.66,'#b60f1c'],[.78,'#730d12'],[.83,'#da343a'],[1,'#b61018']])
  for (let x = 0; x < 86; x += 3) {
    ctx.fillStyle = '#ffffff16'
    ctx.fillRect(x,0,1,1200)
  }
  for (let y = 0; y < 1200; y += 3) {
    ctx.fillStyle = '#00000018'
    ctx.fillRect(0,y,86,1)
  }
  ctx.strokeStyle = '#fff3d49e'
  ctx.lineWidth = 2
  ctx.strokeRect(104,19,716,1162)
  ctx.strokeStyle = '#2a140c45'
  ctx.strokeRect(106,21,712,1158)
  wash(ctx, 82, 117, [[0, '#480f1288'],[.22,'#410d0d24'],[1,'#35050500']])
  wash(ctx, 0, 840, [[0,'#fff5ed14'],[.48,'#fff8eb00'],[.99,'#1209000b'],[1,'#20120063']])
  grain(ctx, 18)
  return ctx.canvas
}

export function endpaper() {
  const ctx = drawing(512, 640)
  ctx.fillStyle = '#fbf9f4'
  ctx.fillRect(0,0,512,640)
  grain(ctx, 6)
  return ctx.canvas
}

export function painting(article: HTMLElement, width: number, height: number) {
  const img = article.querySelector<HTMLImageElement>('.picture img')!
  const ctx = drawing(840, 840 * height/width)
  ctx.fillStyle = '#f4f2ee'
  ctx.fillRect(0,0,840,ctx.canvas.height)
  crop(ctx,img,840,ctx.canvas.height,article.id === 'education' ? .08 : .4)
  return ctx.canvas
}

export function printPage(article: HTMLElement, mobile: boolean, artworkOnly = false) {
  const paper = article.querySelector<HTMLElement>('.paper')!
  const bounds = (mobile ? article : paper).getBoundingClientRect()
  const {width, height} = bounds
  const ratio = Math.min(2, 1200/width)
  const ctx = drawing(width*ratio,height*ratio)
  ctx.scale(ratio,ratio)
  ctx.fillStyle = '#fbf9f4'
  ctx.fillRect(0,0,width,height)
  if (mobile) {
    const img = article.querySelector<HTMLImageElement>('.picture img')!
    crop(ctx, img, width, img.getBoundingClientRect().height, article.id === 'education' ? .15 : .32)
  }
  if (artworkOnly) return ctx.canvas
  // Browser line boxes retain the chosen font's real wrapping in every language.
  const box = (el: Element) => {
    const r = el.getBoundingClientRect()
    return { x:r.x - bounds.x, y:r.y - bounds.y, w:r.width, h:r.height }
  }
  const mark = paper.querySelector('img')!
  const m = box(mark)
  ctx.globalCompositeOperation = 'multiply'
  if (mark.naturalWidth) ctx.drawImage(mark, m.x, m.y, m.w, m.h)
  ctx.globalCompositeOperation = 'source-over'
  const button = box(paper.querySelector('.button')!)
  ctx.fillStyle = '#cc1923'
  ctx.beginPath()
  ctx.roundRect(button.x,button.y,button.w,button.h,5)
  ctx.fill()
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 1.7
  const ax = button.x+button.w-30, ay=button.y+button.h/2
  ctx.beginPath()
  ctx.moveTo(ax-5,ay+5); ctx.lineTo(ax+5,ay-5); ctx.lineTo(ax-4,ay-5)
  ctx.moveTo(ax+5,ay-5); ctx.lineTo(ax+5,ay+4)
  ctx.stroke()
  const stops = Array.from(paper.querySelectorAll('.stop'))
  const start = box(stops[0]), finish = box(stops[stops.length-1])
  ctx.strokeStyle = '#beae9e'
  ctx.lineWidth = 1
  ctx.setLineDash([3,3])
  ctx.beginPath()
  ctx.moveTo(start.x+start.w/2,start.y+start.h/2)
  ctx.lineTo(start.x+start.w/2,finish.y+finish.h/2)
  ctx.stroke()
  ctx.setLineDash([])
  for (const stop of stops) {
    const open = stop.closest('details')!.open
    const r = box(stop)
    ctx.fillStyle = open ? '#cc1923' : '#fbf9f4'
    ctx.beginPath()
    ctx.arc(r.x+r.w/2,r.y+r.h/2,r.w/2,0,Math.PI*2)
    ctx.fill()
    if (!open) ctx.stroke()
    const icon = box(stop.parentElement!.querySelector('i')!)
    ctx.fillStyle = open ? '#cc1923' : '#16191d'
    ctx.fillRect(icon.x,icon.y+6,14,2)
    if (!open) ctx.fillRect(icon.x+6,icon.y,2,14)
  }
  const range = document.createRange()
  for (const el of paper.querySelectorAll('span,small,h2,.summary,details[open] p')) {
    if (!el.getClientRects().length || !el.firstChild) continue
    const style = getComputedStyle(el)
    ctx.fillStyle = style.color
    ctx.font = style.fontWeight+' '+style.fontSize+' '+style.fontFamily
    ctx.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing
    ctx.textBaseline = 'middle'
    const node = el.firstChild
    const text = node.textContent!
    // Measure one word at a time so native wrapping, hyphenation and spacing agree.
    for (const match of text.matchAll(/\S+/gu)) {
      const i = match.index!
      range.setStart(node,i)
      range.setEnd(node,i+match[0].length)
      const r = range.getBoundingClientRect()
      if (r.width) ctx.fillText(match[0],r.left-bounds.left,r.top-bounds.top+r.height/2)
    }
  }
  return ctx.canvas
}

export function pageEdges() {
  const ctx = drawing(512,128)
  ctx.fillStyle = '#e6decd'
  ctx.fillRect(0,0,512,128)
  for (let i=0; i<128; i+=2) {
    ctx.fillStyle = 'rgba(81,55,33,' + Math.random()*.5 + ')'
    ctx.fillRect(0,i,512,1)
  }
  return ctx.canvas
}

export function contactShadow() {
  const ctx = drawing(768,768)
  ctx.fillStyle = '#251506'
  for (const blur of [9,34,59]) {
    ctx.shadowColor = '#1c0e0642'
    ctx.shadowBlur = blur
    ctx.shadowOffsetX = 4
    ctx.shadowOffsetY = blur * .47
    ctx.fillRect(96,96,576,576)
  }
  return ctx.canvas
}
