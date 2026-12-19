// The 3D half of the story: nightfall, "Sorry, Neha" written by fireflies, and the floating firefly hearts.
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { rng, heightAt, PATH } from '../world/terrain'
import { useValley } from '../store'
import { MOON, sm } from '../night/tod'
import { applySky } from '../night/Reel'
import { createFireflyPoints } from '../night/FireflyHearts'
import DayNightFlowers from '../night/DayNightFlowers'
import { POSES } from './poses'
import { SKY } from './content'
import { next } from './story'

const GHOSTS = 4
const UP = new THREE.Vector3(0, 1, 0)

/** the same view CameraDirector settles into for a pose */
function view(pose) {
  const E = PATH.getPointAt(pose.p)
  const ahead = PATH.getPointAt(Math.min(pose.p + 0.035, 1)).sub(E).setY(0).normalize()
  E.y = heightAt(E.x, E.z) + 0.88
  const F = new THREE.Vector3(ahead.x * 6, -0.24 + Math.tan(pose.pitch) * 6, ahead.z * 6).normalize()
  const R = new THREE.Vector3().crossVectors(F, UP).normalize()
  const U = new THREE.Vector3().crossVectors(R, F)
  return { E, F, R, U }
}

const heart = (a) => [(16 * Math.sin(a) ** 3) / 17, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17]

/** fill a firefly buffer: items = [centre, offset, isHeart, gatherStart, riseStart] */
function fill(geo, items, view_, R_) {
  const { E, F, R } = view_
  const A = (n) => geo.attributes[n].array
  const P = A('position'), C = A('aCenter'), O = A('aOff'), S = A('aS'), T = A('aTime')
  let v = 0
  for (const [c, off, kind, gs, rs] of items) {
    const sx = R_(), sy = R_(), sz = R_()
    const st = E.clone().addScaledVector(F, 2.5 + R_() * 9).addScaledVector(R, (R_() - 0.5) * 10)
    st.y = heightAt(st.x, st.z) + 0.2 + Math.pow(R_(), 1.6) * 1.8
    for (let k = 0; k < GHOSTS; k++, v++) {
      P.set([st.x, st.y, st.z], v * 3); C.set([c.x, c.y, c.z], v * 3); O.set([off.x, off.y, off.z], v * 3)
      S.set([sx, sy, sz, kind], v * 4); T.set([gs, rs, k], v * 3)
    }
  }
  for (const n of ['position', 'aCenter', 'aOff', 'aS', 'aTime']) geo.attributes[n].needsUpdate = true
  geo.setDrawRange(0, v)
}

/** draw the words on a canvas and turn them into firefly targets sized to this screen */
function words({ width, height }, fov) {
  const v = view(POSES.sorry), Rn = rng(2024)
  const tall = width / height < 0.9
  const lines = tall ? SKY.tall : SKY.wide
  const FONT = '220px "Great Vibes"', LH = 250, HEART = 70
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true })
  cx.font = FONT
  const widths = lines.map((l, i) => cx.measureText(l).width + (i === lines.length - 1 ? HEART * 2.9 : 0))
  const tw = Math.max(...widths), th = LH * lines.length
  cv.width = Math.ceil(tw + 80); cv.height = th + 80
  cx.font = FONT; cx.textBaseline = 'alphabetic'; cx.fillStyle = '#fff'
  lines.forEach((l, i) => {
    const x = (cv.width - widths[i]) / 2, y = 40 + LH * i + 180
    cx.fillStyle = '#fff'; cx.fillText(l, x, y)
    if (i === lines.length - 1) {                 // the heart, drawn in red so its fireflies glow pink
      cx.fillStyle = '#f00'; cx.beginPath()
      const hx = x + widths[i] - HEART, hy = y - 80
      for (let a = 0; a < 6.3; a += 0.05) { const [px, py] = heart(a); cx.lineTo(hx + px * HEART, hy - py * HEART) }
      cx.fill()
    }
  })
  // size the words to fit the screen: at most 88% of its width, and clear of the header above
  const D = 7, halfH = D * Math.tan((fov * Math.PI) / 360), halfW = halfH * (width / height)
  const scale = Math.min((halfW * 2 * (tall ? 0.9 : 0.72)) / tw, (halfH * (tall ? 0.8 : 0.66)) / th)
  const centre = v.E.clone().addScaledVector(v.F, D).addScaledVector(v.U, halfH * (tall ? 0.26 : 0.27))
  const pxPerUnit = height / (2 * halfH)
  const screenW = tw * scale * pxPerUnit
  const img = cx.getImageData(0, 0, cv.width, cv.height).data
  let filled = 0
  for (let i = 3; i < img.length; i += 4) if (img[i] > 140) filled++
  const want = THREE.MathUtils.clamp(Math.round(screenW * 6), 1900, 5200)
  const step = Math.max(2, Math.sqrt(filled / want))
  const items = []
  for (let y = 0; y < cv.height; y += step) for (let x = 0; x < cv.width; x += step) {
    const jx = x + (Rn() - 0.5) * step * 0.5, jy = y + (Rn() - 0.5) * step * 0.5
    const i = (Math.round(jy) * cv.width + Math.round(jx)) * 4
    if (!(img[i + 3] > 140)) continue
    const off = new THREE.Vector3().addScaledVector(v.R, (jx - cv.width / 2) * scale).addScaledVector(v.U, -(jy - cv.height / 2) * scale)
    const line = Math.max(0, Math.min(lines.length - 1, Math.floor((jy - 40) / LH)))
    // written left to right, one line after the other
    items.push([centre, off, img[i + 1] < 100 ? 1 : 0, 0.5 + line * 1.5 + (jx / cv.width) * (tall ? 1.7 : 3) + Rn() * 0.35, 1e6])
  }
  return { items, v, Rn }
}

