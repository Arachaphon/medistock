import QRCode from 'qrcode'
import { useState } from 'react'
import { parseQr, type QrData } from '../domain/qr.ts'
import { scanQr } from '../liff.ts'

export function QrSvg({ text }: { text: string }) {
  const { size, data } = QRCode.create(text, { errorCorrectionLevel: 'M' }).modules
  let path = ''
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (data[y * size + x]) path += `M${x + 2} ${y + 2}h1v1h-1z`
    }
  }
  return (
    <svg className="qr" viewBox={`0 0 ${size + 4} ${size + 4}`} shapeRendering="crispEdges" aria-hidden="true">
      <rect width="100%" height="100%" fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  )
}

/** Reads a lot sticker with the camera through LINE. */
export default function ScanButton({ label = 'สแกน QR', onScan }: { label?: string; onScan: (data: QrData) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const scan = async () => {
    setBusy(true)
    setError('')
    try {
      const text = await scanQr()
      const data = text ? parseQr(text) : null
      if (data) onScan(data)
      else if (text) setError('QR นี้ไม่ใช่สติกเกอร์ของ MediStock')
    } catch (cause) {
      console.warn('Scan failed', cause)
      setError('เปิดกล้องไม่ได้ ให้เปิดแอปใน LINE หรือค้นหาและเลือกจากรายการแทน')
    }
    setBusy(false)
  }

  return (
    <>
      <button type="button" className="btn scan" disabled={busy} onClick={scan}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3M4 12h16" />
        </svg>
        {label}
      </button>
      {error && (
        <div className="alert error" role="alert">
          {error}
        </div>
      )}
    </>
  )
}
