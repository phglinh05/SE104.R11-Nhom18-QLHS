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

// Candidate classification from the demo. No official rounding or classification is inferred.
function reaches(average, threshold) {
  return average.numerator * 100 >= Number(decimal(threshold).replace('.', '')) * average.denominator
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
