// Helpers around the published forms. They add no field, change no label text and never touch what is sent.
;(() => {
  const $ = (s, r = document) => r.querySelector(s)
  const $$ = (s, r = document) => [...r.querySelectorAll(s)]

  // tie every label to its control, for screen readers and for tapping the label
  $$('.field').forEach((field, i) => {
    const label = $('label', field), control = $('input,select,textarea', field)
    if (!label || !control) return
    if (!control.id) control.id = `f${i}`
    label.htmlFor = control.id
  })

  const quote = $('[data-quote]')
  if (!quote) return

  // the shipment type and timeline tiles are plain boxes in the published form: make them work from a keyboard
  const tiles = (selector) => {
    const all = $$(selector)
    const mark = () => all.forEach((t) => t.setAttribute('aria-pressed', t.classList.contains('sel')))
    all.forEach((t) => {
      t.setAttribute('role', 'button')
      t.tabIndex = 0
      t.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t.click() } })
      t.addEventListener('click', mark)
    })
    mark()
  }
  tiles('.cat')
  tiles('.topt')

  // arriving from a cargo category: choose the matching shipment type, which the visitor can still change
  const q = new URLSearchParams(location.search)
  const type = q.get('type')
  const tile = ['furniture', 'art', 'motorcycle', 'vehicle', 'special', 'other'].includes(type) && $$('.cat').find((c) => c.getAttribute('onclick').includes(`'${type}'`))
  if (tile) tile.click()
})()
