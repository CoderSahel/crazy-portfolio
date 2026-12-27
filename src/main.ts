import { trip, type Expense } from './expense.ts'
import { createScene } from './scene.ts'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const still = matchMedia('(prefers-reduced-motion: reduce)').matches

/* ---------- Scroll drives the phone ---------- */
const journey = document.querySelector<HTMLElement>('.journey')!
const stage = document.querySelector<HTMLElement>('.stage')!
const chapters = [...document.querySelectorAll<HTMLElement>('.chapters article')]
const scene = createScene(stage, still)

function chapterAt() {
  // On narrow screens the phone covers the top, so chapters are read below it
  const narrow = stage.clientWidth > innerWidth * 0.75
  const line = narrow ? stage.clientHeight + (innerHeight - stage.clientHeight) * 0.4 : innerHeight / 2
  const marks = chapters.map((c) => {
    const r = c.getBoundingClientRect()
    return narrow ? r.top + 60 : r.top + r.height / 2
  })
  if (marks[0] >= line) return 0
  for (let i = 0; i < marks.length - 1; i++) {
    if (marks[i + 1] <= line) continue
    // hold each pose while its chapter is being read, and move in between
    const t = (line - marks[i]) / (marks[i + 1] - marks[i])
    return i + Math.max(0, Math.min(1, (t - 0.25) / 0.5))
  }
  return marks.length - 1
}

let last = performance.now()
function tick(now: number) {
  const dt = Math.min((now - last) / 1000, 0.1)
  last = now
  if (journey.getBoundingClientRect().bottom > 0) {
    scene.frame(chapterAt(), dt)
  }
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)

/* ---------- The demo app ---------- */
const BUDGET = 20000
const money = (n: number) => `₹${n.toLocaleString('en-IN')}`
const expenses: Expense[] = [
  { item: 'Groceries', amount: 640, category: 'Food' },
  { item: 'Metro card', amount: 200, category: 'Travel' },
  { item: 'Movie', amount: 350, category: 'Fun' },
]
const el = (tag: string, text: string) => Object.assign(document.createElement(tag), { textContent: text })

function drawScreen() {
  const spent = expenses.reduce((sum, e) => sum + e.amount, 0)
  $('left').textContent = money(Math.max(0, BUDGET - spent))
  $('bar').style.width = `${Math.min(100, (spent / BUDGET) * 100)}%`
  $('list').replaceChildren(...expenses.slice(0, 4).map((e) => {
    const li = document.createElement('li')
    li.append(el('span', e.item), el('b', money(e.amount)), el('small', e.category))
    return li
  }))
}
function drawData() {
  $('rows').replaceChildren(...expenses.slice(0, 7).map((e) => {
    const tr = document.createElement('tr')
    tr.append(el('td', e.item), el('td', e.category), el('td', String(e.amount)))
    return tr
  }))
}
function drawAi(text: string, e: Expense | null) {
  $('heard').textContent = text
  $('category').textContent = e?.category ?? 'No amount'
  $('read-item').textContent = e?.item ?? '-'
  $('read-amount').textContent = e ? money(e.amount) : '-'
}
drawScreen()
drawData()
drawAi('Groceries 640', expenses[0])

const say = $<HTMLInputElement>('say')
const send = document.querySelector<HTMLButtonElement>('#send [type=submit]')!
const checks = document.querySelector('.checks')!
const status = $('status')
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
let busy = false

async function run() {
  const text = say.value.trim()
  if (busy) return
  if (!text) { status.textContent = 'Type something first, like "Chai 20".'; return say.focus() }
  busy = true
  send.disabled = true
  checks.classList.remove('ok')
  for (const step of trip(text)) {
    status.textContent = step.note
    scene.pulse(step.layer)
    await wait(450)
    if (step.layer === 'backend') checks.classList.add('ok')
    if (step.layer === 'ai') drawAi(text, step.expense ?? null)
    if (step.layer === 'data' && step.expense) { expenses.unshift(step.expense); drawData() }
    if (step.layer === 'screen') drawScreen()
    await wait(750)
  }
  scene.pulse(null)
  send.disabled = false
  busy = false
}
$('send').addEventListener('submit', (e) => { e.preventDefault(); void run() })
for (const text of ['Chai 20', 'Movie with friends 350', 'Paid 799 for wifi']) {
  const b = el('button', text) as HTMLButtonElement
  b.type = 'button'
  b.addEventListener('click', () => { if (!busy) { say.value = text; void run() } })
  $('tries').append(b)
}

/* ---------- Event certificates ---------- */
const certs = [...document.querySelectorAll<HTMLAnchorElement>('.certs a')]
const viewer = $<HTMLDialogElement>('cert')
let shown = 0

function show(i: number) {
  shown = (i + certs.length) % certs.length
  const cert = certs[shown]
  const picture = viewer.querySelector('img')!
  picture.src = cert.href
  picture.alt = cert.querySelector('img')!.alt
  viewer.querySelector('b')!.textContent = cert.querySelector('b')!.textContent
  viewer.querySelector('span')!.textContent = cert.querySelector('span')!.textContent
}

certs.forEach((cert, i) => cert.addEventListener('click', (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return
  e.preventDefault()
  show(i)
  viewer.showModal()
}))
viewer.addEventListener('click', (e) => {
  const target = e.target as HTMLElement
  if (target === viewer || 'close' in target.dataset) viewer.close()
  else if (target.dataset.step) show(shown + Number(target.dataset.step))
})
viewer.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') show(shown - 1)
  if (e.key === 'ArrowRight') show(shown + 1)
})
