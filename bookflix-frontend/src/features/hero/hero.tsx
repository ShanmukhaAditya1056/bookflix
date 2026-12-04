import { Component, lazy, Suspense, useRef } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { BookOpen, Search } from 'lucide-react'
import { supportsWebGL, useReducedMotion } from '../../lib/motion'
import type { Book } from '../../types/api'
import { useIntroPhase } from '../intro/intro-gate'
import { loadHeroScene } from './load'

gsap.registerPlugin(useGSAP)
const HeroScene = lazy(loadHeroScene)

/** If WebGL fails at runtime the CSS marble underneath simply stays visible. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? null : this.props.children }
}

export function HeroBanner({ featured, reason, reader }: { featured?: Book; reason?: string; reader: boolean }) {
  const section = useRef<HTMLElement>(null)
  const phase = useIntroPhase()
  const reduced = useReducedMotion()
  const played = useRef(false)

  // The one orchestrated entrance: the copy rises as the intro's boards open. Later visits render it still.
  useGSAP(() => {
    const lines = gsap.utils.selector(section)('.hero-reveal')
    if (phase === 'intro' && !reduced) { gsap.set(lines, { autoAlpha: 0, y: 28 }); return }
    if (played.current || reduced) { gsap.set(lines, { clearProps: 'all' }); return }
    played.current = true
    if (phase === 'opening') gsap.to(lines, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.09, ease: 'power3.out', delay: 0.35, clearProps: 'all' })
    else gsap.set(lines, { clearProps: 'all' })
  }, { scope: section, dependencies: [phase, reduced] })

  const year = featured?.publishedYear
  return <section ref={section} className={'hero' + (reader ? ' hero-reader' : '')}>
    <div className="hero-stage" aria-hidden="true">
      {supportsWebGL() && <SceneBoundary><Suspense fallback={null}><HeroScene book={featured} eventSource={section} /></Suspense></SceneBoundary>}
    </div>
    <div className="container hero-inner">
      <div className="hero-copy">
        {reader ? <>
          <p className="hero-kicker hero-reveal">{featured ? 'Picked for you' : 'Your library'}</p>
          <h1 className="hero-reveal">{featured?.title ?? 'Find your next read.'}</h1>
          {featured && <p className="hero-byline hero-reveal">by {featured.author.name}{year != null && <>, {year < 0 ? -year + ' BCE' : year}</>}</p>}
          {reason && <p className="hero-reason hero-reveal">{reason}</p>}
        </> : <>
          <h1 className="hero-reveal">Find your next favorite book.</h1>
          <p className="hero-lede hero-reveal">Browse a library of classics, get picks that follow what you like, and keep every book you’re reading on one shelf.</p>
        </>}
        <div className="actions hero-reveal">
          {reader && featured && <Link className="btn primary" to={'/books/' + featured.id}><BookOpen size={18} aria-hidden="true" /> Open book</Link>}
          {!reader && <Link className="btn primary" to="/register"><BookOpen size={18} aria-hidden="true" /> Start reading</Link>}
          <Link className="btn secondary" to="/discover"><Search size={18} aria-hidden="true" /> Browse the catalog</Link>
        </div>
      </div>
      {!reader && featured && supportsWebGL() && <p className="hero-caption hero-reveal">On the cover: <Link to={'/books/' + featured.id}>{featured.title}</Link> by {featured.author.name}</p>}
    </div>
  </section>
}
