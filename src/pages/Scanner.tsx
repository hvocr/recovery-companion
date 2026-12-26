import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { saveScan } from '../lib/db'
import { startBarcodeScan, buildScanLog } from '../lib/scan'
import { identifyFood } from '../lib/vision'
import { Card, Button, PageHeader } from '../components/ui'
import { Camera, Loader2 } from 'lucide-react'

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
    startBarcodeScan(video, async (text) => {
      setResult(text); setScanning(false)
      try { await saveScan(buildScanLog(text, type)) } catch (e: any) { setError(e?.message ?? 'Save failed') }
    }, (m) => setError(m)).then((h) => (handle = h))
    return () => handle?.stop()
  }, [type])

  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setIdentifying(true); setError(null); setPhotoResult(null)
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
    <div className="mx-auto max-w-md p-5">
      <PageHeader title="Scan" subtitle="Barcode or food photo" />
      <div className="mb-3 flex gap-2">
        <Button variant={type === 'medicine' ? 'primary' : 'ghost'} onClick={() => setType('medicine')} className="flex-1">Medicine</Button>
        <Button variant={type === 'food' ? 'primary' : 'ghost'} onClick={() => setType('food')} className="flex-1">Food</Button>
      </div>
      <Card className="overflow-hidden p-0">
        <video ref={videoRef} className="aspect-video w-full bg-black" autoPlay muted playsInline />
        <div className="p-3 text-center text-sm text-slate-400">
          {scanning ? 'Scanning barcode…' : result ? <span className="text-green-400">Barcode: {result}</span> : 'Point camera at a barcode'}
        </div>
      </Card>

      <Card className="mt-4">
        <div className="mb-2 flex items-center gap-2 font-semibold"><Camera size={16} /> Food photo (AI)</div>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={onPhoto} className="text-sm text-slate-300" />
        {identifying && <div className="mt-2 flex items-center gap-2 text-sm text-slate-400"><Loader2 className="animate-spin" size={14} /> Identifying…</div>}
        {photoResult && <p className="mt-2 text-sm text-green-400">{photoResult}</p>}
      </Card>

      {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
      <div className="mt-4 flex gap-2">
        <Button variant="ghost" onClick={() => nav('/log')} className="flex-1">Back to log</Button>
        <Button variant="ghost" onClick={() => nav('/')} className="flex-1">Dashboard</Button>
      </div>
    </div>
  )
}
