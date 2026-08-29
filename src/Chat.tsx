import { useEffect, useRef, useState } from 'react'
import { BlockView } from './blocks/BlockView'
import { MadeBy } from './MadeBy'
import type { Message, Options, Step } from './types'
import type { Pending } from './useChat'

const STARTERS = [
  'I work at the Texas Capitol. Which 3-bed home under $600,000 is best for me?',
  'Find me a 2-bed rental under $2,200 that allows pets',
  'We make $140,000 a year, have no debts and $90,000 saved. What can we afford?',
  'I work downtown and my partner works at Dell in Round Rock. Which home suits us both?',
]

interface Props {
  chat: string | null
  messages: Message[]
  pending: Pending | null
  problem: string | null
  onAsk: (text: string) => void
}

export function Chat({ chat, messages, pending, problem, onAsk }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const last = messages.at(-1)

  // Bring the newest question to the top, so its answer reads from the start.
  const asked = messages.findLast((m) => m.role === 'user')?.id
  useEffect(() => {
    Array.from(box.current?.querySelectorAll('.message.user') ?? []).at(-1)?.scrollIntoView({ block: 'start' })
  }, [asked, messages.length, pending?.blocks.length, problem])

  if (!messages.length && !pending)
    return (
      <div className="welcome">
        <h2>Which home is worth it, for the life you have?</h2>
        <p>
          Tell me your budget, where you go most weeks and what you’d like. I’ll weigh what each home costs you in money and in time. Homes here
          are made-up listings around Austin.
        </p>
        <ul>{STARTERS.map((s) => <li key={s}><button onClick={() => onAsk(s)}>{s}</button></li>)}</ul>
        {problem && <p className="hint" role="alert">{problem}</p>}
      </div>
    )

  return (
    <div ref={box} className="messages" aria-live="polite" aria-busy={!!pending}>
      {messages.map((m) => (
        <div key={m.id} className={`message ${m.role}`}>
          <p className="words">{m.text}</p>
          {m.plan?.length > 0 && <Plan steps={m.plan} />}
          {m.blocks.map((block, i) => <BlockView key={i} block={block} />)}
          {m.sources.length > 0 && (
            <p className="sources">
              Sources: {m.sources.map((s, i) => (
                <span key={s.url}>{i > 0 && ', '}<a href={s.url} target="_blank" rel="noreferrer">{s.label}</a></span>
              ))}
            </p>
          )}
          {chat && m.role === 'assistant' && typeof m.id === 'number' && <MadeBy chat={chat} message={m.id} />}
          {m === last && !pending && m.follow_ups.length > 0 && (
            <p className="chips">{m.follow_ups.map((f) => <button key={f} onClick={() => onAsk(f)}>{f}</button>)}</p>
          )}
        </div>
      ))}
      {pending && (
        <div className="message assistant">
          {pending.plan.length > 0 && <Plan steps={pending.plan} />}
          <p className="status"><i className="lamp-dot" />{pending.status}</p>
          {pending.blocks.map((block, i) => <BlockView key={i} block={block} />)}
        </div>
      )}
      {problem && <p className="hint" role="alert">{problem}</p>}
    </div>
  )
}

function Plan({ steps }: { steps: Step[] }) {
  return (
    <ul className="plan" aria-label="Steps">
      {steps.map((s) => (
        <li key={s.goal} className={s.done ? 'done' : ''}>
          <span aria-hidden="true">{s.done ? '✓' : '○'}</span> {s.goal}
          <span className="hidden">{s.done ? ' (done)' : ' (not done)'}</span>
        </li>
      ))}
    </ul>
  )
}

/** What a visitor should know before typing. Says nothing when the agent and its model run on the visitor's own machine. */
export function notice(about: Options['about']): string {
  if (!about || (!about.model_host && !about.keep_days)) return ''
  return [
    about.sample_homes && 'This is a demo and the homes are made up.',
    about.model_host && `Your messages are sent to ${about.model_host}, so leave out private details.`,
    about.keep_days && `Chats here are deleted ${about.keep_days} days after the last message.`,
  ].filter(Boolean).join(' ')
}

interface ComposerProps {
  note: string
  busy: boolean
  about: string | null
  onClearAbout: () => void
  onAsk: (text: string) => void
  onStop: () => void
}

export function Composer({ note, busy, about, onClearAbout, onAsk, onStop }: ComposerProps) {
  const [text, setText] = useState('')
  const box = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const area = box.current!
    area.style.height = 'auto'
    area.style.height = `${Math.min(area.scrollHeight, 160)}px`
  }, [text])

  const send = () => {
    if (busy || !text.trim()) return
    onAsk(text.trim())
    setText('')
  }

  return (
    <form className="composer" onSubmit={(event) => { event.preventDefault(); send() }}>
      {about && (
        <p className="about">
          Asking about {about}
          <button type="button" onClick={onClearAbout} aria-label={`Stop asking about ${about}`}>×</button>
        </p>
      )}
      <div className="composer-row">
        <textarea ref={box} rows={1} value={text} maxLength={2000} aria-label="Your message"
          placeholder="Describe the home, the budget, the commute…"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              send()
            }
          }} />
        {busy ? <button type="button" onClick={onStop}>Stop</button> : <button className="primary" disabled={!text.trim()}>Send</button>}
      </div>
      {note && <p className="note">{note}</p>}
    </form>
  )
}
