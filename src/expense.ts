/** The demo app's logic: a sentence goes in, a checked and categorised expense comes out. */

export type Expense = { item: string; amount: number; category: string }
export type Layer = 'screen' | 'backend' | 'ai' | 'data'

const CATEGORIES: [string, RegExp][] = [
  ['Food', /\b(chai|tea|coffee|lunch|dinner|breakfast|snacks?|biryani|pizza|groceries|food|restaurant)\b/i],
  ['Travel', /\b(auto|taxi|cab|metro|bus|train|flight|petrol|fuel|uber|ola)\b/i],
  ['Fun', /\b(movie|games?|concert|party|netflix|spotify)\b/i],
  ['Home', /\b(rent|electricity|wifi|internet|phone|recharge|bill)\b/i],
  ['Health', /\b(doctor|medicines?|gym|pharmacy)\b/i],
]

/** Local stand-in for a language model. Returns null when there is no amount to save. */
export function readExpense(text: string): Expense | null {
  const match = text.match(/(?:₹|\brs\.?|\binr)?\s*(\d[\d,]*(?:\.\d{1,2})?)(?:\s*(?:rupees|rs|inr)\b)?/i)
  if (!match) return null
  const amount = Number(match[1].replaceAll(',', ''))
  if (!(amount > 0)) return null
  const words = text
    .replace(match[0], ' ')
    .replace(/^\s*(?:i\s+)?(?:spent|paid|bought|add)\b/i, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(?:for|on)\s+|\s+(?:for|on)$/gi, '')
  const item = words ? words[0].toUpperCase() + words.slice(1) : 'Expense'
  return { item, amount, category: CATEGORIES.find(([, re]) => re.test(text))?.[0] ?? 'Other' }
}

export type Step = { layer: Layer; note: string; expense?: Expense; failed?: boolean }

/** The trip through every layer, in order. Nothing reaches the data layer unless it was understood. */
export function trip(text: string): Step[] {
  const expense = readExpense(text)
  const start: Step[] = [
    { layer: 'screen', note: 'The app sends your words.' },
    { layer: 'backend', note: 'The backend checks who is asking.' },
  ]
  if (!expense) {
    return [
      ...start,
      { layer: 'ai', note: 'The AI looks for an amount and finds none.', failed: true },
      { layer: 'screen', note: 'Nothing was saved. Add an amount, like "Chai 20".', failed: true },
    ]
  }
  return [
    ...start,
    { layer: 'ai', note: `The AI reads it as ${expense.category.toLowerCase()}.`, expense },
    { layer: 'data', note: 'The database saves it.', expense },
    { layer: 'screen', note: `Done. ${expense.item} is on the screen.`, expense },
  ]
}
