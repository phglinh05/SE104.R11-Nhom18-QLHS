import { boardStatus, find, markKey, saveGradeboard, semesters, slotKey, subjectAverage } from '../admin/academics/academicData.js'

export function teacherScope(data, teacherId, term) {
  const homerooms = data.classes.filter(group => group.homeroom === teacherId)
  const classIds = new Set(homerooms.map(group => group.id))
  const slots = []
  for (const [key, owner] of Object.entries(data.assignments)) {
    if (owner !== teacherId) continue
    const [classId, subjectId, semester] = key.split('/')
    if (semester !== term) continue
    const group = find(data.classes, classId)
    const subject = find(data.subjects, subjectId)
    if (!group || !subject) continue
    classIds.add(classId)
    slots.push({ key, group, subject, term, writable: subject.active && group.active !== false })
  }
  for (const group of homerooms) {
    for (const subject of data.subjects) {
      const key = slotKey(group.id, subject.id, term)
      if (!slots.some(slot => slot.key === key)) slots.push({ key, group, subject, term, writable: false, homeroomOnly: true })
    }
  }
  const students = data.students.filter(student => classIds.has(student.classId))
  return {
    homerooms, students,
    classes: data.classes.filter(group => classIds.has(group.id)),
    slots: slots.map(slot => {
      const roster = students.filter(student => student.classId === slot.group.id)
      const marks = roster.map(student => data.marks[markKey(student.id, slot.subject.id, term)])
      return { ...slot, roster, state: boardStatus(marks), completed: marks.filter(pair => subjectAverage(pair) != null).length }
    }),
  }
}

export function saveTeacherGrades(data, teacherId, batch) {
  if (!find(data.teachers, teacherId) || !semesters.includes(batch.term) ||
    data.assignments[slotKey(batch.classId, batch.subjectId, batch.term)] !== teacherId) {
    throw new Error('Phân công đã thay đổi. Bạn không còn quyền lưu bảng điểm này.')
  }
  return saveGradeboard(data, batch)
}

export function teacherReportRows(report, scope) {
  return report.rows.filter(row => report.type === 'semester'
    ? scope.homerooms.some(group => group.id === row.id)
    : scope.slots.some(slot => slot.group.id === row.id && slot.subject.id === report.subjectId))
}
