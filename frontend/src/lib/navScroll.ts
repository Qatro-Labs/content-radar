// Por debajo de 768 px la navegación es una fila que se desliza (propuesta B, 28/11): la entrada
// actual se centra y un degradado avisa de que hay más entradas a cada lado.

// Un píxel de margen: con zoom o pantallas de alta densidad, `scrollLeft` no llega exacto al final.
const EDGE_TOLERANCE_PX = 1

interface ScrollBox {
  clientWidth: number
  scrollWidth: number
}

export function centeredScrollLeft(bar: ScrollBox, entry: { left: number; width: number }): number {
  const target = entry.left + entry.width / 2 - bar.clientWidth / 2
  const max = Math.max(bar.scrollWidth - bar.clientWidth, 0)
  return Math.min(Math.max(target, 0), max)
}

export function edgeFades(bar: ScrollBox & { scrollLeft: number }): {
  start: boolean
  end: boolean
} {
  const hidden = bar.scrollWidth - bar.clientWidth
  return {
    start: bar.scrollLeft > EDGE_TOLERANCE_PX,
    end: hidden - bar.scrollLeft > EDGE_TOLERANCE_PX,
  }
}
