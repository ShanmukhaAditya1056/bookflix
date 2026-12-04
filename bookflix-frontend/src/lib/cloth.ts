// Bookcloth colours for books without cover art. Shared by the CSS covers and the 3D hero book.
export const cloths = [
  { name: 'oxblood', base: '#6b1f2e', deep: '#3d1019' },
  { name: 'bottle', base: '#1f4a3c', deep: '#0f2620' },
  { name: 'navy', base: '#22335a', deep: '#111a30' },
  { name: 'plum', base: '#4a2742', deep: '#261422' },
  { name: 'tobacco', base: '#6a4426', deep: '#352113' },
  { name: 'slate', base: '#36424a', deep: '#1a2126' },
] as const

export function clothFor(id: number) {
  return cloths[((id % cloths.length) + cloths.length) % cloths.length]
}

export const gilt = '#d6b370'
