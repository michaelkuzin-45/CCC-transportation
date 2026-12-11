// Small responses to the visitor, different on each page. None of it touches a form's fields or sending.
;(() => {
  const $ = (s, r = document) => r.querySelector(s)
  const $$ = (s, r = document) => [...r.querySelectorAll(s)]
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (still) return
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches
  const body = document.body
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
  const forms = body.classList.contains('forms')

  // how far down the page you are, drawn along the foot of the navigation
  const nav = $('.nav')
  const bar = Object.assign(document.createElement('i'), { className: 'progress' })
  bar.setAttribute('aria-hidden', 'true')
  nav.append(bar)

  // a line under the navigation that travels to whatever is pointed at
  const links = $('.nav-links')
  if (links && mouse) {
    const line = Object.assign(document.createElement('i'), { className: 'nav-line' })
    line.setAttribute('aria-hidden', 'true')
    links.append(line)
    const here = $('a[aria-current]', links)
    const to = (a) => {
      if (!a) return line.classList.remove('on')
      line.classList.add('on')
      line.style.width = `${a.offsetWidth}px`
      line.style.translate = `${a.offsetLeft}px`
    }
    links.classList.add('lined')
    $$('a', links).forEach((a) => { a.addEventListener('pointerenter', () => to(a)); a.addEventListener('focus', () => to(a)) })
    links.addEventListener('pointerleave', () => to(here))
    links.addEventListener('focusout', () => to(here))
    document.fonts?.ready.then(() => to(here))
    addEventListener('resize', () => to(here))
  }

  // buttons lean toward the pointer; the click target stays where the button is drawn
  if (mouse && !forms) {
    $$('.btn, .nav-cta').forEach((b) => {
      b.classList.add('magnet')
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect()
        b.style.translate = `${((e.clientX - r.left - r.width / 2) * 0.14).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * 0.22).toFixed(1)}px`
        b.style.setProperty('--bx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(0)}%`)
      })
      b.addEventListener('pointerleave', () => (b.style.translate = ''))
    })
  }

  // light that falls where the pointer is, and a slight lean, on the cards that carry information
  if (mouse) {
    const lean = '.features li, .duo > div, .quote-card, .hiring, .contact-list > div:nth-child(-n+2)'
    $$(`.cta, .aside-cta, .faq-item, .panel, .g-item, ${lean}`).forEach((c) => {
      c.classList.add('lit')
      const leans = c.matches(lean)
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect()
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
        c.style.setProperty('--sx', `${(x * 100).toFixed(1)}%`)
        c.style.setProperty('--sy', `${(y * 100).toFixed(1)}%`)
        if (leans) c.style.transform = `perspective(900px) rotateX(${((0.5 - y) * 4).toFixed(2)}deg) rotateY(${((x - 0.5) * 5).toFixed(2)}deg)`
      })
      if (leans) c.addEventListener('pointerleave', () => (c.style.transform = ''))
    })
  }

  // with no pointer to follow, light and lean come from where a card is on the screen, and from the finger on it
  if (!mouse && 'IntersectionObserver' in window && !forms) {
    document.documentElement.classList.add('touch')
    const lean = '.features li, .duo > div, .quote-card, .hiring, .contact-list > div:nth-child(-n+3)'
    const cards = $$(`.cta, .aside-cta, .faq-item, .g-item, .gal-card, ${lean}`)
    const shown = new Set()
    let waiting = false
    const sweep = () => {
      waiting = false
      const h = innerHeight
      for (const c of shown) {
        const r = c.getBoundingClientRect()
        const k = clamp((r.top + r.height / 2 - h / 2) / (h / 2), -1, 1)
        if (c.matches('.gal-card')) c.style.transform = `perspective(700px) rotateX(${(k * -9).toFixed(2)}deg)`
        else {
          c.style.setProperty('--sx', `${(50 - k * 40).toFixed(1)}%`)
          c.style.setProperty('--sy', `${(50 + k * 45).toFixed(1)}%`)
          c.classList.toggle('near', Math.abs(k) < 0.42)
          if (c.matches(lean)) c.style.transform = `perspective(900px) rotateX(${(k * -7).toFixed(2)}deg)`
        }
      }
    }
    const soon = () => { if (!waiting) { waiting = true; requestAnimationFrame(sweep) } }
    const io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? shown.add(e.target) : shown.delete(e.target))); soon() })
    // service cards stand up one after another as they arrive
    const rise = new IntersectionObserver((es) => es.filter((e) => e.isIntersecting).forEach((e, i) => { e.target.style.transitionDelay = `${i * 110}ms`; e.target.classList.add('up'); rise.unobserve(e.target) }), { rootMargin: '0px 0px -6% 0px' })
    cards.forEach((c) => {
      if (!c.matches('.gal-card')) c.classList.add('lit')
      if (c.matches('.features li, .duo > div, .contact-list > div, .faq-item')) { c.classList.add('stand'); rise.observe(c) }
      io.observe(c)
    })
    addEventListener('scroll', soon, { passive: true })
    // a pressed button or card answers where it was touched
    document.addEventListener('pointerdown', (e) => {
      const t = e.target.closest('.btn, .nav-cta, .lit, .cargo-name, .gal-card, .dock a')
      if (!t) return
      t.classList.add('press')
      const off = () => { t.classList.remove('press'); removeEventListener('pointerup', off); removeEventListener('pointercancel', off) }
      addEventListener('pointerup', off)
      addEventListener('pointercancel', off)
    }, { passive: true })
  }

  // headings arrive word by word out of their own line; the text itself is unchanged
  if ('IntersectionObserver' in window && !forms) {
    const heads = $$('.mast h1, .band-head h2, .reach h2, .split h2, .cta h2, .prose-row h2, .app-intro h2, .app-page .app-intro h1, .chapter h2')
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('said'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -8% 0px' })
    heads.forEach((h) => {
      let n = 0
      const split = (node) => {
        for (const child of [...node.childNodes]) {
          if (child.nodeType === 3) {
            const parts = child.textContent.split(/(\s+)/).filter(Boolean)
            child.replaceWith(...parts.map((p) => {
              if (/^\s+$/.test(p)) return document.createTextNode(p)
              const outer = document.createElement('span'), inner = document.createElement('span')
              outer.className = 'w'
              inner.textContent = p
              inner.style.setProperty('--w', n++)
              outer.append(inner)
              return outer
            }))
          } else if (child.nodeType === 1 && child.tagName !== 'BR') split(child)
        }
      }
      split(h)
      h.classList.add('words')
      if (!h.closest('.chapter')) io.observe(h)
    })
  }

  // scroll-linked movement: photographs behind headings, framed pictures, and the About story's thread
  const mast = $('.mast-photo:not(.mast-plain)')
  const frames = $$('.fleet-grid figure img, .split figure img')
  const prose = $('.prose'), rows = prose ? $$('.prose-row', prose) : []
  if (prose) prose.classList.add('thread')
  let queued = false
  const paint = () => {
    queued = false
    const h = innerHeight, max = document.documentElement.scrollHeight - h
    bar.style.scale = `${max > 0 ? clamp(scrollY / max).toFixed(4) : 0} 1`
    if (mast && scrollY < h) mast.style.translate = `0 ${(scrollY * 0.22).toFixed(1)}px`
    for (const img of frames) {
      const r = img.parentElement.getBoundingClientRect()
      if (r.bottom < 0 || r.top > h) continue
      const k = clamp((r.top + r.height / 2 - h / 2) / h, -1, 1)
      if (img.closest('.fleet-grid')) img.style.objectPosition = `50% ${(50 + k * 40).toFixed(1)}%`
      else img.style.transform = `perspective(1200px) rotateY(${(k * -9).toFixed(2)}deg) rotateX(${(k * 4).toFixed(2)}deg)`
    }
    if (prose) {
      const r = prose.getBoundingClientRect()
      prose.style.setProperty('--told', clamp((h * 0.62 - r.top) / r.height).toFixed(4))
      for (const row of rows) row.classList.toggle('told', row.getBoundingClientRect().top < h * 0.62)
    }
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(paint) } }
  addEventListener('scroll', queue, { passive: true })
  addEventListener('resize', queue)
  paint()

  // questions open and close smoothly, and stay ordinary disclosure elements
  $$('details.faq-item').forEach((d) => {
    const q = $('summary', d)
    let running = null
    q.addEventListener('click', (e) => {
      e.preventDefault()
      const from = d.offsetHeight
      running?.cancel()
      const opening = !d.open || d.dataset.closing === '1'
      d.dataset.closing = opening ? '' : '1'
      d.open = true
      const to = opening ? d.scrollHeight + 1 : q.offsetHeight + 1
      d.style.overflow = 'hidden'
      running = d.animate({ height: [`${from}px`, `${to}px`] }, { duration: 380, easing: 'cubic-bezier(.2,.7,.2,1)' })
      d.classList.toggle('closing', !opening)
      running.onfinish = () => { if (!opening) d.open = false; d.dataset.closing = ''; d.classList.remove('closing'); d.style.overflow = '' }
    })
  })

  // gallery: pictures glide to their new places when the filter changes, tilt under the pointer, and open to be examined
  const grid = $('.gal-grid')
  if (grid) {
    const cards = $$('.gal-card', grid)
    let before = new Map()
    const bar = $('.filter-bar')
    bar.addEventListener('click', () => { before = new Map(cards.filter((c) => !c.hidden).map((c) => [c, c.getBoundingClientRect()])) }, true)
    bar.addEventListener('click', (e) => {
      if (!e.target.closest('.gal-btn')) return
      let n = 0
      for (const c of cards.filter((c) => !c.hidden)) {
        const was = before.get(c), now = c.getBoundingClientRect()
        if (now.top > innerHeight * 1.4) continue
        if (was) c.animate({ translate: [`${was.left - now.left}px ${was.top - now.top}px`, '0 0'] }, { duration: 560, easing: 'cubic-bezier(.2,.7,.2,1)' })
        else c.animate({ opacity: [0, 1], scale: ['.9', '1'] }, { duration: 460, delay: Math.min(n++, 8) * 45, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' })
      }
    })
    if (mouse) cards.forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect()
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
        c.style.transform = `perspective(800px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg) translateZ(6px)`
      })
      c.addEventListener('pointerleave', () => (c.style.transform = ''))
    })
    const box = $('#lb'), big = $('#lb-img')
    if (box && big) {
      const reset = () => { big.classList.remove('zoom'); big.style.transformOrigin = '' }
      const point = (e) => { const r = big.getBoundingClientRect(); if (!big.classList.contains('zoom')) big.style.transformOrigin = `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}% ${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%` }
      big.addEventListener('click', (e) => { point(e); big.classList.toggle('zoom') })
      big.addEventListener('pointermove', (e) => {
        if (!big.classList.contains('zoom')) return
        const r = box.getBoundingClientRect()
        big.style.transformOrigin = `${clamp((e.clientX - r.left) / r.width) * 100}% ${clamp((e.clientY - r.top) / r.height) * 100}%`
      })
      new MutationObserver(() => { reset(); big.animate({ opacity: [0, 1], scale: ['.975', '1'] }, { duration: 320, easing: 'ease-out' }) }).observe(big, { attributes: true, attributeFilter: ['src'] })
      box.addEventListener('close', reset)
    }
  }
})()
