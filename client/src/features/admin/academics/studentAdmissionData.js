import { http } from '../../../api/http.js'
import { currentRules, validateStudent } from './academicData.js'

export const admissionHeaders = { name: 'Họ và tên', birth: 'Ngày sinh', gender: 'Giới tính', address: 'Địa chỉ', email: 'Email (cá nhân)' }

function birthText(value) {
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  const raw = String(value ?? '').trim()
  const local = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/u.exec(raw)
  return local ? [local[3], local[2].padStart(2, '0'), local[1].padStart(2, '0')].join('-') : raw
}

export function parseAdmissionRows(sheet, data) {
  const [head = [], ...records] = sheet
  const values = head.map(value => String(value ?? '').trim().toLowerCase())
  const positions = Object.fromEntries(Object.entries(admissionHeaders).map(([key, label]) => [key, values.indexOf(label.toLowerCase())]))
  if (positions.email < 0) positions.email = values.indexOf('email liên hệ')
  if (Object.entries(positions).some(([key, index]) => key !== 'email' && index < 0)) {
    throw new Error('Thiếu cột bắt buộc. Hãy sử dụng mẫu Excel tiếp nhận.')
  }
  const rows = records.map((cells, index) => ({ cells, line: index + 2 }))
    .filter(({ cells }) => cells.some(value => value != null && String(value).trim()))
  if (!rows.length || rows.length > 300) throw new Error('Mỗi tệp cần có từ 1 đến 300 học sinh.')
  const seen = [...data.students]
  return rows.map(({ cells, line }) => {
    const profile = Object.fromEntries(Object.entries(positions)
      .map(([key, index]) => [key, key === 'birth' ? birthText(cells[index]) : String(cells[index] ?? '').trim()]))
    const date = new Date(profile.birth + 'T00:00:00Z')
    let issue = ''
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== profile.birth) issue = 'Ngày sinh không hợp lệ.'
    else if (!['Nam', 'Nữ'].includes(profile.gender)) issue = 'Giới tính phải là Nam hoặc Nữ.'
    else if (profile.name.length > 100 || profile.address.length > 150) issue = 'Họ tên hoặc địa chỉ vượt quá độ dài cho phép.'
    else if (profile.email && (profile.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(profile.email))) issue = 'Email liên hệ không hợp lệ.'
    else issue = validateStudent(profile, seen, undefined, undefined, currentRules(data))?.message ?? ''
    if (!issue) seen.push({ ...profile, id: line })
    return { profile, line, issue }
  })
}

export async function admitStudent(profile, admissionYear) {
  const { data } = await http.post('/students', { ...profile, admissionYear })
  return data
}
