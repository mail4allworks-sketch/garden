import { Component, Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import World from './World'
import Overlay from './ui/Overlay'
import { REEL, CODE, SCENE_H } from './night/tod'
import { CodeEditor } from './night/CodeEditor'
import { ReelOverlay } from './night/Reel'
import ApologyOverlay from './apology/ApologyOverlay'
import { useValley } from './store'

// ?q=low | medium | high. Default: high on computers, medium on phones so it stays smooth.
const phone = window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 700
const quality = new URLSearchParams(window.location.search).get('q') || (phone && !REEL ? 'medium' : 'high')

/** if 3D can't start (old phone, blocked WebGL), the apology still works as plain text */
class Safe3D extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { useValley.getState().set({ ready: true, no3d: true }) }
  render() { return this.state.failed ? null : this.props.children }
}

export default function App() {
  return (
    <>
      <div style={CODE ? { position: 'fixed', left: 0, top: 0, width: '100%', height: SCENE_H } : { position: 'fixed', inset: 0 }}>
      <Safe3D>
      <Canvas
        frameloop={REEL ? 'never' : 'always'}
        shadows
        dpr={[1, quality === 'low' ? 1.25 : 1.75]}
        gl={{ preserveDrawingBuffer: REEL, antialias: false, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
        camera={{ fov: CODE ? 48 : 55, near: 0.05, far: 2000, position: [26, 46, 118] }}
      >
        <Suspense fallback={null}>
          <World quality={quality} />
        </Suspense>
      </Canvas>
      </Safe3D>
      </div>
      {CODE && <><style>{'html,body,#root{background:#000 !important}'}</style><CodeEditor /></>}
      {REEL ? <ReelOverlay /> : <><Overlay /><ApologyOverlay /></>}
    </>
  )
}
