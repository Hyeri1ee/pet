// 한줄평 → 키워드(최대 3개) + 5단계. Gemini 호출. API 키는 서버 secret 에만 둔다.
// 배포: supabase functions deploy extract-keywords
// 키:   supabase secrets set GEMINI_API_KEY=... [GEMINI_MODEL=...]
// 모델 이름은 자주 바뀌어 404 가 나면 다음 후보를 시도한다. GEMINI_MODEL 로 고정하면 그것만 쓴다.
const CANDIDATES = Deno.env.get('GEMINI_MODEL')
  ? [Deno.env.get('GEMINI_MODEL')!]
  : ['gemini-flash-lite-latest', 'gemini-flash-latest', 'gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-2.5-flash']

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const { text } = await req.json()
    if (typeof text !== 'string' || !text.trim() || text.length > 100) return json({ error: 'bad text' }, 400)
    const key = Deno.env.get('GEMINI_API_KEY')
    if (!key) return json({ error: 'server not configured' }, 500)

    const prompt =
      `직장인이 하루 업무를 한 줄로 적었다. 핵심 키워드를 최대 3개(짧은 명사, 예: 야근, 회의, 뿌듯함)와, ` +
      `그날의 전반적 기분을 1(아주 나쁨)~5(아주 좋음) 정수 level 로 판단해 JSON 으로만 답하라.\n한줄평: ${JSON.stringify(text)}`
    const body = JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: { keywords: { type: 'ARRAY', items: { type: 'STRING' } }, level: { type: 'INTEGER' } },
            required: ['keywords', 'level']
          },
          temperature: 0.2
        }
      })
    let r: Response | null = null
    let used = ''
    for (const m of CANDIDATES) {
      used = m
      // 일시적 과부하(429/503)는 짧게 두세 번 다시 시도, 404(없는 모델)는 다음 후보로
      for (let attempt = 0; attempt < 3; attempt++) {
        r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body,
          signal: AbortSignal.timeout(6000) // 멈춰도 유령이 오래 기다리지 않게
        })
        if (r.status !== 429 && r.status !== 503) break
        await new Promise((res) => setTimeout(res, 600 * (attempt + 1)))
      }
      if (r!.status !== 404 && r!.status !== 400) break // 없는 모델/미지원 요청이면 다음 후보
    }
    if (!r || !r.ok) return json({ error: 'llm failed', status: r?.status }, 502)
    const out = JSON.parse((await r.json()).candidates[0].content.parts[0].text)
    const level = Math.min(5, Math.max(1, Math.round(Number(out.level))))
    const keywords = (Array.isArray(out.keywords) ? out.keywords : []).map((k: unknown) => String(k).trim()).filter(Boolean).slice(0, 3)
    return json({ keywords, level, model: used })
  } catch (e) {
    const timedOut = e instanceof DOMException && (e.name === 'TimeoutError' || e.name === 'AbortError')
    return json({ error: timedOut ? 'llm timeout' : 'internal' }, timedOut ? 504 : 500)
  }
})
