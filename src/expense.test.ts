import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readExpense, trip } from './expense.ts'

test('reads item, amount and category', () => {
  assert.deepEqual(readExpense('Auto to office 120'), { item: 'Auto to office', amount: 120, category: 'Travel' })
  assert.deepEqual(readExpense('spent ₹1,250.50 on groceries'), { item: 'Groceries', amount: 1250.5, category: 'Food' })
  assert.deepEqual(readExpense('200 rupees for gym'), { item: 'Gym', amount: 200, category: 'Health' })
})

test('unknown things are filed under Other, not guessed', () => {
  assert.equal(readExpense('Umbrella 300')?.category, 'Other')
})

test('no usable amount means no expense', () => {
  assert.equal(readExpense('chai'), null)
  assert.equal(readExpense('chai 0'), null)
})

test('a good expense visits every layer and returns to the screen', () => {
  assert.deepEqual(trip('Chai 20').map((s) => s.layer), ['screen', 'backend', 'ai', 'data', 'screen'])
})

test('a bad expense never reaches the data layer', () => {
  const steps = trip('hello')
  assert.ok(!steps.some((s) => s.layer === 'data'))
  assert.equal(steps.at(-1)?.failed, true)
})
