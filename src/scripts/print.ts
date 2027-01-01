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

// Woven cloth and stamped type. The landscape is a separate relief mesh.
export function binding() {
  const ctx = drawing(1000, 1400)
  wash(ctx,0,1000,[[0,'#760e17'],[.025,'#b22928'],[.077,'#991820'],[.092,'#660e13'],
    [.101,'#c53a34'],[.12,'#b62022'],[.6,'#a7161d'],[.99,'#921019'],[1,'#610e16']])
  for(let i=0;i<1400;i+=4) {
    ctx.fillStyle='#f9b77a13'
    ctx.fillRect(0,i,1000,1)
    ctx.fillStyle='#36060c25'
    ctx.fillRect(i,0,1,1400)
  }
  const gold=ctx.createLinearGradient(170,160,845,1110)
  for(const [i,c] of ['#d79949','#ffe4a1','#dea854','#ffde88','#cc8d43'].entries()) gold.addColorStop(i/4,c)
  ctx.strokeStyle=gold
  ctx.fillStyle=gold
  ctx.lineWidth=4
  ctx.strokeRect(130,36,834,1328)
  ctx.lineWidth=1.7
  ctx.strokeRect(142,48,810,1304)
  for(const x of [130,964]) for(const y of [36,1364]) {
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(x===130 ? 1 : -1,y===36 ? 1 : -1)
    ctx.lineWidth=5
    ctx.strokeRect(0,0,62,62)
    ctx.strokeRect(29,29,55,55)
    ctx.fillRect(95,25,83,4)
    ctx.fillRect(25,95,4,83)
    ctx.restore()
  }
  for(const y of [103,1255]) {
    ctx.fillRect(7,y,78,6)
    ctx.fillRect(7,y+16,78,3)
  }
  ctx.textAlign='center'
  ctx.font='750 162px "Inter Variable", Arial, sans-serif'
  ctx.letterSpacing='-8px'
  ctx.shadowColor='#570911'
  ctx.shadowOffsetY=5
  ctx.shadowBlur=4
  ctx.fillText('TezPeak',542,291,660)
  ctx.shadowColor='transparent'
  for(const y of [362,1252]) {
    ctx.fillRect(417,y,93,3)
    ctx.fillRect(584,y,93,3)
    for(const x of [521,547,573]) {
      ctx.save()
      ctx.translate(x,y+1)
      ctx.rotate(Math.PI/4)
      const r=x===547 ? 10 : 4
      ctx.fillRect(-r,-r,r*2,r*2)
      ctx.restore()
    }
  }
  // Occlusion at the joint between the inset and the fabric.
  ctx.shadowColor='#42030ba8'
  ctx.shadowOffsetX=15
  ctx.shadowOffsetY=26
  ctx.shadowBlur=29
  ctx.beginPath()
  ctx.arc(543,800,362,0,Math.PI*2)
  ctx.fill()
  grain(ctx,21)
  return ctx.canvas
}

export function endpaper() {
  const ctx = drawing(512, 640)
  ctx.fillStyle = '#fbf9f4'
  ctx.fillRect(0,0,512,640)
  ctx.strokeStyle='#c1a36b'
  ctx.lineWidth=1.6
  ctx.strokeRect(21,21,470,598)
  ctx.strokeRect(26,26,460,588)
  grain(ctx, 6)
  return ctx.canvas
}

export function pageEdges() {
  const ctx = drawing(512,128)
  ctx.fillStyle = '#e4d0ac'
  ctx.fillRect(0,0,512,128)
  for (let i=0; i<128; i+=5) {
    ctx.fillStyle = 'rgba(81,55,33,' + Math.random()*.5 + ')'
    ctx.fillRect(0,i,512,2)
  }
  for(const y of [0,37,78,123]) {
    ctx.fillStyle = '#74533594'
    ctx.fillRect(0,y,512,5)
    ctx.fillStyle = '#fff7d1'
    ctx.fillRect(0,y+5,512,3)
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
