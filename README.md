# Medicstock Demo

Prototype รับเข้า / เบิก (FEFO) / แจ้งเตือนผ่าน LINE Official Account ใช้ข้อมูลจำลองเท่านั้น ไม่พร้อมใช้งานจริง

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

## ส่งเข้า LINE จริง

ปุ่มอยู่ที่ **รายงาน > ใกล้หมดอายุ** ใช้ได้เฉพาะเมื่อเปิดแอปใน LINE บน Vercel

- ตั้ง environment variables ใน Vercel: `LINE_CHANNEL_ACCESS_TOKEN`, `LIFF_ID`, `LINE_SENDER_IDS` (userId ที่ส่งได้ คั่นด้วย `,`)
- เปิด scope `openid` ของ LIFF app ใน LINE Developers
- ยังไม่รู้ userId: กดส่งหนึ่งครั้ง ข้อความปฏิเสธจะแสดง userId ของคุณ

## Vercel (สำรอง)

เป็นเว็บ static แบบ Vite: build command `npm run build`, output directory `dist`

## โครงสร้าง

- `src/domain/` กฎธุรกิจ ข้อมูลจำลอง และ `localStorage`
- `src/pages/`, `src/components/` หน้าจอ
