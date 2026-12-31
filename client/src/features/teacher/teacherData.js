import { boardStatus, find, isClosedTerm, markKey, saveGradeboard, scoreTypesOf, semesters, slotKey, subjectAverage } from '../admin/academics/academicData.js'

// Phạm vi của giáo viên: phân công giảng dạy, lớp chủ nhiệm và quyền bổ sung do Admin cấp.
// `homerooms` chỉ gồm lớp chủ nhiệm; `fullClasses` thêm các lớp được cấp quyền xem cả lớp.
// Bảng điểm có `granted` là có được nhờ quyền bổ sung, `homeroomOnly` là chỉ xem theo lớp.
export function teacherScope(data, teacherId, term) {
  const homerooms = data.classes.filter(group => group.homeroom === teacherId)
  const permissions = data.permissions ?? []
  const types = scoreTypesOf(data, term)
  const viewed = new Set(permissions.filter(row => row.type === 'viewClass').map(row => row.classId))
  const fullClasses = data.classes.filter(group => homerooms.includes(group) || viewed.has(group.id))
  const classIds = new Set(fullClasses.map(group => group.id))
  const slots = []
  const open = !isClosedTerm(data, term) // kỳ đã chốt chỉ xem
  for (const [key, owner] of Object.entries(data.assignments)) {
    if (owner !== teacherId) continue
    const [classId, subjectId, semester] = key.split('/')
    if (semester !== term) continue
    const group = find(data.classes, classId)
    const subject = find(data.subjects, subjectId)
    if (!group || !subject) continue
    classIds.add(classId)
    slots.push({ key, group, subject, term, writable: open && subject.active && group.active !== false })
  }
  for (const { classId, subjectId, type } of permissions) {
    const group = find(data.classes, classId)
    const subject = find(data.subjects, subjectId)
    const key = slotKey(classId, subjectId, term)
    if (!group || !subject || slots.some(slot => slot.key === key)) continue
    classIds.add(classId)
    slots.push({ key, group, subject, term, writable: open && type === 'editGrades' && subject.active && group.active !== false, granted: true })
  }
  for (const group of fullClasses) {
    for (const subject of data.subjects) {
      const key = slotKey(group.id, subject.id, term)
      if (!slots.some(slot => slot.key === key)) slots.push({ key, group, subject, term, writable: false, homeroomOnly: true, granted: !homerooms.includes(group) })
    }
  }
  const students = data.students.filter(student => classIds.has(student.classId))
  return {
    homerooms, fullClasses, permissions, students,
    classes: data.classes.filter(group => classIds.has(group.id)),
    slots: slots.map(slot => {
      const roster = students.filter(student => student.classId === slot.group.id)
      const marks = roster.map(student => data.marks[markKey(student.id, slot.subject.id, term)])
      return { ...slot, roster, state: boardStatus(marks, types), completed: marks.filter(mark => subjectAverage(mark, types) != null).length }
    }),
  }
}

export function saveTeacherGrades(data, teacherId, batch) {
  const allowed = data.assignments[slotKey(batch.classId, batch.subjectId, batch.term)] === teacherId ||
    (data.permissions ?? []).some(row => row.type === 'editGrades' && row.classId === batch.classId && row.subjectId === batch.subjectId)
  if (!find(data.teachers, teacherId) || !semesters.includes(batch.term) || !allowed) {
    throw new Error('Phân công đã thay đổi. Bạn không còn quyền lưu bảng điểm này.')
  }
  return saveGradeboard(data, batch)
}

export function teacherReportRows(report, scope) {
  return report.rows.filter(row => report.type === 'semester'
    ? scope.fullClasses.some(group => group.id === row.id)
    : scope.slots.some(slot => slot.group.id === row.id && slot.subject.id === report.subjectId))
}
