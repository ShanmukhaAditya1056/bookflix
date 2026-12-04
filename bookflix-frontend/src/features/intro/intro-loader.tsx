import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { prefersReducedMotion } from '../../lib/motion'

gsap.registerPlugin(useGSAP)

const wordmark = 'Bookflix'.split('')
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

/**
 * First-visit intro. The wordmark is stamped in gilt while the first screen's data, fonts and 3D scene load;
 * the bar tracks that real work. Then the two cloth boards swing open onto the page like a book cover.
 * Never waits longer than ~4.5s, can be skipped with the button or Escape, and is reduced to a fade for reduced motion.
 */
export function IntroLoader({ tasks, onOpen, onDone }: { tasks: Promise<unknown>[]; onOpen: () => void; onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const callbacks = useRef({ onOpen, onDone })
  useEffect(() => { callbacks.current = { onOpen, onDone } })

  useEffect(() => {
    function onKey(event: KeyboardEvent) { if (event.key === 'Escape') callbacks.current.onDone() }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])

  useGSAP((_, contextSafe) => {
    const reduced = prefersReducedMotion()
    const element = root.current!
    const q = gsap.utils.selector(element)
    const bar = q('.intro-progress')[0] as HTMLElement
    const fill = q('.intro-progress-fill')[0] as HTMLElement
    const label = q('.intro-percent')[0] as HTMLElement
    const shown = { value: 0 }
    let target = 0
    let settled = 0
    let cancelled = false

    const render = () => {
      const percent = Math.round(shown.value * 100)
      gsap.set(fill, { scaleX: shown.value })
      label.textContent = percent + '%'
      bar.setAttribute('aria-valuenow', String(percent))
    }
    const follow = () => { shown.value += (target - shown.value) * 0.1; render() }
    gsap.ticker.add(follow)
    const settle = () => { settled += 1; target = tasks.length ? settled / tasks.length : 1 }
    tasks.forEach(task => task.then(settle, settle))
    if (!tasks.length) target = 1

    const stamp = gsap.timeline()
    if (!reduced) {
      stamp
        .from(q('.intro-letter'), { opacity: 0, scale: 1.7, filter: 'blur(10px)', duration: 0.7, stagger: 0.07, ease: 'power3.out' })
        .from(q('.intro-ornament'), { scaleX: 0, duration: 0.9, ease: 'power2.inOut' }, '-=0.45')
        .from(q('.intro-status'), { opacity: 0, duration: 0.5 }, '-=0.4')
    }

    const finish = contextSafe!(() => {
      if (cancelled) return
      gsap.ticker.remove(follow)
      // If a slow frame delayed the stamp-in, finish it now so its fade-ins can't outlast the exit.
      stamp.progress(1).kill()
      const out = gsap.timeline({ onComplete: () => callbacks.current.onDone() })
      out.to(shown, { value: 1, duration: 0.3, ease: 'power1.out', onUpdate: render })
      if (reduced) {
        out.add(() => callbacks.current.onOpen()).to(element, { opacity: 0, duration: 0.25 })
        return
      }
      out.to(q('.intro-mark, .intro-status, .intro-skip'), { opacity: 0, y: -10, duration: 0.35, ease: 'power2.in' })
        .add(() => callbacks.current.onOpen())
        .to(q('.intro-board-left'), { rotateY: -108, duration: 1.15, ease: 'power3.inOut' }, '<0.05')
        .to(q('.intro-board-right'), { rotateY: 108, duration: 1.15, ease: 'power3.inOut' }, '<')
        .to(element, { backgroundColor: 'rgba(26, 21, 25, 0)', duration: 0.6 }, '<0.2')
        .to(element, { opacity: 0, duration: 0.3 }, '-=0.3')
    })

    const ready = Promise.race([Promise.allSettled(tasks), wait(4500)])
    Promise.all([ready, wait(reduced ? 300 : 1800)]).then(finish)

    return () => {
      cancelled = true
      gsap.ticker.remove(follow)
    }
  }, { scope: root })

  return <div ref={root} className="intro" role="dialog" aria-modal="true" aria-label="Opening Bookflix">
    <div className="intro-boards" aria-hidden="true">
      <div className="intro-board intro-board-left" />
      <div className="intro-board intro-board-right" />
    </div>
    <div className="intro-mark">
      <p className="intro-wordmark" aria-label="Bookflix">
        {wordmark.map((letter, index) => <span className="intro-letter" aria-hidden="true" key={index}>{letter}</span>)}
      </p>
      <span className="intro-ornament" aria-hidden="true">❦</span>
    </div>
    <div className="intro-status">
      <div className="intro-progress" role="progressbar" aria-label="Loading the library" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
        <span className="intro-progress-fill" />
      </div>
      <p>Loading the library <span className="intro-percent">0%</span></p>
    </div>
    <button type="button" className="intro-skip" onClick={() => callbacks.current.onDone()}>Skip intro</button>
  </div>
}
