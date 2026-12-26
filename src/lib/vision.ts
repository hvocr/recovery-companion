export async function identifyFood(base64Image: string): Promise<{ name: string; calories?: number; notes?: string }> {
  const key = import.meta.env.VITE_OPENAI_API_KEY
  if (!key) return { name: 'Unknown food', notes: 'Set VITE_OPENAI_API_KEY to enable AI food recognition.' }
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: 'Identify the food in this image. Return only JSON: {"name": string, "calories": number or null, "notes": string}.' },
              { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${base64Image}` } },
            ],
          },
        ],
        temperature: 0.2,
      }),
    })
    if (!res.ok) return { name: 'Unknown food', notes: `API error ${res.status}` }
    const data = await res.json()
    const text = data?.choices?.[0]?.message?.content ?? ''
    const parsed = JSON.parse(text.replace(/```json|```/g, '').trim())
    return { name: parsed.name ?? 'Unknown food', calories: parsed.calories ?? undefined, notes: parsed.notes }
  } catch {
    return { name: 'Unknown food', notes: 'Failed to identify' }
  }
}
