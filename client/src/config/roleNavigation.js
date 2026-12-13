const adminItems = [
  { key: 'overview', label: 'Tổng quan' },
  { key: 'students', label: 'Học sinh' },
  { key: 'classes', label: 'Lớp học' },
  { key: 'teachers', label: 'Giáo viên' },
  { key: 'subjects', label: 'Môn học' },
  { key: 'grades', label: 'Bảng điểm' },
  { key: 'reports', label: 'Báo cáo tổng kết' },
  { key: 'regulations', label: 'Quy định' },
  { key: 'accounts', label: 'Tài khoản' },
]

export const roleNavigation = {
  ADMIN: {
    navigationLabel: 'Điều hướng Admin',
    areaLabel: 'Quản trị',
    accountLabel: 'Quản trị viên',
    groups: [
      { items: adminItems.slice(0, 1) },
      { label: 'Quản lý học vụ', items: adminItems.slice(1, 7) },
      { label: 'Hệ thống', items: adminItems.slice(7) },
    ],
  },
  TEACHER: {
    navigationLabel: 'Điều hướng Giáo viên',
    areaLabel: 'Giáo viên',
    accountLabel: 'Giáo viên',
    groups: [
      { items: [adminItems[0]] },
      { label: 'Quản lý học vụ', items: [
        { key: 'assigned-classes', label: 'Lớp phụ trách' },
        ...adminItems.filter(item => ['students', 'grades', 'reports'].includes(item.key)),
      ] },
      { label: 'Hệ thống', items: [{ key: 'profile', label: 'Hồ sơ cá nhân' }] },
    ],
  },
  STUDENT: {
    navigationLabel: 'Điều hướng Học sinh',
    areaLabel: 'Học sinh',
    accountLabel: 'Học sinh',
    groups: [
      { items: [{ key: 'overview', label: 'Trang chủ' }] },
      { label: 'Học tập', items: [
        { key: 'results', label: 'Kết quả học tập' },
        { key: 'my-class', label: 'Lớp của tôi' },
      ] },
      { label: 'Hệ thống', items: [{ key: 'profile', label: 'Hồ sơ cá nhân' }] },
    ],
  },
}