/** hearts made of fireflies, rising slowly and returning, all around the final view */
function hearts({ width, height }, fov) {
  const v = view(POSES.final), Rn = rng(99), items = []
  const aspect = width / height, t = Math.tan((fov * Math.PI) / 360)
  const N = 12
  for (let h = 0; h < N; h++) {
    const d = 5 + Rn() * 3.5, halfH = d * t, halfW = halfH * aspect
    const x = (((h + 0.5) / N) * 2 - 1) * 0.9 + (Rn() - 0.5) * 0.1
    const c = v.E.clone().addScaledVector(v.F, d).addScaledVector(v.R, x * halfW).addScaledVector(v.U, halfH * 0.3)
    const size = halfH * (0.045 + Rn() * 0.035)
    for (let i = 0; i < 46; i++) {
      const [hx, hy] = heart((i / 46) * Math.PI * 2)
      items.push([c, new THREE.Vector3().addScaledVector(v.R, hx * size).addScaledVector(v.U, hy * size), 1, 0.3 + h * 0.16 + Rn() * 0.4, 0])
    }
  }
  return { items, v, Rn }
}

function Fireflies() {
  const { size, camera } = useThree()
  const sky = useMemo(() => createFireflyPoints(6500 * GHOSTS), [])
  const love = useMemo(() => createFireflyPoints(12 * 46 * GHOSTS), [])
  const clock = useRef({ stage: '', sky: 0, love: 0 })
  const [fontReady, setFontReady] = useState(false)
  useEffect(() => { document.fonts.load('220px "Great Vibes"').finally(() => setFontReady(true)) }, [])

  // rebuild the targets if the screen changes shape (phone rotated, window resized)
  useEffect(() => {
    if (!fontReady) return
    const w = words(size, camera.fov)
    fill(sky.geo, w.items, w.v, w.Rn)
    sky.points.material.uniforms.uR.value.copy(w.v.R)
    sky.points.material.uniforms.uGain.value = size.width < 700 ? 4.2 : 5
    const h = hearts(size, camera.fov)
    fill(love.geo, h.items, h.v, h.Rn)
    const u = love.points.material.uniforms
    u.uR.value.copy(h.v.R); u.uLoop.value = 11; u.uRiseH.value = 3; u.uGain.value = 6
  }, [fontReady, size, camera, sky, love])

  useFrame((_, dt) => {
    const { stage } = useValley.getState(), c = clock.current, now = performance.now() / 1000
    if (stage !== c.stage) {
      if (stage === 'sorry') c.sky = now
      if (stage === 'final') c.love = now
      c.stage = stage
    }
    const showSky = stage === 'sorry'
    const showLove = stage === 'final' || stage === 'yes' || stage === 'time'
    for (const [f, show, since] of [[sky, showSky, c.sky], [love, showLove, c.love]]) {
      const u = f.points.material.uniforms
      if (show) u.uT.value = now - since
      else if (f.points.visible) u.uT.value += Math.min(dt, 0.1)
      u.uFade.value = THREE.MathUtils.damp(u.uFade.value, show ? 1 : 0, show ? 6 : 2.5, Math.min(dt, 0.25))
      f.points.visible = show || u.uFade.value > 0.02
    }
  })
  useEffect(() => {
    for (const f of [sky, love]) { f.points.visible = false; f.points.material.uniforms.uFade.value = 0 }
  }, [sky, love])
  return <><primitive object={sky.points} /><primitive object={love.points} /></>
}

/** golden hour while she reads the welcome, then sunset and moonlight once she steps in */
function Nightfall() {
  const { scene, size } = useThree()
  const state = useRef({ t: 0, last: 0 })
  useEffect(() => {
    // the moon hangs up and to the right of the view, kept on screen on narrow phones
    const { F } = view(POSES.sorry)
    const yaw = size.width / size.height < 0.9 ? 0.16 : 0.42, el = 0.44
    const flat = Math.hypot(F.x, F.z), fx = F.x / flat, fz = F.z / flat
    MOON.set((fx * Math.cos(yaw) - fz * Math.sin(yaw)) * Math.cos(el), Math.sin(el), (fx * Math.sin(yaw) + fz * Math.cos(yaw)) * Math.cos(el)).normalize()
  }, [size])
  useFrame(() => {
    const { openedAt, stage } = useValley.getState()
    if (!openedAt) return
    const t = (performance.now() - openedAt) / 1000
    applySky(sm(0.8, 4, t) * (1 - sm(5, 8, t)), sm(4.2, 8, t), Math.max(0, t - 6), sm(0, 5, t), scene)
    if (stage === 'arrive' && t > 7) next()
  }, -5)
  return null
}

export default function ApologyScene() {
  const stage = useValley((s) => s.stage)
  const [bouquets, setBouquets] = useState(false)
  useEffect(() => {
    // the glowing night-twin flowers from the reel join once night is coming; they load in the background
    if (stage === 'arrive') setBouquets(true)
  }, [stage])
  return (
    <>
      <Nightfall />
      <Fireflies />
      {bouquets && <Suspense fallback={null}><DayNightFlowers /></Suspense>}
    </>
  )
}
