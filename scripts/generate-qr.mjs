// Writes public/qr-stickers.html, a printable sheet of the demo QR stickers.
import { mkdir, writeFile } from 'node:fs/promises'
import QRCode from 'qrcode'
import { formatQr, QR_SET } from '../src/domain/qr.ts'
import { SKUS } from '../src/domain/seed.ts'

/** What each sticker demonstrates, starting from the sample data. One entry per line of text. */
const NOTES = {
  L001A: ['เบิกผ่าน', 'รับเข้า Lot เดิม'],
  L001B: ['เบิกถูกบล็อก', 'ยังไม่ถึงลำดับ'],
  L001C: ['รับเข้า Lot ใหม่', 'เบิกไม่ได้จนกว่าจะรับเข้า'],
  L002A: ['เบิกผ่าน', 'วันหมดอายุเท่ากัน รับเข้าก่อน'],
  L002B: ['เบิกถูกบล็อก', 'วันหมดอายุเท่ากัน รับเข้าทีหลัง'],
  L005A: ['เบิกถูกบล็อก', 'หมดอายุหลัง L005B'],
  L005B: ['เบิกผ่าน', 'รับเข้าทีหลังแต่หมดอายุก่อน'],
  L009A: ['เบิกผ่าน', 'ใกล้หมด และใกล้หมดอายุ'],
  L009B: ['เบิกถูกบล็อก', 'รับเข้า 22 แล้วหายจากใกล้หมด'],
  L011A: ['หมดอายุแล้ว', 'ห้ามเบิก และห้ามรับเข้า'],
  L011B: ['เบิกผ่าน', 'ข้าม Lot ที่หมดอายุ'],
}

const stickers = await Promise.all(
  QR_SET.map(async (data) => {
    const text = formatQr(data)
    const svg = await QRCode.toString(text, { type: 'svg', errorCorrectionLevel: 'M', margin: 2 })
    const name = SKUS.find((s) => s.code === data.sku).name
    const notes = NOTES[data.lot]
    if (!notes) throw new Error(`no note for ${data.lot}`)
    const note = notes.map((line) => `<em>${line}</em>`).join('')
    return `<figure>${svg}<figcaption><b>${data.sku} · ${data.lot}</b><span>${name}</span><span>EXP ${data.expiry}</span><code>${text}</code>${note}</figcaption><button type="button">ดาวน์โหลดรูป</button></figure>`
  }),
)

const html = `<!doctype html>
<html lang="th">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Medicstock Demo QR Stickers</title>
<style>
  @page { size: A4; margin: 10mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Noto Sans Thai', 'Leelawadee UI', sans-serif; padding: 10mm; }
  h1 { font-size: 14pt; margin-bottom: 4mm; }
  p { font-size: 10pt; margin-bottom: 4mm; }
  .sheet { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4mm; }
  figure { display: flex; flex-direction: column; align-items: center; border: 1px dashed #888; border-radius: 3mm; padding: 3mm; text-align: center; break-inside: avoid; }
  svg { width: 38mm; height: 38mm; max-width: 100%; }
  figcaption { display: flex; flex-direction: column; font-size: 9pt; }
  code { font-size: 7pt; overflow-wrap: anywhere; }
  em { font-style: normal; color: #0b3f99; font-weight: 700; }
  em + em { font-weight: 400; }
  button { margin-top: auto; padding: 2mm 4mm; border: 0; border-radius: 2mm; background: #0b3f99; color: #fff; font: inherit; font-size: 9pt; cursor: pointer; }
  figcaption { margin-bottom: 2mm; }
  #all { margin-bottom: 4mm; }
  @media (max-width: 600px) { body { padding: 4mm; } .sheet { grid-template-columns: repeat(2, 1fr); } }
  @media print { body { padding: 0; } button, p { display: none; } }
</style>
</head>
<body>
<h1>QR สติกเกอร์จำลอง (Demo เท่านั้น)</h1>
<p>สแกนด้วยปุ่ม "สแกน QR" ในแอป · หน้าคงเหลือ: เปิดรายละเอียดสินค้า · หน้ารับเข้า: กรอกสินค้า Lot และวันหมดอายุให้ · หน้าเบิก: ตรวจว่าเป็น Lot ที่ต้องเบิกก่อน<br>ผลใต้ QR นับจากข้อมูลตัวอย่างเริ่มต้น</p>
<button type="button" id="all">ดาวน์โหลดทุกดวงเป็นรูปเดียว</button>
<div class="sheet">
${stickers.join('\n')}
</div>
<script src="qr-download.js"></script>
</body>
</html>
`

await mkdir(new URL('../public/', import.meta.url), { recursive: true })
await writeFile(new URL('../public/qr-stickers.html', import.meta.url), html)
console.log(`wrote public/qr-stickers.html with ${stickers.length} stickers`)
