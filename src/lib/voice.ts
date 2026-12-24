export function isVoiceSupported(): boolean {
  if (typeof window === 'undefined') return false
  const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition)
}

export interface VoiceRecognizer {
  start: () => void
  stop: () => void
  listening: () => boolean
}

export function createVoiceRecognizer(
  lang: string,
  onResult: (text: string, isFinal: boolean) => void,
  onError: (message: string) => void,
): VoiceRecognizer {
  const w = window as unknown as {
    SpeechRecognition?: new () => any
    webkitSpeechRecognition?: new () => any
  }
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition
  if (!Ctor) {
    return { start: () => onError('Voice input not supported in this browser.'), stop: () => {}, listening: () => false }
  }

  const rec = new Ctor()
  rec.lang = lang
  rec.continuous = true
  rec.interimResults = true
  let running = false

  rec.onresult = (e: any) => {
    let interim = ''
    let final = ''
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript
      if (e.results[i].isFinal) final += t
      else interim += t
    }
    if (final) onResult(final, true)
    else if (interim) onResult(interim, false)
  }
  rec.onerror = (e: any) => onError(e?.error ?? 'voice error')
  rec.onend = () => {
    running = false
  }

  return {
    start: () => {
      try {
        rec.start()
        running = true
      } catch {
        onError('Failed to start voice input.')
      }
    },
    stop: () => {
      try {
        rec.stop()
      } catch {
        // ignore
      }
      running = false
    },
    listening: () => running,
  }
}
