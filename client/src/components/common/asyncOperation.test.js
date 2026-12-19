import assert from 'node:assert/strict'
import test from 'node:test'
import { createSubmission, getOperationError } from './asyncOperation.js'

test('submission waits for completion and ignores duplicate writes', async () => {
  const submit = createSubmission()
  const states = []
  const notify = state => states.push(state.status)
  let resolve
  const pending = submit(() => new Promise(done => { resolve = done }), notify)
  await submit(() => assert.fail('duplicate write'), notify)
  assert.deepEqual(states, ['submitting'])
  resolve('saved')
  assert.equal(await pending, 'saved')
  assert.deepEqual(states, ['submitting', 'success'])
})

test('failed requests retain field metadata and allow retry without a success state', async () => {
  const submit = createSubmission()
  const states = []
  const notify = state => states.push(state)
  const error = { response: { status: 422, data: { error: { fields: { username: 'Tên không hợp lệ' } } } } }
  await submit(() => Promise.reject(error), notify)
  assert.equal(states[1].status, 'failure')
  assert.deepEqual(states[1].error.fields, { username: 'Tên không hợp lệ' })
  await submit(() => Promise.reject({ code: 'ERR_NETWORK' }), notify)
  assert.equal(states[3].error.kind, 'network')
  assert.equal(await submit(() => Promise.resolve('retried'), notify), 'retried')
})

test('recognizes access, missing resource, conflict and server errors', () => {
  const outcomes = { 401: 'unauthorized', 403: 'forbidden', 404: 'notFound', 409: 'conflict', 500: 'server' }
  for (const [status, kind] of Object.entries(outcomes)) {
    assert.equal(getOperationError({ status }).kind, kind)
  }
})
