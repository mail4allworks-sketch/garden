import { useValley } from '../store'
import { MESSAGES } from './content'

const set = (p) => useValley.getState().set(p)

export function open() {
  set({ stage: 'arrive', openedAt: performance.now(), focus: null })
}
export function next() {
  const { stage, message } = useValley.getState()
  if (stage === 'arrive') set({ stage: 'sorry' })
  else if (stage === 'sorry') set({ stage: 'messages', message: 0 })
  else if (stage === 'messages') {
    if (message < MESSAGES.length - 1) set({ message: message + 1 })
    else set({ stage: 'final' })
  }
}
export const answer = (choice) => set({ stage: choice })
export const wander = () => set({ stage: 'free' })
export const replay = () => set({ stage: 'sorry', message: 0, focus: null })
