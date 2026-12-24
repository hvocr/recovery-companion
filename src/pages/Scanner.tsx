import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { saveScan } from '../lib/db'
import { startBarcodeScan, buildScanLog } from '../lib/scan'

export default function Scanner() {
  const nav = useNavigate()
  const videoRef = useRef<HTMLVideoElement>(null)
  const [type, setType] = useState<'medicine' | 'food'>('medicine')
  const [result, setResult] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [scanning, setScanning] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    let handle: { stop: () => void } | null = null
    setScanning(true)
    startBarcodeScan(
      video,
      async (text) => {
        setResult(text)
        setScanning(false)
        try {
          await saveScan(buildScanLog(text, type))
        } catch (e: any) {
          setError(e?.message ?? 'Save failed')
        }
      },
      (m) => setError(m),
    ).then((h) => (handle = h))
    return () => handle?.stop()
  }, [type])

  return (
    <div className="mx-auto max-w-md p-6">
      <h1 className="mb-4 text-2xl font-bold">Scan food or medicine</h1>
      <div className="mb-3 flex gap-2">
        <button onClick={() => setType('medicine')} className={`rounded p-2 text-sm ${type === 'medicine' ? 'bg-cyan-600' : 'bg-slate-700'}`}>Medicine</button>
        <button onClick={() => setType('food')} className={`rounded p-2 text-sm ${type === 'food' ? 'bg-cyan-600' : 'bg-slate-700'}`}>Food</button>
      </div>
      <video ref={videoRef} className="w-full rounded bg-black" autoPlay muted playsInline />
      {scanning && <p className="mt-2 text-sm text-slate-400">Scanning…</p>}
      {result && <p className="mt-2 text-sm text-green-400">Scanned: {result}</p>}
      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
      <div className="mt-4 flex gap-2">
        <button onClick={() => nav('/log')} className="rounded bg-slate-700 p-2 text-sm">Back to log</button>
        <button onClick={() => nav('/')} className="rounded bg-slate-700 p-2 text-sm">Dashboard</button>
      </div>
    </div>
  )
}
