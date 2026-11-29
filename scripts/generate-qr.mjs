// Writes public/qr-stickers.html, a printable sheet of the demo QR stickers.
import { mkdir, writeFile } from 'node:fs/promises'
import QRCode from 'qrcode'
import { formatQr, QR_SET } from '../src/domain/qr.ts'
import { SKUS } from '../src/domain/seed.ts'

const stickers = await Promise.all(
  QR_SET.map(async (data) => {
    const text = formatQr(data)
    const svg = await QRCode.toString(text, { type: 'svg', errorCorrectionLevel: 'M', margin: 2 })
    const name = SKUS.find((s) => s.code === data.sku).name
    return `<figure>${svg}<figcaption><b>${data.sku} · ${data.lot}</b><span>${name}</span><span>EXP ${data.expiry}</span><code>${text}</code></figcaption></figure>`
  }),
)

const html = `<!doctype html>
<html lang="th">
<head>
<meta charset="UTF-8">
<title>Medicstock Demo QR Stickers</title>
<style>
  @page { size: A4; margin: 10mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Noto Sans Thai', 'Leelawadee UI', sans-serif; padding: 10mm; }
  h1 { font-size: 14pt; margin-bottom: 4mm; }
  .sheet { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4mm; }
  figure { border: 1px dashed #888; border-radius: 3mm; padding: 3mm; text-align: center; break-inside: avoid; }
  svg { width: 38mm; height: 38mm; }
  figcaption { display: flex; flex-direction: column; font-size: 9pt; }
  code { font-size: 7pt; }
  @media print { body { padding: 0; } }
</style>
</head>
<body>
<h1>QR สติกเกอร์จำลอง (Demo เท่านั้น)</h1>
<div class="sheet">
${stickers.join('\n')}
</div>
</body>
</html>
`

await mkdir(new URL('../public/', import.meta.url), { recursive: true })
await writeFile(new URL('../public/qr-stickers.html', import.meta.url), html)
console.log(`wrote public/qr-stickers.html with ${stickers.length} stickers`)
