import { accountIdentity, accountsOf } from '../admin/academics/accountData.js'
import { currentRules, find, markKey, reaches, scoreColumns, scoreTypesOf, semesterResult, semesters, slotKey, subjectAverage } from '../admin/academics/academicData.js'

export function studentView(data, studentId, term) {
  const student = find(data.students, studentId)
  const account = accountsOf(data).find(row => row.role === 'STUDENT' && row.profileId === studentId)
  if (!student || account?.locked || !semesters.includes(term)) return null

  const group = find(data.classes, student.classId)
  const homeroom = group?.homeroom ? find(data.teachers, group.homeroom)?.name : undefined
  const policy = currentRules(data, term)
  const types = scoreTypesOf(data, term)
  const counts = { pass: 0, fail: 0, missing: 0 }
  const results = data.subjects.filter(subject => subject.active).map(subject => {
    const scores = data.marks[markKey(student.id, subject.id, term)] ?? []
    const average = subjectAverage(scores, types)
    const status = average == null ? 'missing' : reaches(average, policy.subjectPass) ? 'pass' : 'fail'
    counts[status]++
    return { id: subject.id, name: subject.name, scores, average, status }
  })
  const teaching = group ? results.flatMap(subject => {
    const teacher = find(data.teachers, data.assignments[slotKey(group.id, subject.id, term)])
    return teacher ? [{ id: subject.id, subject: subject.name, teacher: teacher.name }] : []
  }) : []

  const current = group && { name: group.name, level: group.level, homeroom }

  return {
    current, years: [],
    student: { id: student.id, name: student.name, birth: student.birth, gender: student.gender, email: student.email, address: student.address },
    group: group && { id: group.id, name: group.name, level: group.level, homeroom,
      size: data.students.reduce((total, row) => total + Number(row.classId === group.id), 0) },
    account: account && { username: account.username, email: accountIdentity(data, account).email,
      role: account.role, locked: account.locked },
    scoreColumns: scoreColumns(types), results, counts, teaching,
    termProgress: semesters.map(value => {
      const pairs = data.subjects.filter(subject => subject.active).map(subject =>
        data.marks[markKey(student.id, subject.id, value)])
      return { term: value, placed: true, total: pairs.length,
        entered: pairs.some(pair => pair?.some(score => score != null)),
        complete: pairs.filter(pair => subjectAverage(pair, scoreTypesOf(data, value)) != null).length }
    }),
    semester: semesterResult(data, student.id, term, policy),
  }
}

export function allowsStudentQuery(query, view) {
  return ['id', 'studentId', 'profileId'].every(key => query.getAll(key).every(id => id === view.student.id)) &&
    query.getAll('classId').every(id => id === view.group?.id)
}
