// Gera os ícones do app (PNG) sem dependências: fundo azul com três barras
// crescentes e uma seta. Rode com: node scripts/gerar-icones.mjs
import { writeFileSync, mkdirSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const AZUL = [37, 125, 224]
const BRANCO = [255, 255, 255]

// ---- PNG mínimo (RGBA 8 bits) ----
const TABELA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
function crc32(buf) {
  let c = 0xffffffff
  for (const b of buf) c = TABELA_CRC[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function bloco(tipo, dados) {
  const tam = Buffer.alloc(4)
  tam.writeUInt32BE(dados.length)
  const corpo = Buffer.concat([Buffer.from(tipo), dados])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(corpo))
  return Buffer.concat([tam, corpo, crc])
}
function png(tamanho, pixels) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(tamanho, 0)
  ihdr.writeUInt32BE(tamanho, 4)
  ihdr[8] = 8 // bits
  ihdr[9] = 6 // RGBA
  const linhas = Buffer.alloc(tamanho * (tamanho * 4 + 1))
  for (let y = 0; y < tamanho; y++) {
    linhas[y * (tamanho * 4 + 1)] = 0 // sem filtro
    pixels.copy(linhas, y * (tamanho * 4 + 1) + 1, y * tamanho * 4, (y + 1) * tamanho * 4)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco('IHDR', ihdr),
    bloco('IDAT', deflateSync(linhas, { level: 9 })),
    bloco('IEND', Buffer.alloc(0)),
  ])
}

// ---- Desenho em coordenadas 0..1 ----
// cheio: fundo ocupa o quadrado todo (maskable / Apple); senão, cantos arredondados.
// escala: tamanho do desenho dentro do ícone (maskable precisa de margem de segurança).
function cor(x, y, { cheio, escala }) {
  if (!cheio) {
    const r = 0.22
    const dx = Math.max(r - x, 0, x - (1 - r))
    const dy = Math.max(r - y, 0, y - (1 - r))
    if (dx * dx + dy * dy > r * r) return null // fora do quadrado arredondado
  }
  // Coordenadas do desenho, centralizado e reduzido pela escala.
  const u = (x - 0.5) / escala + 0.5
  const v = (y - 0.5) / escala + 0.5
  const barras = [
    [0.2, 0.62],
    [0.42, 0.48],
    [0.64, 0.32],
  ]
  for (const [inicio, topo] of barras) {
    if (u >= inicio && u <= inicio + 0.16 && v >= topo && v <= 0.8) return BRANCO
  }
  // Linha de base
  if (u >= 0.16 && u <= 0.84 && v >= 0.82 && v <= 0.86) return BRANCO
  // Seta subindo (linha grossa de (0.2,0.5) a (0.78,0.18)) + ponta
  const [ax, ay, bx, by] = [0.2, 0.5, 0.74, 0.2]
  const t = Math.max(0, Math.min(1, ((u - ax) * (bx - ax) + (v - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
  const d = Math.hypot(u - (ax + t * (bx - ax)), v - (ay + t * (by - ay)))
  if (d < 0.035 && v < 0.6) return BRANCO
  // Ponta da seta: triângulo em (0.82, 0.14)
  const [px, py] = [0.82, 0.14]
  if (u <= px && v >= py && u - 0.62 >= (v - py) * 0.2 && (px - u) + (v - py) <= 0.2 && u >= 0.62 && v <= 0.34) {
    if ((u - 0.62) * 1 >= (v - py) * 1.0 - 0.0) return BRANCO
  }
  return AZUL
}

function icone(tamanho, opcoes) {
  const pixels = Buffer.alloc(tamanho * tamanho * 4)
  const A = 4 // anti-serrilhado: 4x4 amostras por pixel
  for (let y = 0; y < tamanho; y++) {
    for (let x = 0; x < tamanho; x++) {
      let r = 0, g = 0, b = 0, a = 0
      for (let sy = 0; sy < A; sy++) {
        for (let sx = 0; sx < A; sx++) {
          const c = cor((x + (sx + 0.5) / A) / tamanho, (y + (sy + 0.5) / A) / tamanho, opcoes)
          if (c) {
            r += c[0]; g += c[1]; b += c[2]; a += 1
          }
        }
      }
      const i = (y * tamanho + x) * 4
      const n = A * A
      pixels[i] = a ? r / a : 0
      pixels[i + 1] = a ? g / a : 0
      pixels[i + 2] = a ? b / a : 0
      pixels[i + 3] = (a / n) * 255
    }
  }
  return png(tamanho, pixels)
}

mkdirSync('public/icons', { recursive: true })
const arquivos = [
  ['public/icons/icon-192.png', 192, { cheio: false, escala: 1 }],
  ['public/icons/icon-512.png', 512, { cheio: false, escala: 1 }],
  ['public/icons/icon-maskable-512.png', 512, { cheio: true, escala: 0.72 }], // zona segura do Android
  ['public/icons/apple-touch-icon.png', 180, { cheio: true, escala: 0.86 }], // iPhone arredonda sozinho
  ['public/icons/favicon-32.png', 32, { cheio: false, escala: 1 }],
]
for (const [caminho, tamanho, opcoes] of arquivos) {
  writeFileSync(caminho, icone(tamanho, opcoes))
  console.log('gerado', caminho)
}
