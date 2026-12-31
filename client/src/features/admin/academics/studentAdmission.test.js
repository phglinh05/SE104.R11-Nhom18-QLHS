import assert from 'node:assert/strict'
import test from 'node:test'
import { readSheet } from 'read-excel-file/node'
import writeExcel from 'write-excel-file/node'
import { admissionHeaders, parseAdmissionRows } from './studentAdmissionData.js'

test('Excel keeps distinct birthdays, flags duplicates across rows and accepts Excel dates', async () => {
  const birthYear = new Date().getFullYear() - 16
  const file = await writeExcel([
    Object.values(admissionHeaders),
    ['Nguyễn Gia An', { value: new Date(Date.UTC(birthYear, 6, 12)), format: 'dd/mm/yyyy' }, 'Nam', 'TP. Hồ Chí Minh', null],
    ['Nguyễn Gia An', '13/07/' + birthYear, 'Nữ', 'TP. Hồ Chí Minh', null],
    ['Nguyễn Gia An', '12/07/' + birthYear, 'Nữ', 'TP. Hồ Chí Minh', null],
    ['Tên khác', '31/02/' + birthYear, 'Nữ', 'TP. Hồ Chí Minh', null],
  ]).toBuffer()
  const rows = parseAdmissionRows(await readSheet(file, 1), { students: [] })
  assert.equal(rows[0].profile.birth, birthYear + '-07-12')
  assert.deepEqual(rows.map(row => row.line), [2, 3, 4, 5])
  assert.deepEqual(rows.map(row => Boolean(row.issue)), [false, false, true, true])
})
