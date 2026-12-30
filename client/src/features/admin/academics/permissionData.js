// Loại quyền bổ sung Admin cấp cho giáo viên ngoài phân công (xem server/services/teacherPermissions.js).
export const permissionTypes = {
  editGrades: 'Nhập và sửa điểm',
  viewGrades: 'Xem điểm',
  viewClass: 'Xem cả lớp',
}

export const permissionNotes = {
  editGrades: 'Xem danh sách lớp, xem và nhập/sửa điểm các môn được chọn.',
  viewGrades: 'Xem danh sách lớp và điểm các môn được chọn, không sửa được.',
  viewClass: 'Xem điểm mọi môn, kết quả học kỳ và báo cáo của lớp như giáo viên chủ nhiệm, không sửa được.',
}
