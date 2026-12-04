import { useEffect } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { useReducedMotion } from '../lib/motion'

let lenis: Lenis | null = null
let locked = false

/** Smooth wheel scrolling for the whole page. Native scrolling is kept when reduced motion is requested. */
export function useSmoothScroll() {
  const reduced = useReducedMotion()
  useEffect(() => {
    if (reduced) return
    const instance = new Lenis({ autoRaf: true, anchors: true, lerp: 0.11 })
    if (locked) instance.stop()
    lenis = instance
    return () => {
      instance.destroy()
      if (lenis === instance) lenis = null
    }
  }, [reduced])
}

export function lockScroll(value: boolean) {
  locked = value
  document.documentElement.classList.toggle('scroll-locked', value)
  if (value) lenis?.stop()
  else lenis?.start()
}

export function scrollToTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true })
  else window.scrollTo(0, 0)
}
