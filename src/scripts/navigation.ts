const menu = document.querySelector<HTMLButtonElement>('.menu')!
const navigation = document.getElementById('navigation')!
const languages = navigation.querySelector<HTMLDetailsElement>('.languages')
const toggle = (open: boolean) => {
  menu.setAttribute('aria-expanded', String(open))
  navigation.classList.toggle('expanded', open)
  if (!open && languages) languages.open = false
}

menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') === 'false'
  toggle(open)
  if (open) navigation.querySelector('a')?.focus()
})
document.addEventListener('click', event => {
  if (languages?.contains(event.target as Node)) return
  if (!menu.contains(event.target as Node)) toggle(false)
})
document.addEventListener('focusin', event => {
  if (!navigation.contains(event.target as Node) && event.target !== menu) toggle(false)
})
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return
  if (languages?.open) {
    languages.open = false
    languages.querySelector('summary')?.focus()
  } else if (navigation.classList.contains('expanded')) {
    toggle(false)
    menu.focus()
  }
})

const links = document.querySelectorAll<HTMLAnchorElement>('[data-link]')
const reader = document.querySelector<HTMLElement>('.reader')!
const about = document.querySelector<HTMLElement>('.about')!
function update() {
  const y = innerHeight * .35
  const current = reader.getBoundingClientRect().bottom > y
    ? reader.dataset.section || 'education'
    : about.getBoundingClientRect().bottom > y ? 'about' : ''
  for (const link of links) {
    if (current === link.dataset.link) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}
const observer = new IntersectionObserver(update, {threshold: [0, .2, .4, .6, .8, 1]})
observer.observe(reader)
observer.observe(about)
reader.addEventListener('chapterchange', update)
export {}
