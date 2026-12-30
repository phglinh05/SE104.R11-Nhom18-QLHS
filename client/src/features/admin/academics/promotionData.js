export const outcomeLabels = { promoted: 'Được lên lớp', retained: 'Ở lại lớp', completed: 'Hoàn thành lớp 12', pending: 'Chưa xét' }

// Kết quả kèm số lần ở lại lớp (từ lần thứ 2) để Admin cân nhắc.
export function outcomeText(student) {
  if (student.graduated) return 'Đã tốt nghiệp'
  const times = (student.repeats ?? 0) + 1
  return outcomeLabels[student.outcome] + (student.outcome === 'retained' && times > 1 ? ' (lần ' + times + ')' : '')
}

export const awaitingGraduation = students => students.filter(row => row.outcome === 'completed' && !row.graduated)

// Số học sinh chưa đủ điểm trong một học kỳ, để cảnh báo trước khi chốt.
export const missingIn = (students, number) =>
  students.filter(row => row.terms.some(term => term.number === number && term.status === 'missing')).length

// Các lớp năm sau mà học sinh được xếp: đúng khối theo kết quả xét.
export const classesFor = (view, student) => view.classes.filter(group => group.level === student.nextLevel)

// Gợi ý lớp năm sau: 10A1 → 11A1 (ở lại lớp thì giữ 10A1); lớp đó không có hoặc đã đầy thì lấy lớp còn trống nhiều nhất cùng khối.
export function suggestPlacements(view, current = {}) {
  const free = new Map(view.classes.map(group => [group.id, view.capacity - group.size]))
  for (const classId of Object.values(current)) free.set(classId, free.get(classId) - 1)
  const result = { ...current }
  for (const student of view.students) {
    if (student.nextClassId || !student.nextLevel || result[student.id]) continue
    const options = classesFor(view, student).filter(group => free.get(group.id) > 0)
    const wanted = student.nextLevel + student.className.slice(student.level.length)
    const target = options.find(group => group.name === wanted) ??
      options.sort((a, b) => free.get(b.id) - free.get(a.id))[0]
    if (!target) continue
    result[student.id] = target.id
    free.set(target.id, free.get(target.id) - 1)
  }
  return result
}

export function defaultYearDates(startYear) {
  return { start: startYear + '-09-05', firstEnd: startYear + 1 + '-01-15', secondStart: startYear + 1 + '-01-16', end: startYear + 1 + '-05-31' }
}
