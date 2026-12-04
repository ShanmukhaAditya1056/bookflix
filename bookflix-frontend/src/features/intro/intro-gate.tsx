import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { lockScroll } from '../../app/smooth-scroll'
import { api } from '../../lib/api'
import { supportsWebGL } from '../../lib/motion'
import { loadHeroScene } from '../hero/load'
import { IntroLoader } from './intro-loader'

/** intro: the loader covers the page · opening: the boards are swinging open · done: no intro this visit, or it finished. */
export type IntroPhase = 'intro' | 'opening' | 'done'
const IntroContext = createContext<IntroPhase>('done')
export const useIntroPhase = () => useContext(IntroContext)

const seenKey = 'bookflix.intro.seen'

function alreadySeen() {
  try { return sessionStorage.getItem(seenKey) === '1' } catch { return false }
}

export function IntroGate({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<IntroPhase>(() => alreadySeen() ? 'done' : 'intro')
  const client = useQueryClient()
  const showing = phase !== 'done'

  // Work the first screen needs anyway; the progress bar reports on these.
  const tasks = useMemo<Promise<unknown>[]>(() => showing ? [
    document.fonts.ready,
    client.prefetchQuery({ queryKey: ['recommendations', 'trending', 12], queryFn: ({ signal }) => api.recommendations('trending', signal, 12) }),
    client.prefetchQuery({ queryKey: ['genres'], queryFn: ({ signal }) => api.genres(signal) }),
    ...(supportsWebGL() ? [loadHeroScene()] : []),
  ] : [], []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!showing) return
    lockScroll(true)
    return () => lockScroll(false)
  }, [showing])

  function finish() {
    try { sessionStorage.setItem(seenKey, '1') } catch { /* The intro simply plays again next visit. */ }
    setPhase('done')
    document.getElementById('main')?.focus({ preventScroll: true })
  }

  return <IntroContext.Provider value={phase}>
    <div inert={phase === 'intro'}>{children}</div>
    {showing && <IntroLoader tasks={tasks} onOpen={() => setPhase('opening')} onDone={finish} />}
  </IntroContext.Provider>
}
