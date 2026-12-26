import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { saveScan } from '../lib/db'
import { startBarcodeScan, buildScanLog } from '../lib/scan'
import { identifyFood } from '../lib/vision'

export default function Scanner() {
  const nav = useNavigate()
  const videoRef = useRef<HTMLVideoElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [type, setType] = useState<'medicine' | 'food'>('medicine')
  const [result, setResult] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [scanning, setScanning] = useState(false)
  const [identifying, setIdentifying] = useState(false)
  const [photoResult, setPhotoResult] = useState<string | null>(null)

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

  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setIdentifying(true)
    setError(null)
    setPhotoResult(null)
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const r = new FileReader()
        r.onload = () => resolve(String(r.result).split(',')[1] ?? '')
        r.onerror = () => reject(new Error('read failed'))
        r.readAsDataURL(file)
      })
      const info = await identifyFood(base64)
      const name = info.calories ? `${info.name} (~${info.calories} kcal)` : info.name
      setPhotoResult(info.notes ? `${name} — ${info.notes}` : name)
      await saveScan(buildScanLog(`photo:${Date.now()}`, 'food', info.name))
    } catch (err: any) {
      setError(err?.message ?? 'Photo scan failed')
    } finally {
      setIdentifying(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="mx-auto max-w-md p-6">
      <h1 className="mb-4 text-2xl font-bold">Scan food or medicine</h1>
      <div className="mb-3 flex gap-2">
        <button onClick={() => setType('medicine')} className={`rounded p-2 text-sm ${type === 'medicine' ? 'bg-cyan-600' : 'bg-slate-700'}`}>Medicine</button>
        <button onClick={() => setType('food')} className={`rounded p-2 text-sm ${type === 'food' ? 'bg-cyan-600' : 'bg-slate-700'}`}>Food</button>
      </div>
      <video ref={videoRef} className="w-full rounded bg-black" autoPlay muted playsInline />
      {scanning && <p className="mt-2 text-sm text-slate-400">Scanning barcode…</p>}
      {result && <p className="mt-2 text-sm text-green-400">Barcode: {result}</p>}

      <div className="mt-4 rounded bg-slate-800 p-3">
        <div className="mb-2 text-sm font-semibold">Food photo (AI)</div>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={onPhoto} className="text-sm" />
        {identifying && <p className="mt-2 text-sm text-slate-400">Identifying…</p>}
        {photoResult && <p className="mt-2 text-sm text-green-400">{photoResult}</p>}
      </div>

      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
      <div className="mt-4 flex gap-2">
        <button onClick={() => nav('/log')} className="rounded bg-slate-700 p-2 text-sm">Back to log</button>
        <button onClick={() => nav('/')} className="rounded bg-slate-700 p-2 text-sm">Dashboard</button>
      </div>
    </div>
  )
}
