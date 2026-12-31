import axios from 'axios'

// Client HTTP dùng chung: gắn token đăng nhập (JWT) vào header Authorization.
// W04 (đăng nhập) gọi setApiToken sau khi POST /api/auth/login thành công.
const tokenKey = 'ts-sis-api-token'
const listeners = new Set()

export function getApiToken() {
  try {
    return sessionStorage.getItem(tokenKey) || localStorage.getItem(tokenKey) || ''
  } catch {
    return ''
  }
}

export function setApiToken(token, { remember = false } = {}) {
  clearApiToken({ silent: true })
  ;(remember ? localStorage : sessionStorage).setItem(tokenKey, token)
  listeners.forEach(listener => listener(token))
}

export function clearApiToken({ silent = false } = {}) {
  sessionStorage.removeItem(tokenKey)
  localStorage.removeItem(tokenKey)
  if (!silent) listeners.forEach(listener => listener(''))
}

export function onApiTokenChange(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const http = axios.create({ baseURL: '/api', timeout: 15000 })

http.interceptors.request.use(config => {
  const token = getApiToken()
  if (token) config.headers.Authorization = 'Bearer ' + token
  return config
})

http.interceptors.response.use(response => response, error => {
  if (error.response?.status === 401 && getApiToken()) clearApiToken()
  return Promise.reject(error)
})

export async function login({ username, password, remember = false }) {
  const { data } = await http.post('/auth/login', { username, password, remember })
  setApiToken(data.token, { remember })
  return data.user
}

export async function logout() {
  try {
    await http.post('/auth/logout')
  } finally {
    clearApiToken()
  }
}

const messages = {
  UNAUTHENTICATED: 'Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.',
  SESSION_EXPIRED: 'Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.',
  INVALID_CREDENTIALS: 'Tên đăng nhập hoặc mật khẩu không đúng.',
  ACCOUNT_LOCKED: 'Tài khoản đã bị khóa.',
  FORBIDDEN: 'Tài khoản không có quyền thực hiện thao tác này.',
  NOT_FOUND: 'Không tìm thấy dữ liệu. Có thể dữ liệu đã bị thay đổi.',
  DUPLICATE: 'Dữ liệu bị trùng với bản ghi đã có.',
  CONFLICT: 'Dữ liệu vừa được người khác thay đổi. Đã tải lại dữ liệu mới, hãy kiểm tra rồi thao tác lại.',
  PENDING_APPROVAL: 'Chức năng này đang chờ nhóm duyệt quy tắc nghiệp vụ.',
  RULE_VIOLATION: 'Thao tác vi phạm quy định hiện hành.',
  INVALID_CONTEXT: 'Lớp, môn hoặc học kỳ không hợp lệ (học kỳ đã chốt, lớp ngừng hoạt động hoặc môn không áp dụng).',
  INVALID_INPUT: 'Dữ liệu nhập chưa hợp lệ.',
  TOO_MANY_ATTEMPTS: 'Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau.',
  DATABASE_FAILURE: 'Máy chủ chưa kết nối được cơ sở dữ liệu.',
}

const details = {
  'Account role and profile are fixed after creation': 'Không thể đổi vai trò hoặc hồ sơ liên kết của tài khoản đã cấp.',
  'Invalid password': 'Mật khẩu mới phải khác mật khẩu hiện tại, dài ít nhất 8 ký tự và tối đa 72 byte.',
  'Current password is incorrect': 'Mật khẩu hiện tại không đúng.',
  'Admission age is outside current regulations': 'Tuổi học sinh nằm ngoài quy định tiếp nhận.',
  'Class capacity exceeded': 'Vượt sĩ số tối đa của lớp.',
  'Score is outside the current range': 'Điểm nằm ngoài điểm tối thiểu và điểm tối đa đang quy định.',
  'Score columns do not match the term': 'Số cột điểm vừa được thay đổi. Hãy tải lại trang rồi nhập lại.',
  'Score column already has grades': 'Cột điểm đã có điểm nên không giảm được số cột.',
  'Existing scores are outside the new range': 'Có học sinh đang có điểm nằm ngoài khoảng điểm mới.',
  'Minimum score is not below maximum score': 'Điểm tối đa phải lớn hơn điểm tối thiểu.',
  'Pass score is outside the score range': 'Điểm đạt phải nằm trong khoảng điểm tối thiểu và tối đa.',
  'At least one score column is required': 'Phải có ít nhất một cột điểm.',
  'Minimum age exceeds maximum age': 'Tuổi tối thiểu lớn hơn tuổi tối đa.',
  'Student identity already exists': 'Đã có học sinh trùng họ tên và ngày sinh.',
  'Invalid admission year': 'Năm vào trường không hợp lệ.',
  'Cannot disable last active administrator': 'Phải giữ ít nhất một tài khoản quản trị đang hoạt động.',
  'Student already enrolled in another class this term': 'Học sinh đã được xếp vào lớp khác trong học kỳ này.',
  'Role and profile do not match': 'Vai trò và hồ sơ liên kết không khớp.',
  'Class name does not match grade level': 'Tên lớp phải bắt đầu bằng tên khối, ví dụ khối 10 là 10A1.',
  'Class with students cannot change grade level': 'Lớp đã có học sinh thì không đổi khối được.',
  'Student has left the school': 'Học sinh đã nghỉ học, chuyển trường hoặc thôi học.',
  'Student already graduated': 'Học sinh đã được xác nhận tốt nghiệp.',
  'Student is not graduated': 'Học sinh chưa được xác nhận tốt nghiệp.',
  'Student has not completed the final grade': 'Có học sinh chưa hoàn thành lớp 12 trong năm học này.',
  'School year is not closed': 'Cần chốt cả hai học kỳ trước khi xác nhận tốt nghiệp.',
  'Leave date falls in a closed term': 'Học kỳ này đã chốt. Ngày nghỉ phải sau ngày chốt, hoặc mở lại học kỳ trước.',
  'Term state changed': 'Học kỳ vừa được người khác chốt hoặc mở lại. Hãy tải lại trang.',
  'No open term in the class year': 'Các học kỳ của năm học này đã chốt nên không xếp hoặc chuyển lớp được.',
  'Previous term is still open': 'Cần chốt học kỳ I trước.',
  'Later term is already closed': 'Cần mở lại học kỳ II trước.',
  'Year results are used for graduation': 'Đã xác nhận tốt nghiệp theo kết quả năm học này nên không mở lại được. Hủy xác nhận tốt nghiệp trước.',
  'Year results are used for next year classes': 'Đã phân lớp năm sau theo kết quả năm học này nên không mở lại được.',
  'Leave date is in the future': 'Ngày nghỉ không được sau hôm nay.',
  'Class still has students': 'Lớp đã có học sinh nên không xóa được. Hãy chuyển học sinh sang lớp khác trước; lớp có học sinh đã nghỉ thì giữ lại.',
  'Class is used in saved reports': 'Lớp đã có trong báo cáo đã lưu nên không xóa được.',
  'Subject already has grades or reports': 'Môn đã có điểm hoặc báo cáo nên không xóa được. Hãy bấm Ngừng áp dụng.',
  'A class is larger than the new capacity': 'Có lớp đang đông hơn sĩ số tối đa mới. Hãy chuyển bớt học sinh trước.',
  'Cannot change grade level after grades exist': 'Học sinh đã có điểm nên chỉ chuyển được sang lớp cùng khối.',
  'Student has no open class to leave': 'Các học kỳ của học sinh đã kết thúc hoặc chưa xếp lớp nên không chuyển lớp được.',
  'Previous year result is incomplete': 'Học sinh chưa đủ điểm năm học trước nên chưa xét lên lớp được.',
  'Student already completed the final grade': 'Học sinh đã hoàn thành lớp 12.',
  'Class grade does not match the promotion result': 'Khối của lớp không đúng với kết quả xét lên lớp.',
  'Expected the next school year': 'Chỉ tạo được năm học liền sau năm học mới nhất.',
  'School year dates are out of order': 'Các mốc thời gian của năm học chưa đúng thứ tự hoặc trùng năm học trước.',
  'Teacher is inactive': 'Giáo viên đã ngừng hoạt động.',
  'Permission not found': 'Quyền này đã được thu hồi trước đó.',
  'Cannot reset own password': 'Không tự cấp lại mật khẩu cho tài khoản đang đăng nhập.',
}

export function apiMessage(error) {
  if (!error?.response) return error?.message && !error.isAxiosError ? error.message : 'Không kết nối được máy chủ.'
  const { code, message } = error.response.data?.error ?? {}
  return details[message] ?? messages[code] ?? 'Máy chủ chưa thể xử lý yêu cầu.'
}
