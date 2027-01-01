import { accountErrors, accountsOf, saveAccount } from '../../features/admin/academics/accountData.js'
import { assignTeacher, find, markKey, scoreColumns, scoreTypesOf, seed, semesters, slotKey } from '../../features/admin/academics/academicData.js'

export function planReviewData(data) {
  const additions = []
  const notices = []
  let next = data
  const student = find(data.students, 'HS001')
  const group = find(data.classes, '10A1')
  if (!student || student.name !== seed.students[0].name || student.classId !== group?.id || !group) {
    return { next, additions, notices: ['Không tìm thấy hồ sơ mẫu Nguyễn Gia An trong lớp 10A1. Dữ liệu đã lưu được giữ nguyên.'] }
  }
  const teacher = find(data.teachers, 'GV01')
  const correctTeacher = teacher?.name === seed.teachers[0].name
  const profiles = [[student, 'STUDENT'], ...(correctTeacher ? [[teacher, 'TEACHER']] : [])]
  for (const [profile, role] of profiles) {
    const existingAccount = accountsOf(next).find(row => row.role === role && row.profileId === profile.id)
    if (existingAccount) {
      if (existingAccount.locked) notices.push(`Tài khoản của ${profile.name} đang khóa. Trạng thái khóa được giữ nguyên.`)
      continue
    }
    const account = { id: 'TK-REVIEW-' + profile.id, username: 'review.' + profile.id.toLowerCase(), role, profileId: profile.id }
    const errors = Object.values(accountErrors(next, account))
    if (accountsOf(next).some(row => row.id === account.id) || errors.length ||
        !accountsOf(next).some(row => row.role === 'ADMIN' && !row.locked)) {
      notices.push(`Chưa thể liên kết tài khoản xem thử của ${profile.name}. Kiểm tra mã, tên đăng nhập, email và tài khoản Admin đang hoạt động.`)
    } else {
      next = saveAccount(next, account, 'ADMIN')
      additions.push(`Liên kết tài khoản ${account.username} với ${profile.name}.`)
    }
  }
  if (!group.homeroom && correctTeacher) {
    if (data.classes.some(row => row.homeroom === teacher.id)) notices.push('GV01 đang chủ nhiệm lớp khác.')
    else {
      next = assignTeacher(next, { classId: group.id, teacherId: teacher.id })
      additions.push('Phân công Nguyễn Minh An chủ nhiệm lớp 10A1.')
    }
  } else if (!find(data.teachers, group.homeroom) && !correctTeacher) {
    notices.push('Thiếu hồ sơ giáo viên phù hợp để bổ sung chủ nhiệm và giảng dạy.')
  }
  const marks = { ...data.marks }
  let addedMarks = 0
  for (const term of semesters) {
    for (const [index, subject] of data.subjects.entries()) {
      if (!subject.active) continue
      if (!seed.subjects.some(row => row.id === subject.id && row.name === subject.name)) {
        notices.push(`Học kỳ ${term} · ${subject.name}: môn ngoài danh mục mẫu, giữ dữ liệu hiện tại.`)
        continue
      }
      const slot = slotKey(group.id, subject.id, term)
      if (correctTeacher && !Object.hasOwn(next.assignments, slot)) {
        next = assignTeacher(next, { classId: group.id, subjectId: subject.id, term, teacherId: teacher.id })
        additions.push(`Phân công Nguyễn Minh An · 10A1 · ${subject.name} · học kỳ ${term}.`)
      } else if (!find(data.teachers, next.assignments[slot])) {
        notices.push(`Học kỳ ${term} · ${subject.name}: chưa có giáo viên hợp lệ, giữ phân công hiện tại.`)
      }
      const key = markKey(student.id, subject.id, term)
      if (!Object.hasOwn(marks, key)) {
        const sample = term === '2' && subject.id === 'MH01' ? [0, 6] : [6 + index % 3, 7 + index % 3]
        const pair = scoreColumns(scoreTypesOf(data, term)).map((_, column) => sample[column % 2])
        marks[key] = pair
        addedMarks++
        additions.push(`Thêm điểm Nguyễn Gia An · ${subject.name} · học kỳ ${term}: ${pair.join(' và ')}.`)
      } else if (marks[key]?.some(value => value == null) || !marks[key]) {
        notices.push(`Học kỳ ${term} · ${subject.name}: giữ nguyên dòng điểm đã lưu, kể cả ô trống.`)
      }
    }
  }
  return { next: addedMarks ? { ...next, marks } : next, additions, notices }
}
