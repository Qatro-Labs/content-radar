import type { components } from '@/types/api'

type Schemas = components['schemas']
type BriefFormat = Schemas['BriefFormat']
type BriefPiece = Schemas['BriefPiece']

// Qué es la pieza en cada formato y cómo se llama su texto en pantalla: en un carrusel describe la
// diapositiva; en un vídeo, el texto sobreimpreso.
export const PIECE_NAME: Record<BriefFormat, string> = {
  post: 'el post',
  carousel: 'el carrusel',
  short_video: 'el guion',
  long_video: 'el guion',
  article: 'el artículo',
}
export const ON_SCREEN_LABEL: Record<BriefFormat, string> = {
  post: 'En pantalla',
  carousel: 'Diseño',
  short_video: 'Texto en pantalla',
  long_video: 'En pantalla',
  article: 'En pantalla',
}
export const PIECE_TITLE_LABEL: Record<BriefFormat, string> = {
  post: 'Título',
  carousel: 'Título',
  short_video: 'Título del vídeo',
  long_video: 'Título del vídeo',
  article: 'Título o asunto',
}
export const CAPTION_LABEL = 'Texto de la publicación'

export function writeButtonLabel(format: BriefFormat): string {
  return `Escribir ${PIECE_NAME[format]}`
}

export function hashtagLine(tags: readonly string[]): string {
  return tags.map((tag) => `#${tag}`).join(' ')
}

// Lo que se copia: el texto listo para pegar, sin las notas de revisión.
export function piecePlainText(piece: BriefPiece): string {
  const parts: string[] = []
  if (piece.title) parts.push(piece.title)
  for (const block of piece.blocks) {
    const screen = block.on_screen ? `\n[${ON_SCREEN_LABEL[piece.format]}: ${block.on_screen}]` : ''
    parts.push(`${block.label}\n${block.text}${screen}`)
  }
  if (piece.caption) parts.push(piece.caption)
  if (piece.hashtags.length > 0) parts.push(hashtagLine(piece.hashtags))
  if (piece.sources.length > 0) parts.push(`Fuentes:\n${piece.sources.join('\n')}`)
  return parts.join('\n\n')
}

export function sourcesPhrase(count: number): string {
  return count === 1 ? 'su única fuente' : `sus ${count} fuentes`
}
