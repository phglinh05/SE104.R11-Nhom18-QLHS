import { createDatabasePool } from '../config/db.js'

export function localPool(stage, access) {
  if (!['dev', 'test'].includes(stage) || !['migration', 'app'].includes(access)) throw new Error('Invalid local database target')
  const prefix = 'TS_MYSQL_' + stage.toUpperCase()
  const migration = access === 'migration'
  const password = process.env[prefix + (migration ? '_MIGRATION_PASSWORD' : '_PASSWORD')]
  if (!password) throw new Error('Load the isolated Compose environment before running this command')
  return createDatabasePool({
    DB_HOST: '127.0.0.1',
    DB_PORT: process.env.TS_MYSQL_PORT ?? '33326',
    DB_USER: 'tssis_' + stage + (migration ? '_migrate' : '_app'),
    DB_PASSWORD: password,
    DB_NAME: 'tssis_' + stage,
  })
}
