import * as THREE from 'three'
import { clothFor, gilt } from '../../lib/cloth'
import type { Book } from '../../types/api'

export const displayFont = '"IM Fell English", Georgia, serif'

type Cover = Pick<Book, 'id' | 'title'> & { author: string }
const placeholder: Cover = { id: 0, title: 'Bookflix', author: 'A library of classics' }

function canvas(width: number, height: number) {
  const element = document.createElement('canvas')
  element.width = width
  element.height = height
  return [element, element.getContext('2d')!] as const
}

function cloth(context: CanvasRenderingContext2D, width: number, height: number, base: string, deep: string) {
  const fill = context.createRadialGradient(width * 0.65, height * 0.3, 0, width * 0.5, height * 0.5, height * 0.8)
  fill.addColorStop(0, base)
  fill.addColorStop(1, deep)
  context.fillStyle = fill
  context.fillRect(0, 0, width, height)
  // Woven texture: two faint diagonal hatchings.
  context.globalAlpha = 0.05
  context.strokeStyle = '#ffffff'
  for (let offset = -height; offset < width; offset += 4) {
    context.beginPath(); context.moveTo(offset, 0); context.lineTo(offset + height, height); context.stroke()
    context.beginPath(); context.moveTo(offset + height, 0); context.lineTo(offset, height); context.stroke()
  }
  context.globalAlpha = 1
}

function wrap(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const next = line ? line + ' ' + word : word
    if (line && context.measureText(next).width > maxWidth) { lines.push(line); line = word } else line = next
  }
  if (line) lines.push(line)
  return lines
}

function texture(element: HTMLCanvasElement) {
  const result = new THREE.CanvasTexture(element)
  result.colorSpace = THREE.SRGBColorSpace
  result.anisotropy = 4
  return result
}

function coverTexture(book: Cover) {
  const width = 512, height = 768
  const { base, deep } = clothFor(book.id)
  const [element, context] = canvas(width, height)
  cloth(context, width, height, base, deep)
  // Hinge crease near the spine.
  const hinge = context.createLinearGradient(0, 0, 40, 0)
  hinge.addColorStop(0, 'rgba(0,0,0,.55)'); hinge.addColorStop(0.6, 'rgba(255,255,255,.06)'); hinge.addColorStop(1, 'rgba(0,0,0,0)')
  context.fillStyle = hinge
  context.fillRect(0, 0, 40, height)
  // Gilt double frame.
  context.strokeStyle = gilt
  context.lineWidth = 3
  context.strokeRect(58, 46, width - 104, height - 92)
  context.lineWidth = 1.5
  context.strokeRect(70, 58, width - 128, height - 116)

  context.fillStyle = gilt
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  let size = 64
  let lines: string[] = []
  for (; size >= 34; size -= 4) {
    context.font = `${size}px ${displayFont}`
    lines = wrap(context, book.title, width - 190)
    if (lines.length <= 4) break
  }
  lines = lines.slice(0, 4)
  const lineHeight = size * 1.12
  const top = height * 0.4 - ((lines.length - 1) * lineHeight) / 2
  lines.forEach((line, index) => context.fillText(line, width / 2 + 10, top + index * lineHeight))

  context.font = `40px ${displayFont}`
  context.fillText('❦', width / 2 + 10, top + lines.length * lineHeight + 26)
  context.font = `600 22px "Hanken Grotesk Variable", sans-serif`
  context.letterSpacing = '4px'
  context.fillText(book.author.toUpperCase().slice(0, 32), width / 2 + 10, height - 128)
  return texture(element)
}

function spineTexture(book: Cover) {
  const width = 128, height = 768
  const { base, deep } = clothFor(book.id)
  const [element, context] = canvas(width, height)
  cloth(context, width, height, base, deep)
  context.fillStyle = gilt
  for (const y of [70, 80, height - 80, height - 70]) context.fillRect(14, y, width - 28, 3)
  context.save()
  context.translate(width / 2, height / 2)
  context.rotate(Math.PI / 2)
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.font = `44px ${displayFont}`
  const title = book.title.length > 26 ? book.title.slice(0, 25) + '…' : book.title
  context.fillText(title, 0, 0)
  context.restore()
  return texture(element)
}

function pageTexture(vertical: boolean) {
  const [element, context] = canvas(256, 256)
  context.fillStyle = '#efe4d0'
  context.fillRect(0, 0, 256, 256)
  context.fillStyle = 'rgba(120, 96, 70, .22)'
  for (let i = 0; i < 256; i += 3) {
    if (vertical) context.fillRect(i, 0, 1, 256)
    else context.fillRect(0, i, 256, 1)
  }
  return texture(element)
}

/** Materials for a BoxGeometry, ordered +x (fore-edge), -x (spine), +y, -y (page edges), +z (front), -z (back). */
export function bookMaterials(book: Book | undefined) {
  const cover = book ? { id: book.id, title: book.title, author: book.author.name } : placeholder
  const { deep } = clothFor(cover.id)
  const textures = [pageTexture(true), spineTexture(cover), pageTexture(false), coverTexture(cover)]
  const [foreEdge, spine, pages, front] = textures
  const paper = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, roughness: 0.9 })
  const board = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, roughness: 0.72, metalness: 0.04 })
  const materials = [
    paper(foreEdge), board(spine), paper(pages), paper(pages), board(front),
    new THREE.MeshStandardMaterial({ color: deep, roughness: 0.8 }),
  ]
  return {
    materials,
    dispose() {
      textures.forEach(item => item.dispose())
      materials.forEach(item => item.dispose())
    },
  }
}
