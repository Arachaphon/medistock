import QRCode from 'qrcode'
import { useState } from 'react'
import { parseQr, type QrData } from '../domain/qr.ts'
import { canScanWithLine, scanWithLine } from '../liff.ts'
import CameraScanner from './CameraScanner.tsx'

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

/** Reads a lot sticker with LINE's reader inside the LINE app, otherwise with the browser's camera. */
export default function ScanButton({ label = 'สแกน QR', onScan }: { label?: string; onScan: (data: QrData) => void }) {
  const [busy, setBusy] = useState(false)
  const [camera, setCamera] = useState(false)
  const [error, setError] = useState('')

  const read = (text: string) => {
    const data = parseQr(text)
    if (data) onScan(data)
    else setError('QR นี้ไม่ใช่สติกเกอร์ของ MediStock')
  }

  const scan = async () => {
    setBusy(true)
    setError('')
    try {
      if (await canScanWithLine()) {
        const text = await scanWithLine()
        if (text) read(text)
      } else {
        setCamera(true)
      }
    } catch (cause) {
      console.warn('LINE scan failed', cause)
      setCamera(true)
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
      {camera && (
        <CameraScanner
          onClose={() => setCamera(false)}
          onResult={(text) => {
            setCamera(false)
            read(text)
          }}
        />
      )}
    </>
  )
}
