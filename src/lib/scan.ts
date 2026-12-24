import type { ScanLog } from '../types'
import { BrowserMultiFormatReader } from '@zxing/browser'

export interface ScannerHandle {
  stop: () => void
}

export async function startBarcodeScan(
  videoEl: HTMLVideoElement,
  onDetected: (text: string) => void,
  onError: (message: string) => void,
): Promise<ScannerHandle> {
  const reader = new BrowserMultiFormatReader()
  let stopped = false
  let controls: { stop: () => void } | null = null
  try {
    controls = await reader.decodeFromVideoDevice(undefined, videoEl, (result, err) => {
      if (stopped) return
      if (result) {
        stopped = true
        controls?.stop()
        onDetected(result.getText())
      }
      if (err && err.name !== 'NotFoundException') {
        onError(err?.message ?? 'scan error')
      }
    })
  } catch (e: any) {
    onError(e?.message ?? 'Unable to access camera.')
  }
  return {
    stop: () => {
      stopped = true
      controls?.stop()
    },
  }
}

export function buildScanLog(barcode: string, type: 'food' | 'medicine', productName?: string): ScanLog {
  return {
    id: crypto.randomUUID(),
    barcode,
    type,
    productName,
    scannedAt: new Date().toISOString(),
  }
}
