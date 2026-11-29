import { useEffect, useRef, useState } from 'react'
import { Alert } from './common.tsx'

type Props = { onResult: (text: string) => void; onClose: () => void }

/** Reads a QR code with the browser's camera. The camera stops when this closes. */
export default function CameraScanner({ onResult, onClose }: Props) {
  const video = useRef<HTMLVideoElement>(null)
  const report = useRef(onResult)
  report.current = onResult
  const [error, setError] = useState('')

  useEffect(() => {
    let closed = false
    let stop = () => {}
    const start = async () => {
      const { default: QrScanner } = await import('qr-scanner')
      if (closed) return
      let done = false
      const scanner = new QrScanner(
        video.current!,
        ({ data }) => {
          // The same sticker is decoded on every frame, so report it once.
          if (done) return
          done = true
          scanner.stop()
          report.current(data)
        },
        { preferredCamera: 'environment', returnDetailedScanResult: true },
      )
      stop = () => scanner.destroy()
      try {
        await scanner.start()
      } catch (cause) {
        console.warn('Camera failed', cause)
        const found = await QrScanner.hasCamera()
        if (closed) return
        setError(
          found
            ? 'เปิดกล้องไม่ได้ ให้อนุญาตการใช้กล้องแล้วลองใหม่ หรือค้นหาและเลือกจากรายการแทน'
            : 'ไม่พบกล้องในอุปกรณ์นี้ ให้ค้นหาและเลือกจากรายการแทน',
        )
      }
    }
    start().catch((cause) => {
      console.warn('Scanner failed to load', cause)
      if (!closed) setError('เปิดตัวสแกนไม่ได้ ให้ค้นหาและเลือกจากรายการแทน')
    })
    return () => {
      closed = true
      stop()
    }
  }, [])

  return (
    <div className="overlay" role="dialog" aria-label="สแกน QR">
      <div className="sheet camera">
        <div className="sheet-head">
          <h3>สแกน QR</h3>
          <button type="button" className="link" onClick={onClose}>
            ปิด
          </button>
        </div>
        {error ? <Alert tone="error">{error}</Alert> : <p className="hint">ส่องกล้องไปที่ QR บนสติกเกอร์</p>}
        <video ref={video} hidden={!!error} muted playsInline />
      </div>
    </div>
  )
}
