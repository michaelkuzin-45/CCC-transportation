// Decides, before the page is drawn, how much this device is asked to do. Loaded in the head so nothing jumps later.
//   3d     scenes start by themselves: desktops, phones and tablets with WebGL2 and a real graphics processor
//   optin  a device too weak for that, or a phone asking to save data: photographs, with a button to open the 3D view
//   none   reduced motion, no WebGL2 or software rendering (and data saving on a desktop): photographs only
// data-device says whether to lay out for touch ("handheld") or a mouse; data-quality="lean" asks for lighter drawing.
// ?3d=off, ?3d=optin and ?3d=force exist for review and testing.
;(function () {
  var asked = (location.search.match(/[?&]3d=(off|optin|force)/) || [])[1]
  var tier = 'none'
  try {
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches
    var saving = navigator.connection && navigator.connection.saveData
    // The graphics processor itself is checked by the 3D loader once the page has been painted, because asking costs
    // a moment. What it finds is remembered for the rest of the visit.
    var gpu = null
    try { gpu = sessionStorage.getItem('ccc-gpu') } catch (e) {}
    var desktop = matchMedia('(min-width: 981px) and (hover: hover) and (pointer: fine)').matches
    var memory = navigator.deviceMemory, cores = navigator.hardwareConcurrency
    document.documentElement.dataset.device = desktop ? 'desktop' : 'handheld'
    if (!desktop && (memory <= 3 || (cores <= 4 && memory <= 4))) document.documentElement.dataset.quality = 'lean'
    if (window.WebGL2RenderingContext && !still && !(desktop && saving) && asked !== 'off' && (!gpu || gpu === 'real')) {
      var weak = desktop ? memory < 4 : memory <= 2 || cores <= 2 || saving
      tier = weak ? 'optin' : '3d'
      if (asked === 'optin') tier = 'optin'
      if (asked === 'force') tier = '3d'
    }
  } catch (e) {}
  document.documentElement.dataset.tier = tier
})()
