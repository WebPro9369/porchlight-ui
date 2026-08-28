import { useState } from 'react'
import { api } from './api'
import { capital, plural } from './format'
import type { Span, Trace } from './types'

const seconds = (ms: number) => (ms < 100 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`)

function explain(span: Span): string {
  if (span.kind === 'model') return span.calls?.length ? `Chose: ${span.calls.map((c) => c.replaceAll('_', ' ')).join(', ')}` : 'Wrote an answer'
  if (span.kind === 'tool') return capital(span.name.replaceAll('_', ' '))
  if (span.name === 'message') return span.blocked ? 'Stopped by a rule before any model ran' : 'Checked your message'
  return span.problems?.length ? `Held back a draft. ${span.problems.join(' ')}` : 'Checked the answer'
}

/** The record of one answer, loaded when opened. */
export function MadeBy({ chat, message }: { chat: string; message: number }) {
  const [trace, setTrace] = useState<Trace | null>(null)
  const [problem, setProblem] = useState('')
  return (
    <details className="notes" onToggle={(event) => {
      if (event.currentTarget.open && !trace) api.trace(chat, message).then(setTrace, (e: Error) => setProblem(e.message))
    }}>
      <summary>How this was made</summary>
      {problem && <p>{problem}</p>}
      {trace && (
        <>
          <p>
            {seconds(trace.ms)}, {plural(trace.model_calls, 'model call')}, {plural(trace.tool_calls, 'tool')}, {(trace.tokens_in + trace.tokens_out).toLocaleString('en-US')} tokens
            {trace.drafts_held_back > 0 && `, ${plural(trace.drafts_held_back, 'draft')} held back`}
          </p>
          <ol className="spans">
            {trace.spans.map((s, i) => (
              <li key={i} className={s.problems?.length ? 'held' : ''}>
                <span>{explain(s)}</span>
                <span className="number">{seconds(s.ms)}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </details>
  )
}
