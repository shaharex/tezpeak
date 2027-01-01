function casePlayer(chapter: HTMLElement, signal: AbortSignal) {
  const player = chapter.querySelector<HTMLElement>('.case-player')
  if(!player) return () => {}
  chapter.append(player)
  const video = player.querySelector('video')!
  const reel = player.querySelector<HTMLAnchorElement>('.reel-preview')!
  const reelCover = reel.querySelector('img')!
  const photo = player.querySelector<HTMLElement>('.photo-story')!
  const close = player.querySelector('button')!
  const error = player.querySelector('p')!
  const options = { signal }
  let trigger: HTMLAnchorElement | undefined
  function stop(restore = false) {
    if(!trigger) return
    player!.hidden = true
    chapter.classList.remove('watching')
    if(video.hasAttribute('src')) {
      video.pause()
      video.removeAttribute('src')
      video.replaceChildren()
      video.load()
    }
    reel.hidden = true
    reelCover.removeAttribute('src')
    reel.removeAttribute('href')
    photo.hidden = true
    photo.replaceChildren()
    trigger.removeAttribute('aria-current')
    if(restore) trigger.focus({preventScroll:true})
    trigger = undefined
  }
  for(const link of chapter.querySelectorAll<HTMLAnchorElement>('a[data-film], a[data-reel-preview], a[data-photo]')) {
    link.addEventListener('click', event => {
      if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      stop()
      trigger = link
      link.setAttribute('aria-current','true')
      player.hidden = false
      error.hidden = true
      chapter.classList.add('watching')
      close.focus({preventScroll:true})
      const poster = link.dataset.poster
      if(link.hasAttribute('data-photo')) {
        video.hidden = true
        photo.hidden = false
        const img = link.querySelector('img')
        if(img) photo.append(img.cloneNode())
        photo.append(link.nextElementSibling!.cloneNode(true))
        photo.querySelector('[id]')?.removeAttribute('id')
        return
      }
      const reelPreview = link.hasAttribute('data-reel-preview')
      video.hidden = reelPreview
      if(reelPreview && poster) {
        reel.href = link.href
        reelCover.src = poster
        reel.hidden = false
        return
      }
      video.setAttribute('aria-label',link.getAttribute('aria-label')!)
      video.poster = poster ?? ''
      if(link.dataset.captions) {
        const track = document.createElement('track')
        track.kind = 'captions'
        track.src = link.dataset.captions
        track.srclang = document.documentElement.lang
        track.default = true
        video.append(track)
      }
      video.src = link.href
      error.querySelector('a')!.href = link.href
      void video.play().catch(() => { /* Native controls allow manual playback. */ })
    },options)
  }
  video.addEventListener('error', () => {
    if(!trigger || !video.error) return
    video.hidden = true
    error.hidden = false
  },options)
  close.addEventListener('click', () => stop(true),options)
  document.addEventListener('keydown', event => {
    if(event.key==='Escape' && trigger && !document.querySelector('dialog[open]')) {
      event.preventDefault()
      stop(true)
    }
  },options)
  document.addEventListener('click', event => {
    if(trigger && (event.target as Element).closest('a[href="#contact"]')) video.pause()
  },options)
  signal.addEventListener('abort', () => stop(), {once:true})
  return stop
}

// Static HTML shows every step and story. Enhance it only while the model is available.
export function chapterDetails(chapter: HTMLElement, back: () => void, signal: AbortSignal) {
  const view = chapter.querySelector<HTMLElement>('.admissions')!
  const paper = view.parentElement!
  const stage = chapter.querySelector<HTMLElement>('.stage')!
  const pins = Array.from(stage.querySelectorAll('button'))
  const switcher = view.querySelector<HTMLElement>('.step-switch')!
  const body = view.querySelector<HTMLElement>('.admission-body')!
  const titles = Array.from(view.querySelectorAll<HTMLElement>('.admission-title'))
  const steps = Array.from(view.querySelectorAll<HTMLElement>('.admission-step'))
  const tabs = Array.from(view.querySelectorAll<HTMLButtonElement>('[role=tab]'))
  const panels = Array.from(body.querySelectorAll<HTMLElement>('.admission-panel'))
  const options = { signal }
  const stopFilm = casePlayer(chapter,signal)
  view.querySelector('.back-chapter')!.addEventListener('click', back, options)

  const list = view.querySelector<HTMLElement>('[role=tablist]')
  if(list) {
    const orient = () => list.setAttribute('aria-orientation',
      getComputedStyle(list).flexDirection === 'column' ? 'vertical' : 'horizontal')
    orient()
    window.addEventListener('resize', orient, options)
  }

  function activate(index: number) {
    stopFilm()
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(index === i))
      tab.tabIndex = index === i ? 0 : -1
    })
    panels.forEach((panel, i) => { panel.hidden = index !== i })
    body.scrollTop = 0
  }
  tabs.forEach((tab, i) => {
    const panel = panels[i]
    panel.setAttribute('role', 'tabpanel')
    panel.setAttribute('aria-labelledby', tab.id)
    tab.addEventListener('click', () => activate(i), options)
    tab.addEventListener('keydown', event => {
      const next = { ArrowLeft: i-1, ArrowRight: i+1, ArrowUp: i-1, ArrowDown: i+1, Home: 0, End: tabs.length-1 }[event.key]
      if (next === undefined) return
      event.preventDefault()
      const index = (next + tabs.length) % tabs.length
      activate(index)
      tabs[index].focus({ preventScroll: true })
    }, options)
  })

  panels.forEach(panel => {
    panel.tabIndex = 0
    const stories = Array.from(panel.querySelectorAll<HTMLElement>('.student-story'))
    if (stories.length < 2) return
    const position = panel.querySelector<HTMLElement>('[data-position]')!
    let current = 0
    function show(index: number) {
      stopFilm()
      current = (index + stories.length) % stories.length
      stories.forEach((story, i) => { story.hidden = current !== i })
      position.textContent = String(current + 1).padStart(2, '0')
    }
    show(0)
    panel.querySelectorAll('.story-controls button').forEach((button, i) => {
      button.addEventListener('click', () => show(current + (i ? 1 : -1)), options)
    })
  })

  function display(index: number) {
    chapter.classList.toggle('reading-admissions', index >= 0)
    const parent = index<0 ? stage : switcher
    if(pins[0].parentElement!==parent) parent.append(...pins)
    titles.forEach((title, i) => {
      title.hidden = steps[i].hidden = index !== i
    })
    activate(0)
    view.scrollTop = 0
    paper.scrollTop = 0
    return titles[index]
  }
  signal.addEventListener('abort', () => {
    stage.append(...pins)
    chapter.classList.remove('reading-admissions')
    view.querySelectorAll<HTMLElement>('[hidden]').forEach(el => { el.hidden = false })
    panels.forEach(panel => {
      panel.removeAttribute('tabindex')
      panel.removeAttribute('role')
      panel.removeAttribute('aria-labelledby')
    })
  }, { once: true })
  return { display, paper }
}
