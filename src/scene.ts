import type { Layer } from './expense.ts'

/**
 * A phone built from four real DOM slabs in CSS 3D. Each chapter of the page is a pose,
 * and scrolling blends between neighbouring poses.
 */
export const LAYERS: Layer[] = ['screen', 'backend', 'ai', 'data']

type Pose = { rx: number; ry: number; rz: number; gap: number; focus: number; size: number; peel: number }
const POSES: Pose[] = [
  { rx: 12, ry: -24, rz: 5, gap: 15, focus: 1.5, size: 1, peel: 0 }, // whole
  { rx: 57, ry: 0, rz: -40, gap: 225, focus: 1.5, size: 0.66, peel: 0 }, // apart
  { rx: 16, ry: -26, rz: 5, gap: 64, focus: 0, size: 0.94, peel: 1 }, // screen
  { rx: 16, ry: 24, rz: -5, gap: 64, focus: 1, size: 0.94, peel: 1 }, // backend
  { rx: 16, ry: -26, rz: 5, gap: 64, focus: 2, size: 0.94, peel: 1 }, // ai
  { rx: 16, ry: 24, rz: -5, gap: 64, focus: 3, size: 0.94, peel: 1 }, // data
  { rx: 8, ry: -16, rz: 3, gap: 15, focus: 1.5, size: 1, peel: 0 }, // together
]
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => t * t * (3 - 2 * t)

export function createScene(stage: HTMLElement, still: boolean) {
  const phone = stage.querySelector<HTMLElement>('.phone')!
  const pulse = stage.querySelector<HTMLElement>('.pulse')!
  const slabs = LAYERS.map((l) => stage.querySelector<HTMLElement>(`[data-layer=${l}]`)!)
  for (const slab of slabs) {
    for (let i = 1; i <= 6; i++) {
      const edge = document.createElement('i')
      edge.style.transform = `translateZ(${-i * 2}px)`
      slab.prepend(edge)
    }
  }

  let fit = 1
  const measure = () => { fit = Math.min(stage.clientHeight / 730, stage.clientWidth / 500, 1.15) }
  new ResizeObserver(measure).observe(stage)
  measure()

  const aim = { x: 0, y: 0 }
  if (!still && matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (e) => { aim.x = e.clientX / innerWidth - 0.5; aim.y = e.clientY / innerHeight - 0.5 })
  }

  let at = 0
  const tilt = { x: 0, y: 0 }
  let pulseAt = 0
  let pulseTo: number | null = null

  return {
    /** Send the glowing dot to a layer, or put it away with null. */
    pulse(layer: Layer | null) {
      const next = layer && LAYERS.indexOf(layer)
      if (pulseTo === null && next !== null) pulseAt = next
      pulseTo = next
      pulse.classList.toggle('on', next !== null)
      slabs.forEach((s, i) => s.classList.toggle('lit', i === next))
    },
    frame(chapter: number, dt: number) {
      const k = still ? 1 : 1 - Math.exp(-dt * 7)
      at += ((still ? Math.round(chapter) : chapter) - at) * k
      tilt.x += (aim.x - tilt.x) * k * 0.5
      tilt.y += (aim.y - tilt.y) * k * 0.5
      const i = Math.min(Math.floor(at), POSES.length - 2)
      const t = ease(at - i)
      const [a, b] = [POSES[i], POSES[i + 1]]
      const p = Object.fromEntries((Object.keys(a) as (keyof Pose)[]).map((key) => [key, lerp(a[key], b[key], t)])) as Pose

      phone.style.transform = `scale(${fit * p.size}) rotateX(${p.rx - tilt.y * 9}deg) rotateY(${p.ry + tilt.x * 13}deg) rotateZ(${p.rz}deg)`
      slabs.forEach((slab, n) => {
        // layers in front of the one in focus lift off the top
        const off = Math.max(0, Math.min(1, p.focus - n)) * p.peel
        slab.style.transform = `translate3d(${off * 60}px, ${off * -880}px, ${(p.focus - n) * p.gap}px) rotateZ(${off * 14}deg)`
        slab.style.opacity = String(1 - Math.max(0, off - 0.55) / 0.45)
      })
      if (pulseTo !== null) {
        pulseAt += (pulseTo - pulseAt) * (still ? 1 : 1 - Math.exp(-dt * 9))
        pulse.style.transform = `translate3d(0, 0, ${(p.focus - pulseAt) * p.gap + 14}px)`
      }
    },
  }
}
