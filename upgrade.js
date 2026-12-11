// Presentation only. Nothing here touches how a form is filled in or sent.
;(() => {
  const $ = (s, r = document) => r.querySelector(s)
  const $$ = (s, r = document) => [...r.querySelectorAll(s)]
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches
  const watch = 'IntersectionObserver' in window

  // navigation
  const nav = $('.nav'), menu = $('.menu'), hero = $('[data-hero]')
  const onScroll = () => {
    nav.classList.toggle('solid', scrollY > 24)
    if (hero && !still) hero.style.setProperty('--p', Math.min(1, Math.max(0, scrollY / hero.offsetHeight)).toFixed(3))
  }
  addEventListener('scroll', onScroll, { passive: true })
  onScroll()
  if (menu) {
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.open = false })
    document.addEventListener('click', (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false })
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus() } })
  }

  // the app: lead with the store that fits this device, as the published site does
  const ua = navigator.userAgent || ''
  const os = /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/i.test(ua) ? 'ios' : ''
  if (os) {
    $$('.lt-stores').forEach((s) => { s.dataset.os = os; $(os === 'ios' ? '.lt-store-ios' : '.lt-store-and', s)?.classList.add('primary') })
    const dock = $('[data-appdock]')
    if (dock) {
      // the same two listings, marked as coming from the phone bar
      dock.href = os === 'ios' ? 'https://apps.apple.com/us/app/ccc-logitrack/id6760766526' : 'https://play.google.com/store/apps/details?id=com.corlancartage&referrer=utm_source%3Dccc_website%26utm_medium%3Dwebsite%26utm_campaign%3Dlogitrack_mobile_bar'
      dock.dataset.appStore = os === 'ios' ? 'apple' : 'google'
      dock.dataset.location = 'logitrack_mobile_bar'
      dock.target = '_blank'
      dock.rel = 'noopener'
    }
  }
  // the phone bar steps aside while the opening buttons are on screen
  const dockBar = $('.dock'), opening = $('.hero .actions, .mast .actions')
  if (dockBar && opening && watch) new IntersectionObserver(([e]) => dockBar.classList.toggle('away', e.isIntersecting)).observe(opening)

  // one quiet entrance per block
  const blocks = $$('[data-reveal]')
  if (!watch || still) blocks.forEach((b) => b.classList.add('in'))
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -6% 0px' })
    blocks.forEach((b) => io.observe(b))
  }

  // depth that follows the pointer, only where there is one
  const follow = (area, set) => {
    if (!area || !mouse || still) return
    let frame = 0
    area.addEventListener('pointermove', (e) => {
      const r = area.getBoundingClientRect()
      const x = ((e.clientX - r.left) / r.width - 0.5) * 2, y = ((e.clientY - r.top) / r.height - 0.5) * 2
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => set(x, y))
    })
    area.addEventListener('pointerleave', () => { cancelAnimationFrame(frame); set(0, 0) })
  }
  const vars = (el, names) => (x, y) => { el.style.setProperty(names[0], x.toFixed(3)); el.style.setProperty(names[1], y.toFixed(3)) }
  if (hero) follow(hero, vars(hero, ['--mx', '--my']))
  $$('.cargo-stage').forEach((s) => follow(s, vars(s, ['--tx', '--ty'])))
  $$('[data-map]').forEach((m) => {
    follow(m, vars(m, ['--tx', '--ty']))
    if (still) return
    if (!watch) m.classList.add('go')
    else new IntersectionObserver(([e]) => m.classList.toggle('go', e.isIntersecting)).observe(m)
  })

  // LogiTrack: the phone shows the screen that matches the feature being read
  $$('[data-app]').forEach((app) => {
    const feats = $$('.app-feats li', app), shots = $$('.phone-main img', app), phones = $('.app-stage .phones', app)
    const show = (li) => {
      feats.forEach((f) => f.classList.toggle('is-on', f === li))
      shots.forEach((s, i) => s.classList.toggle('is-on', i === Number(li.dataset.shot) - 1))
      if (phones && !still && innerWidth > 980) phones.style.setProperty('--ry', ((feats.indexOf(li) % 3) - 1) * 5)
    }
    feats.forEach((li) => {
      li.tabIndex = 0
      li.addEventListener('click', () => show(li))
      li.addEventListener('focus', () => show(li))
      li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(li) } })
    })
    const first = feats.find((f) => f.dataset.shot === '2')
    if (first) show(first)
    // scrolling the list drives the phone: past its middle on a wide screen, below the pinned phone on a small one
    const wide = matchMedia('(min-width: 981px)').matches
    if (watch && (wide || document.documentElement.dataset.tier === '3d')) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) show(e.target) }), { rootMargin: wide ? '-46% 0px -46% 0px' : '-76% 0px -22% 0px' })
      feats.forEach((li) => io.observe(li))
    }
  })

  // specialty cargo
  $$('[data-cargo]').forEach((c) => {
    const items = $$('.cargo-item', c), photos = $$('.cargo-photo', c)
    const pick = (item) => {
      items.forEach((i) => { const on = i === item; i.classList.toggle('is-on', on); $('.cargo-name', i).setAttribute('aria-expanded', on) })
      photos.forEach((p) => p.classList.toggle('is-on', p.dataset.id === item.dataset.id))
    }
    c.addEventListener('ccc:pick', (e) => pick(items.find((i) => i.dataset.id === e.detail)))
    items.forEach((item) => {
      const name = $('.cargo-name', item)
      name.addEventListener('click', () => {
        const before = name.getBoundingClientRect().top
        pick(item)
        // on a phone, closing the one above must not throw the chosen one off the screen
        if (innerWidth <= 980) scrollBy({ top: name.getBoundingClientRect().top - before, behavior: 'instant' })
      })
      // a mouse resting on a name previews it; passing across the list does not
      let wait = 0
      if (mouse) {
        name.addEventListener('pointerenter', () => { wait = setTimeout(() => { if (innerWidth > 980) pick(item) }, 140) })
        name.addEventListener('pointerleave', () => clearTimeout(wait))
      }
    })
  })

  // gallery filters and full view
  const cards = $$('.gal-card'), filters = $$('.gal-btn'), box = $('#lb')
  filters.forEach((b) => b.addEventListener('click', () => {
    filters.forEach((x) => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b) })
    cards.forEach((card) => { card.hidden = b.dataset.filter !== 'all' && card.dataset.cat !== b.dataset.filter })
  }))
  if (box) {
    const big = $('#lb-img')
    let at = 0, from = null
    const seen = () => cards.filter((c) => !c.hidden)
    const set = (i) => {
      const list = seen()
      at = (i + list.length) % list.length
      const img = $('img', list[at])
      big.src = img.getAttribute('src')
      big.alt = img.alt
    }
    cards.forEach((card) => card.addEventListener('click', () => { from = card; set(seen().indexOf(card)); box.showModal(); document.documentElement.style.overflow = 'hidden' }))
    $('.lb-close', box).addEventListener('click', () => box.close())
    $$('.lb-step', box).forEach((s) => s.addEventListener('click', () => set(at + Number(s.dataset.step))))
    box.addEventListener('click', (e) => { if (e.target === box) box.close() })
    box.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') set(at + 1); if (e.key === 'ArrowLeft') set(at - 1) })
    box.addEventListener('close', () => { document.documentElement.style.overflow = ''; from?.focus({ preventScroll: true }) })
  }
})()
