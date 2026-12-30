import { decimal, fail } from './foundation.js'

export function subjectAverage({ Diem15Phut, Diem1Tiet }) {
  if (Diem15Phut == null || Diem1Tiet == null) return null
  const cents = value => Number(decimal(value).replace('.', ''))
  return { numerator: cents(Diem15Phut) + 2 * cents(Diem1Tiet), denominator: 300 }
}

export function semesterAverage(averages) {
  if (!averages.length || averages.some(value => value === null)) return null
  return { numerator: averages.reduce((sum, value) => sum + value.numerator, 0), denominator: 300 * averages.length }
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
