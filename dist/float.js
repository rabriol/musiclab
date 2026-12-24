// The two round buttons (controls and search) move together between the left and
// the right side: drag either one. The style sheet puts the bar and the search
// pad on the side the buttons are on (body.side-right).
export function sides(buttons) {
  const KEY = 'musiclab-side'
  const set = right => document.body.classList.toggle('side-right', right)
  try { set(localStorage.getItem(KEY) === 'right') } catch {}

  for (const button of buttons) {
    let start = null, dragged = false
    const release = () => buttons.forEach(b => { b.style.left = b.style.right = '' })
    button.addEventListener('pointerdown', e => {
      if (e.button) return
      start = {x: e.clientX, left: button.getBoundingClientRect().left}
      dragged = false
      button.setPointerCapture(e.pointerId)
    })
    button.addEventListener('pointermove', e => {
      if (!start) return
      const dx = e.clientX - start.x
      if (!dragged && Math.abs(dx) < 8) return // a tap, not a drag
      dragged = true
      const max = document.documentElement.clientWidth - button.offsetWidth - 8
      const left = Math.min(max, Math.max(8, start.left + dx)) + 'px'
      buttons.forEach(b => { b.style.left = left; b.style.right = 'auto' })
    })
    button.addEventListener('pointerup', e => {
      if (start && dragged) {
        const right = e.clientX > document.documentElement.clientWidth / 2
        set(right)
        try { localStorage.setItem(KEY, right ? 'right' : 'left') } catch {}
        release()
      }
      start = null
    })
    button.addEventListener('pointercancel', () => { start = null; release() })
    // The click that ends a drag neither opens nor closes anything.
    button.addEventListener('click', e => {
      if (dragged) { e.stopImmediatePropagation(); e.preventDefault(); dragged = false }
    }, true)
  }
}
