import { useEffect, useState } from 'react'
import { useValley } from '../store'
import { GATE, MESSAGES, QUESTION, CHOICES, REPLIES, NAME } from './content'
import { open, next, answer, wander, replay } from './story'
import './apology.css'

/** true once `ms` have passed since `key` last changed: buttons arrive after the words */
function useAfter(ms, key) {
  const [done, setDone] = useState(null)
  useEffect(() => {
    const id = setTimeout(() => setDone(key), ms)
    return () => clearTimeout(id)
  }, [ms, key])
  return done === key
}

const Lines = ({ lines, className }) => (
  <p className={className}>{lines.map((l, i) => <span key={l} style={{ '--i': i }}>{l}</span>)}</p>
)

export default function ApologyOverlay() {
  const { stage, message, ready, no3d, openedAt } = useValley()
  const key = `${stage}-${message}`
  const wait = { sorry: no3d ? 1200 : 5200, messages: 1600, final: 2600, yes: 3500, time: 3500 }[stage] ?? 0
  const show = useAfter(wait, key)

  if (stage === 'free') {
    return openedAt ? (
      <div className="story story-free">
        <button className="pill" onClick={replay}>Read it again</button>
      </div>
    ) : null
  }

  return (
    <div className={`story story-${stage}`}>
      <div className="story-shade" />
      <div className="story-live" aria-live="polite">
        {stage === 'gate' && (
          <div className="story-center" key="gate">
            <Lines lines={GATE.lines} className="story-hello" />
            <button className="pill story-main late" onClick={open} disabled={!ready}>
              {ready ? GATE.button : 'Growing your garden…'}
            </button>
          </div>
        )}

        {stage === 'sorry' && (
          <>
            <h1 className={no3d ? 'story-title' : 'sr-only'}>Sorry, {NAME} ❤️</h1>
            <div className={`story-bottom ${show ? 'on' : ''}`}>
              <button className="pill story-main" onClick={next} disabled={!show}>Continue</button>
            </div>
          </>
        )}

        {stage === 'messages' && (
          <div className="story-bottom on" key={key}>
            <p className="story-message">{MESSAGES[message]}</p>
            <button className={`pill story-main fade ${show ? 'on' : ''}`} onClick={next} disabled={!show}>Continue</button>
          </div>
        )}

        {stage === 'final' && (
          <div className="story-center story-high" key="final">
            <h2 className="story-question">{QUESTION}</h2>
            <div className={`story-choices fade ${show ? 'on' : ''}`}>
              <button className="pill story-main" onClick={() => answer('yes')} disabled={!show}>{CHOICES.yes}</button>
              <button className="pill story-main" onClick={() => answer('time')} disabled={!show}>{CHOICES.time}</button>
            </div>
          </div>
        )}

        {(stage === 'yes' || stage === 'time') && (
          <div className="story-center story-high" key={stage}>
            <Lines lines={REPLIES[stage]} className="story-reply" />
            <button className={`pill fade ${show ? 'on' : ''}`} onClick={wander} disabled={!show}>Stay in the garden</button>
          </div>
        )}
      </div>
    </div>
  )
}
