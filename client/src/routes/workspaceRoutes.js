import { generatePath, matchRoutes } from 'react-router-dom'

const admin = [
  ['dashboard', 'dashboard', 'Tổng quan', 'overview'],
  ['students', 'students', 'Hồ sơ học sinh', 'students'],
  ['studentNew', 'students/new', 'Tiếp nhận học sinh', 'students', 'students'],
  ['studentDetail', 'students/:id', 'Chi tiết học sinh', 'students', 'students'],
  ['studentEdit', 'students/:id/edit', 'Chỉnh sửa học sinh', 'students', 'studentDetail'],
  ['classes', 'classes', 'Lớp học', 'classes'],
  ['classAssign', 'classes/assign', 'Xếp lớp học sinh', 'classes', 'classes'],
  ['classPromotion', 'classes/promotion', 'Xét lên lớp', 'classes', 'classes'],
  ['classDetail', 'classes/:id', 'Chi tiết lớp', 'classes', 'classes'],
  ['teachers', 'teachers', 'Giáo viên', 'teachers'],
  ['teacherAssignments', 'teachers/assignments', 'Phân công giáo viên', 'teachers', 'teachers'],
  ['subjects', 'subjects', 'Môn học', 'subjects'],
  ['grades', 'grades', 'Bảng điểm', 'grades'],
  ['gradeEntry', 'grades/entry', 'Nhập bảng điểm', 'grades', 'grades'],
  ['reports', 'reports', 'Báo cáo tổng kết', 'reports'],
  ['subjectReport', 'reports/subject', 'Tổng kết môn', 'reports', 'reports'],
  ['semesterReport', 'reports/semester', 'Tổng kết học kỳ', 'reports', 'reports'],
  ['reportDetail', 'reports/:id', 'Chi tiết báo cáo', 'reports', 'reports'],
  ['regulations', 'regulations', 'Quy định', 'regulations'],
  ['accounts', 'accounts', 'Tài khoản', 'accounts'],
]

const teacher = [
  ['dashboard', 'dashboard', 'Tổng quan', 'overview'],
  ['classes', 'classes', 'Lớp phụ trách', 'assigned-classes'],
  ['students', 'students', 'Học sinh', 'students'],
  ['grades', 'grades', 'Bảng điểm', 'grades'],
  ['reports', 'reports', 'Báo cáo tổng kết', 'reports'],
  ['profile', 'profile', 'Hồ sơ cá nhân', 'profile'],
]

const student = [
  ['dashboard', 'dashboard', 'Trang chủ', 'overview'],
  ['grades', 'grades', 'Kết quả học tập', 'results'],
  ['class', 'class', 'Lớp của tôi', 'my-class'],
  ['profile', 'profile', 'Hồ sơ cá nhân', 'profile'],
]

const queryLabels = {
  classStatus: 'Xếp lớp',
  gradeLevel: 'Khối',
  homeroomStatus: 'Phân công chủ nhiệm',
  status: 'Trạng thái',
  semester: 'Học kỳ',
  subjectId: 'Mã môn',
  classId: 'Mã lớp',
}
const queryKeys = {
  students: ['classStatus', 'gradeLevel', 'classId', 'view'],
  studentDetail: ['view', 'semester'],
  classes: ['homeroomStatus'],
  classAssign: ['classId', 'studentId'],
  teachers: ['teacherId', 'view', 'semester'],
  teacherAssignments: ['status', 'view', 'classId', 'subjectId', 'teacherId', 'semester', 'gradeLevel'],
  subjects: ['classId', 'subjectId', 'status'],
  grades: ['status', 'semester', 'gradeLevel', 'subjectId', 'classId'],
  gradeEntry: ['semester', 'gradeLevel', 'subjectId', 'classId'],
  subjectReport: ['semester', 'subjectId', 'gradeLevel'],
  semesterReport: ['semester', 'gradeLevel'],
}

const teacherQueryKeys = {
  classes: ['semester', 'classId', 'subjectId', 'view'],
  students: ['semester', 'classId', 'studentId'],
  grades: ['semester', 'classId', 'subjectId', 'status'],
  reports: ['semester', 'classId', 'subjectId', 'view'],
}

const studentQueryKeys = { dashboard: ['semester', 'year'], grades: ['semester', 'year'], class: ['semester', 'year'], profile: ['semester', 'year'] }

export const workspaceRoutes = Object.fromEntries(
  Object.entries({ ADMIN: admin, TEACHER: teacher, STUDENT: student }).map(([role, records]) => [
    role,
    records.map(([key, path, title, menu, parent]) => ({
      key, path, title, menu, parent,
      access: { role, scope: role === 'ADMIN' ? 'school' : role === 'STUDENT' || key === 'profile' ? 'self' : 'assignment' },
      queryKeys: (role === 'ADMIN' ? queryKeys[key] : role === 'TEACHER' ? teacherQueryKeys[key] : studentQueryKeys[key]) ?? [],
    })),
  ]),
)

