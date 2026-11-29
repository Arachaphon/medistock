# Medicstock Demo

Prototype รับเข้า / เบิก (FEFO) / แจ้งเตือน LINE จำลอง ใช้ข้อมูลจำลองเท่านั้น ไม่พร้อมใช้งานจริง

ข้อกำหนด: [docs/spec.md](docs/spec.md) · สคริปต์ Demo: [docs/demo-script.md](docs/demo-script.md)

## รันในเครื่อง

ต้องมี Node.js (ทดสอบกับ v24)

```
npm install
npm run dev
```

## คำสั่งอื่น

| คำสั่ง | ผล |
|---|---|
| `npm test` | ทดสอบกฎธุรกิจ |
| `npm run build` | ตรวจ type และสร้างไฟล์ใน `dist/` |
| `npm run preview` | เปิดผลที่ build แล้ว |
| `npm run qr` | สร้าง `public/qr-stickers.html` ใหม่ (เปิดแล้วสั่งพิมพ์ A4) |

## Vercel (สำรอง)

เป็นเว็บ static แบบ Vite: build command `npm run build`, output directory `dist`

## โครงสร้าง

- `src/domain/` กฎธุรกิจ ข้อมูลจำลอง และ `localStorage`
- `src/pages/`, `src/components/` หน้าจอ
