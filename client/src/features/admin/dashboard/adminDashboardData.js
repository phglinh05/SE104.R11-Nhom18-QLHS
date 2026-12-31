import { boardStatus, classIn, countedIn, currentRules, gradeLevels, hasFinished, isClosedTerm, markKey, reaches, scoreTypesOf, semesterResult, slotKey, subjectAverage } from '../academics/academicData.js'

export const semesters = [1, 2]
export const grades = gradeLevels.map(Number)

export function dashboardData(data, semester, grade = 'all') {
  const term = String(semester)
  const { subjectPass } = currentRules(data, term)
  const closed = isClosedTerm(data, term)
  const types = scoreTypesOf(data, term)
  const groups = data.classes.filter(group => grade === 'all' || group.level === String(grade))
  const groupIds = new Set(groups.map(group => group.id))
  // Học sinh đã hoàn thành lớp 12 ở năm trước không còn thuộc năm học đang xem.
  // Học sinh đã nghỉ chỉ còn được tính ở những học kỳ đã học xong.
  const everyone = data.students.filter(row => row.left ? classIn(row, term) : !hasFinished(row))
  const students = grade === 'all' ? everyone : everyone.filter(row => groupIds.has(classIn(row, term)))
  const subjects = data.subjects.filter(subject => countedIn(subject, term))
  const unassigned = students.filter(row => !row.classId && !row.left).length
  let teaching = 0
  const subjectResults = subjects.map(subject => {
    const stats = { complete: 0, partial: 0, empty: 0, pass: 0, fail: 0, missing: 0 }
    for (const group of groups) {
      if (!data.assignments[slotKey(group.id, subject.id, term)]) teaching++
      const marks = students.filter(row => classIn(row, term) === group.id)
        .map(row => data.marks[markKey(row.id, subject.id, term)])
      if (!marks.length) continue
      const averages = marks.map(mark => subjectAverage(mark, types))
      const status = boardStatus(marks, types)
      stats[status]++
      for (const average of averages) stats[average === null ? 'missing' : reaches(average, subjectPass) ? 'pass' : 'fail']++
    }
    return { ...subject, ...stats }
  })
  const termResults = { pass: 0, fail: 0, missing: 0 }
  for (const student of students.filter(row => classIn(row, term))) {
    const result = semesterResult(data, student.id, term)
    termResults[result.average === null ? 'missing' : result.pass ? 'pass' : 'fail']++
  }
  return {
    totals: { students: students.length, teachers: data.teachers.length, classes: groups.length, subjects: data.subjects.length },
    assigned: students.length - unassigned,
    unassigned,
    distribution: grades.map(value => ({
      grade: value,
      count: data.students.filter(student => data.classes.some(group => group.id === student.classId && group.level === String(value))).length,
    })),
    pending: {
      homeroom: groups.filter(group => !group.homeroom).length,
      // Học kỳ đã chốt không còn việc phải làm
      teaching: closed ? 0 : teaching,
      grades: closed ? 0 : subjectResults.reduce((sum, subject) => sum + subject.partial + subject.empty, 0),
    },
    subjectResults,
    term: termResults,
  }
}

export function semesterLabel(semester) {
  return semester === 1 ? 'Học kỳ I' : 'Học kỳ II'
}

export function recentReports(data, semester) {
  return data.reports.filter(report => Number(report.term) === semester).map(report => ({
    ...report,
    key: report.id,
    semester,
    date: report.createdAt.slice(0, 10),
    ThoiDiemLap: report.createdAt,
    name: report.type === 'subject' ? 'Tổng kết môn ' + report.subjectName : 'Tổng kết học kỳ',
  }))
}
