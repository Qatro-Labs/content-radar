import { describe, expect, it } from 'vitest'

import type { components } from '@/types/api'

import { hashtagLine, piecePlainText, sourcesPhrase, writeButtonLabel } from '../pieceView'

type BriefPiece = components['schemas']['BriefPiece']

const PIECE: BriefPiece = {
  brief_id: 18,
  attempt: 0,
  platform: 'instagram',
  format: 'carousel',
  title: 'Antes de armar un equipo de agentes',
  blocks: [
    {
      label: 'Diapositiva 1',
      text: '¿Tu equipo copia pedidos a mano?',
      on_screen: 'Foto de un escritorio',
    },
    { label: 'Diapositiva 2', text: 'Elige un solo proceso.', on_screen: null },
  ],
  caption: 'Empieza por una tarea.',
  hashtags: ['IA', 'pymes'],
  sources: ['https://example.com/a'],
  notes: ['Se quitaron 1 frases con cifras que no están en el brief ni en sus fuentes.'],
  model: 'claude-sonnet-5-5',
}

describe('pieceView', () => {
  it('nombra el botón por lo que escribe', () => {
    expect(writeButtonLabel('short_video')).toBe('Escribir el guion')
    expect(writeButtonLabel('article')).toBe('Escribir el artículo')
  })

  it('dice las fuentes en singular y en plural', () => {
    expect(sourcesPhrase(1)).toBe('su única fuente')
    expect(sourcesPhrase(5)).toBe('sus 5 fuentes')
  })

  it('pone # delante de cada hashtag', () => {
    expect(hashtagLine(['IA', 'pymes'])).toBe('#IA #pymes')
  })

  it('copia la pieza lista para pegar, sin las notas de revisión', () => {
    expect(piecePlainText(PIECE)).toBe(
      [
        'Antes de armar un equipo de agentes',
        'Diapositiva 1\n¿Tu equipo copia pedidos a mano?\n[Diseño: Foto de un escritorio]',
        'Diapositiva 2\nElige un solo proceso.',
        'Empieza por una tarea.',
        '#IA #pymes',
        'Fuentes:\nhttps://example.com/a',
      ].join('\n\n'),
    )
  })
})
