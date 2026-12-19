import assert from 'node:assert/strict'
import test from 'node:test'
import { inTransaction, requireTransaction } from '../repositories/transaction.js'

function fakePool({ failCommit = false, failRollback = false } = {}) {
  const events = []
  const connection = {
    query: async () => {},
    commit: async () => {
      events.push('commit')
      if (failCommit) throw Object.assign(new Error('commit failed'), { code: 'ER_LOCK_DEADLOCK' })
    },
    rollback: async () => {
      events.push('rollback')
      if (failRollback) throw new Error('rollback failed')
    },
    release: () => events.push('release'),
    destroy: () => events.push('destroy'),
  }
  return { events, connection, getConnection: async () => connection }
}

test('bounded work retry releases connections and exposes transaction identity', async () => {
  const pool = fakePool()
  let invoked = 0
  const value = await inTransaction(pool, connection => {
    requireTransaction(connection)
    if (++invoked === 1) throw Object.assign(new Error('deadlock'), { code: 'ER_LOCK_DEADLOCK' })
    return 'done'
  }, { retries: 1 })
  assert.equal(value, 'done')
  assert.deepEqual(pool.events, ['rollback', 'release', 'commit', 'release'])
  assert.throws(() => requireTransaction(pool.connection), TypeError)
})

test('ambiguous commit outcome is never replayed', async () => {
  const pool = fakePool({ failCommit: true })
  let invoked = 0
  await assert.rejects(inTransaction(pool, () => { invoked++ }, { retries: 3 }))
  assert.equal(invoked, 1)
  assert.deepEqual(pool.events, ['commit', 'rollback', 'release'])
})

test('failed rollback destroys instead of returning the connection to the pool', async () => {
  const pool = fakePool({ failRollback: true })
  await assert.rejects(inTransaction(pool, () => { throw new Error('work failed') }), /work failed/u)
  assert.deepEqual(pool.events, ['rollback', 'destroy'])
})