// Bản build mở workspace ngay tại /admin, /teacher, /student; khi chạy dev giữ tiền tố /dev.
const production = Boolean(import.meta.env?.PROD)
export const devRoutes = production
  ? { root: '', adminLegacy: '/admin-dashboard' }
  : { root: '/dev', adminLegacy: '/dev/admin-dashboard' }

const devPatterns = Object.fromEntries(Object.entries(workspaceRoutes).map(([role, routes]) => [
  role,
  routes.map(item => ({ path: `${devRoutes.root}/${role.toLowerCase()}/${item.path}`, handle: item })),
]))

export function workspacePath(role, key, { params = {}, query = {}, dev = false } = {}) {
  const route = workspaceRoutes[role].find(item => item.key === key)
  const path = generatePath(`/${role.toLowerCase()}/${route.path}`, params)
  const search = new URLSearchParams()
  for (const name of route.queryKeys) {
    if (query[name] != null) search.set(name, query[name])
  }
  return `${dev ? devRoutes.root : ''}${path}${search.size ? '?' + search : ''}`
}

export function devWorkspacePath(role, key, options) {
  return workspacePath(role, key, { ...options, dev: true })
}

const adminNavigation = {
  students: [
    ['Quản lý hồ sơ', [['students', 'Hồ sơ học sinh'], ['studentNew', 'Tiếp nhận học sinh']]],
  ],
  classes: [
    ['Quản lý lớp học', [['classes', 'Danh sách lớp'], ['classAssign', 'Xếp lớp học sinh'], ['classPromotion', 'Xét lên lớp']]],
  ],
  teachers: [
    ['Quản lý nhân sự', [['teachers', 'Hồ sơ giáo viên']]],
    ['Phân công', [['teacherAssignments', 'Phân công chủ nhiệm', { view: 'homeroom' }], ['teacherAssignments', 'Phân công giảng dạy']]],
  ],
  reports: [
    ['Báo cáo học vụ', [['subjectReport', 'Tổng kết môn'], ['semesterReport', 'Tổng kết học kỳ']]],
    ['Lưu trữ', [['reports', 'Lịch sử báo cáo']]],
  ],
}

const teacherNavigation = {
  'assigned-classes': [
    ['Lớp phụ trách', [['classes', 'Tất cả lớp'], ['classes', 'Lớp giảng dạy', { view: 'teaching' }], ['classes', 'Lớp chủ nhiệm', { view: 'homeroom' }]]],
  ],
  grades: [
    ['Sổ điểm', [['grades', 'Danh sách bảng điểm'], ['grades', 'Cần hoàn thành', { status: 'incomplete' }]]],
  ],
  reports: [
    ['Kết quả học tập', [['reports', 'Tổng kết học tập'], ['reports', 'Lịch sử báo cáo', { view: 'saved' }]]],
  ],
}

export function workspaceNavigation(role, pathForRoute) {
  const routes = workspaceRoutes[role]
  const navigation = role === 'ADMIN' ? adminNavigation : role === 'TEACHER' ? teacherNavigation : {}
  return Object.fromEntries(routes.filter(route => !route.parent).map(route => [
    route.menu,
    {
      key: route.key,
      to: pathForRoute(role, route.key),
      sections: (navigation[route.menu] ?? []).map(([label, links]) => ({
        label,
        links: links.map(([key, title, query]) => ({ key, label: title, query, to: pathForRoute(role, key, { query }) })),
      })),
    },
  ]))
}

export function matchDevWorkspace(role, pathname) {
  const match = matchRoutes(devPatterns[role], pathname)?.at(-1)
  return match ? { route: match.route.handle, params: match.params } : null
}

export function workspaceBreadcrumbs(role, route, params) {
  const parents = []
  for (let key = route.parent; key;) {
    const parent = workspaceRoutes[role].find(item => item.key === key)
    parents.unshift({ label: parent.title, to: devWorkspacePath(role, key, { params }) })
    key = parent.parent
  }
  return [...parents, { label: route.title }]
}

export function workspaceQueryContext(route, search) {
  const params = new URLSearchParams(search)
  return route.queryKeys.flatMap(key => {
    const value = params.get(key)
    if (!value) return []
    const label = value === 'unassigned' ? 'Chưa phân công' : value === 'incomplete' ? 'Chưa hoàn thiện' : value
    return [{
      label: queryLabels[key],
      value: key === 'classStatus' && value === 'unassigned' ? 'Chưa xếp lớp' : label,
    }]
  })
}
