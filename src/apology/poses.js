// Where the camera rests for each part of the story: p = distance along the garden path, pitch = look up/down.
export const POSES = {
  start: { p: 0.19, pitch: 0 },
  sorry: { p: 0.195, pitch: 0.17 },        // lifted to the night sky
  messages: { p: 0.205, pitch: -0.015 },   // back among the flowers, one step deeper per message
  final: { p: 0.29, pitch: 0.07 },
}
export function poseFor(stage, message) {
  if (stage === 'sorry') return POSES.sorry
  if (stage === 'messages') return { p: POSES.messages.p + message * 0.017, pitch: POSES.messages.pitch }
  if (stage === 'final' || stage === 'yes' || stage === 'time') return POSES.final
  return POSES.start
}
