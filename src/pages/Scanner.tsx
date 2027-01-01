import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { saveScan } from '../lib/db'
import { startBarcodeScan, buildScanLog } from '../lib/scan'
import { identifyFood } from '../lib/vision'
import { Box, Card, Button, Typography, CircularProgress, Alert, LinearProgress } from '@mui/material'
import { CameraAlt, CheckCircle } from '@mui/icons-material'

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
    <Box sx={{ maxWidth: 480, mx: 'auto', p: 2 }}>
      <Typography variant="h5" sx={{ fontWeight: 600, mb: 0.5 }}>Scan</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Barcode or food photo</Typography>
      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
        <Button variant={type === 'medicine' ? 'contained' : 'outlined'} onClick={() => setType('medicine')} sx={{ flex: 1, borderRadius: 6 }}>Medicine</Button>
        <Button variant={type === 'food' ? 'contained' : 'outlined'} onClick={() => setType('food')} sx={{ flex: 1, borderRadius: 6 }}>Food</Button>
      </Box>
      <Card sx={{ overflow: 'hidden', mb: 2 }}>
        <Box component="video" ref={videoRef} autoPlay muted playsInline sx={{ width: '100%', aspectRatio: '16/9', bgcolor: 'black', display: 'block' }} />
        <Box sx={{ p: 2, textAlign: 'center' }}>
          {scanning ? <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}><CircularProgress size={16} /> Scanning barcode…</Box>
            : result ? <Typography color="success.main">Barcode: {result}</Typography>
            : <Typography variant="body2" color="text.secondary">Point camera at a barcode</Typography>}
        </Box>
      </Card>

      <Card sx={{ p: 2, mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
          <CameraAlt fontSize="small" />
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>Food photo (AI)</Typography>
        </Box>
        <Button variant="outlined" component="label" fullWidth sx={{ borderRadius: 6 }}>
          <CameraAlt sx={{ mr: 1 }} /> Choose photo
          <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={onPhoto} />
        </Button>
        {identifying && <LinearProgress sx={{ mt: 2 }} />}
        {photoResult && (
          <Box sx={{ mt: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
            <CheckCircle color="success" fontSize="small" />
            <Typography variant="body2" color="success.main">{photoResult}</Typography>
          </Box>
        )}
      </Card>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button variant="outlined" onClick={() => nav('/log')} sx={{ flex: 1, borderRadius: 6 }}>Back to log</Button>
        <Button variant="outlined" onClick={() => nav('/')} sx={{ flex: 1, borderRadius: 6 }}>Dashboard</Button>
      </Box>
    </Box>
  )
}
