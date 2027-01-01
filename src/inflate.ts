import { BufferGeometry, Float32BufferAttribute } from 'three'

// Solve -Δh = 2 inside the ink with a zero-height silhouette.
// Coarse-to-fine relaxation lets even thick strokes round out quickly.
function pressure(mask: Uint8Array, size: number): Float32Array {
  const field = new Float32Array(size * size)
  if (size >= 32) {
    const half = size / 2
    const coarse = new Uint8Array(half * half)
    for (let i = 0; i < coarse.length; i++) {
      coarse[i] = mask[2 * (i % half) + 2 * size * Math.floor(i / half)]
    }
    const previous = pressure(coarse, half)
    for (let i = 0; i < field.length; i++) {
      if (mask[i])
        field[i] = 4 * previous[Math.floor((i % size) / 2) + half * Math.floor(i / size / 2)]
    }
  }
  for (let pass = 0; pass < 36; pass++) {
    for (let i = size; i < field.length - size; ++i) {
      if (!mask[i]) continue
      const average = (field[i - 1] + field[i + 1] + field[i - size] + field[i + size] + 2) / 4
      field[i] += 1.55 * (average - field[i])
    }
  }
  return field
}

export function inflate(char: string) {
  const n = 224
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = n
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  // WebKit may ignore variable axes in canvas text. Use the pinned six-glyph subset.
  ctx.font = '900 200px Parade'
  const m = ctx.measureText(char)
  const scale =
    (n - 16) /
    Math.max(
      m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
      m.actualBoundingBoxAscent + m.actualBoundingBoxDescent,
    )
  ctx.translate(n / 2, n / 2)
  ctx.scale(scale, scale)
  ctx.fillText(
    char,
    (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2,
    (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
  )
  const pixels = ctx.getImageData(0, 0, n, n).data
  const mask = Uint8Array.from({ length: n * n }, (_, i) => Number(pixels[i * 4 + 3] > 127))
  const field = pressure(mask, n)
  const front = new Int32Array(n * n).fill(-1)
  const back = new Int32Array(n * n).fill(-1)
  const coords: number[] = []
  const faces: number[] = []
  const neighbors = [-1, 1, -n, n]
  for (let i = 0; i < mask.length; ++i) {
    if (!mask[i] && !neighbors.some((d) => mask[i + d])) continue
    const x = (i % n) - n / 2,
      y = n / 2 - Math.floor(i / n)
    const z = 1.55 * Math.sqrt(Math.max(0, field[i]))
    front[i] = back[i] = coords.length / 3
    coords.push(x, y, z)
    if (mask[i]) {
      back[i] = coords.length / 3
      coords.push(x, y, -z)
    }
  }
  // The two shells share their outer ring, including around counters.
  function triangle(i: number, j: number, k: number) {
    if (mask[i] || mask[j] || mask[k])
      faces.push(front[i], front[j], front[k], back[k], back[j], back[i])
  }
  for (let i = n; i < mask.length - n; ++i) {
    const a = i,
      b = i + n,
      c = b + 1,
      d = i + 1
    if (mask[a] + mask[c] > mask[b] + mask[d]) {
      triangle(a, b, d)
      triangle(b, c, d)
    } else {
      triangle(a, b, c)
      triangle(a, c, d)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setIndex(faces)
  geometry.setAttribute('position', new Float32BufferAttribute(coords, 3))
  const pos = geometry.getAttribute('position')
  const sum = new Float32Array(coords.length)
  const count = new Uint8Array(pos.count)
  for (const i of faces) count[i]++
  // Smooth out pixel steps before computing specular normals.
  for (let pass = 0; pass < 26; pass++) {
    sum.fill(0)
    for (let j = 0; j < faces.length; j++) {
      const a = faces[j] * 3,
        b = faces[j % 3 === 2 ? j - 2 : j + 1] * 3
      for (let c = 0; c < 3; c++) sum[a + c] += pos.array[b + c]
    }
    for (let i = 0; i < sum.length; i++) {
      if (count[Math.floor(i / 3)])
        pos.array[i] = pos.array[i] * 0.25 + (0.75 * sum[i]) / count[Math.floor(i / 3)]
    }
  }
  geometry.center()
  geometry.computeVertexNormals()
  return geometry
}
