import { decimal, fail } from './foundation.js'

const cents = value => Number(decimal(value).replace('.', ''))
const divisor = (a, b) => (b ? divisor(b, a % b) : a)

// TB môn = tổng (điểm × hệ số) / tổng hệ số, tính trên mọi cột điểm của học kỳ. Còn thiếu một cột thì chưa có TB.
// `types` là các loại điểm áp dụng cho học kỳ (số cột và hệ số đọc từ CSDL). Giữ dạng phân số để không lệch do số thực.
export function subjectAverage({ Diem }, types) {
  const used = types.filter(type => type.SoCot > 0)
  if (!used.length) return null
  const unit = used.map(type => cents(type.HeSo)).reduce(divisor)
  let numerator = 0
  let weights = 0
  for (const { MaLoaiDiem, SoCot, HeSo } of used) {
    const weight = cents(HeSo) / unit
    for (let index = 0; index < SoCot; index++) {
      const value = Diem?.[MaLoaiDiem]?.[index]
      if (value == null) return null
      numerator += weight * cents(value)
      weights += weight
    }
  }
  return { numerator, denominator: 100 * weights }
}

export const publicScoreTypes = types => types.map(row => ({ code: row.MaLoaiDiem, name: row.TenLoaiDiem, columns: row.SoCot, weight: row.HeSo }))

export function semesterAverage(averages) {
  if (!averages.length || averages.some(value => value === null)) return null
  const denominator = Math.max(...averages.map(value => value.denominator))
  return { numerator: averages.reduce((sum, value) => sum + value.numerator * denominator / value.denominator, 0),
    denominator: denominator * averages.length }
}

// Điểm trung bình làm tròn 2 chữ số (nửa lên), tính bằng số nguyên theo đơn vị 0,01.
const hundredths = ({ numerator, denominator }) => Math.floor((200 * numerator + denominator) / (2 * denominator))

export const rounded = average => (average === null ? null : hundredths(average) / 100)

// Xét đạt theo điểm đã làm tròn, đúng bằng số hiển thị: 4,997 hiển thị 5 thì tính là 5.
function reaches(average, threshold) {
  return hundredths(average) >= Number(decimal(threshold).replace('.', ''))
}

export function provisionalStatus(average, policy, subjects = null) {
  if (average === null) return 'missing'
  if (subjects !== null) {
    return reaches(average, policy.semesterPass) && subjects.every(subject => reaches(subject, policy.subjectPass)) ? 'passed' : 'failed'
  }
  return reaches(average, policy.subjectPass) ? 'passed' : 'failed'
}

export function termPolicy(term, current) {
  const subjectPass = term.DaChot ? term.NguongMonKhiChot : current?.DiemDatMon
  const semesterPass = term.DaChot ? term.NguongKyKhiChot : current?.DiemDatHocKy
  if (subjectPass == null || semesterPass == null) fail('INVALID_CONTEXT', 'Term thresholds are unavailable')
  return { subjectPass, semesterPass }
}
