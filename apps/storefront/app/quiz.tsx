import { useEffect, useState } from 'react'
import { Button } from '@ye/ui'
import { suggestion } from '@ye/contracts'
import { base, useShop } from './shop'
import { recommend, answers } from './discovery'
import { label } from './labels'
import { Pick } from './products'
export function Quiz() {
  const { products, tr, lang } = useShop()
  const [choices, set] = useState<string[]>([])
  const i = choices.length
  const questions = [
    tr('شكل وشك إيه؟', 'What’s your face shape?'),
    tr('بتحب أنهي ستايل؟', 'What’s your style?'),
    tr('اختار لون الإطار', 'Pick a frame color'),
    tr('ميزانيتك كام؟', 'What’s your budget?'),
    tr('هتلبسها فين؟', 'What will you use them for?'),
  ]
  const [result, setResult] = useState<ReturnType<typeof suggestion.parse>>()
  useEffect(() => {
    if (choices.length !== 5) {
      setResult(undefined)
      return
    }
    const [face, style, color, budget, use] = choices
    const cancel = new AbortController()
    void fetch(
      base + 'products/recommendation?' + new URLSearchParams({ face, style, color, budget, use }),
      { signal: cancel.signal, cache: 'no-store' },
    )
      .then((r) => r.json())
      .then((j) => setResult(suggestion.parse(j.result)))
      .catch(() => {
        if (!cancel.signal.aborted) setResult(recommend(products, choices) ?? null)
      })
    return () => cancel.abort()
  }, [choices, products])
  return (
    <div className="quiz">
      <div aria-live="polite">
        <bdi>{i === 5 ? tr('درجة التطابق ', 'Match ') + (result?.score ?? 0) : i + 1}/5</bdi>
        <h2>{questions[i] ?? tr('أقرب اختيار ليك', 'Your closest match')}</h2>
      </div>
      {i < 5 ? (
        <div className="answers">
          {answers[i].map((a) => (
            <Button key={a} variant="outline" onClick={() => set([...choices, a])}>
              {label(a, lang)}
            </Button>
          ))}
        </div>
      ) : result === undefined ? (
        <p role="status">{tr('بنختار…', 'Finding your match…')}</p>
      ) : result ? (
        <Pick {...result} choices={choices.map((c) => label(c, lang))} />
      ) : (
        <p>{tr('مفيش إطارات متاحة', 'No frames available')}</p>
      )}
      {i > 0 && (
        <button className="under" onClick={() => set(choices.slice(0, -1))}>
          {tr('ارجع', 'Back')}
        </button>
      )}
      {i === 5 && (
        <button className="under" onClick={() => set([])}>
          {tr('من الأول', 'Start again')}
        </button>
      )}
    </div>
  )
}
