// One shared dynamic import so the intro can preload the 3D chunk that the hero renders.
export const loadHeroScene = () => import('./hero-scene')
