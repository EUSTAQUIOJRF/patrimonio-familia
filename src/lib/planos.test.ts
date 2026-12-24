import assert from 'node:assert/strict'
import { test } from 'node:test'
import { temRecurso } from './planos.ts'

test('favoritos é só do plano premium', () => {
  assert.equal(temRecurso('premium', 'favoritos'), true)
  assert.equal(temRecurso('basico', 'favoritos'), false)
})
