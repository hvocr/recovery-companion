import type { OptimalPlan, PlanTarget, Profile } from '../types'

const OPENAI_ENDPOINT = 'https://api.openai.com/v1/chat/completions'
const MODEL = 'gpt-4o-mini'

function templatePlan(condition: string): OptimalPlan {
  return {
    id: crypto.randomUUID(),
    condition,
    generatedAt: new Date().toISOString(),
    source: 'manual',
    targets: [
      { metric: 'medAdherence', label: 'Medication adherence', min: 80, max: 100, unit: '%' },
      { metric: 'pain', label: 'Pain level', min: 0, max: 4, unit: '/10' },
      { metric: 'steps', label: 'Daily steps', min: 3000, max: 10000, unit: '' },
      { metric: 'sleep', label: 'Sleep', min: 7, max: 9, unit: 'h' },
      { metric: 'meals', label: 'Meals', min: 2, max: 4, unit: '' },
      { metric: 'mood', label: 'Mood', min: 5, max: 10, unit: '/10' },
    ],
  }
}

export async function generateOptimalPlan(profile: Profile, goals: string): Promise<OptimalPlan> {
  const key = import.meta.env.VITE_OPENAI_API_KEY
  if (!key) return templatePlan(profile.condition)

  const prompt = `You are a clinical recovery planner. Given the patient profile and goals, produce a JSON object with keys: condition (string), targets (array of {metric, label, min, max, unit}). metric must be one of steps, medAdherence, pain, sleep, meals, mood. Return only JSON.

Profile: ${JSON.stringify(profile)}
Goals: ${goals}`

  try {
    const res = await fetch(OPENAI_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
      }),
    })
    if (!res.ok) return templatePlan(profile.condition)
    const data = await res.json()
    const text = data?.choices?.[0]?.message?.content ?? ''
    const parsed = JSON.parse(text.replace(/```json|```/g, '').trim())
    const targets = (parsed.targets as PlanTarget[]).map((t) => ({
      metric: t.metric,
      label: t.label,
      min: t.min,
      max: t.max,
      unit: t.unit,
    }))
    return {
      id: crypto.randomUUID(),
      condition: parsed.condition ?? profile.condition,
      targets,
      generatedAt: new Date().toISOString(),
      source: 'ai',
    }
  } catch {
    return templatePlan(profile.condition)
  }
}
