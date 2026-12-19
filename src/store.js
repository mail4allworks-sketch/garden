import { create } from 'zustand'

// tiny shared state for UI <-> 3D. Per-frame values live in refs/uniforms, never here.
export const useValley = create((set) => ({
  started: false,      // intro flight finished
  scrolled: 0,         // 0..1 journey progress (coarse, for the UI)
  focus: null,         // { name, latin, position } while exploring a flower
  sound: false,
  // the apology story: gate -> arrive -> sorry -> messages -> final -> yes | time -> free
  // (?p=0.3 still jumps straight into the free garden, as before)
  stage: new URLSearchParams(window.location.search).has('p') ? 'free' : 'gate',
  message: 0,
  ready: false,        // textures loaded
  no3d: false,         // WebGL unavailable: the words are shown as plain text
  set: (p) => set(p),
}))

// per-frame shared values (no React re-renders)
export const live = {
  time: 0,
  pointer: { x: 0, y: -100, z: 0, active: 0 },
  flowerHeads: [],     // [{ x, y, z, type, scale }] — butterflies land on these, clicks pick them
  headSets: {},        // flowerHeads is the union of these (3D flowers + photo flowers)
}
export function setHeads(key, list) {
  live.headSets[key] = list
  live.flowerHeads = Object.values(live.headSets).flat()
}
