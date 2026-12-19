import { BusinessError } from '../services/foundation.js'

// Mã lỗi của service và HTTP status tương ứng
const statusByCode = {
  INVALID_INPUT: 400,
  INVALID_CREDENTIALS: 401,
  SESSION_EXPIRED: 401,
  UNAUTHENTICATED: 401,
  ACCOUNT_LOCKED: 403,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  DUPLICATE: 409,
  CONFLICT: 409,
  PENDING_APPROVAL: 409,
  RULE_VIOLATION: 422,
  INVALID_CONTEXT: 422,
  TOO_MANY_ATTEMPTS: 429,
  DATABASE_FAILURE: 503,
}

export function notFoundRoute(req, res) {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy đường dẫn.' } })
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)
  if (error instanceof BusinessError) {
    const body = { code: error.code, message: error.message }
    if (error.fields) body.fields = error.fields
    return res.status(statusByCode[error.code] ?? 500).json({ error: body })
  }
  if (error?.type === 'entity.parse.failed' || error?.type === 'entity.too.large') {
    return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'Dữ liệu gửi lên không hợp lệ.' } })
  }
  console.error('Unhandled error:', error?.code ?? error?.name ?? 'UNKNOWN')
  res.status(500).json({ error: { code: 'SERVER_ERROR', message: 'Máy chủ chưa thể xử lý yêu cầu.' } })
}

export function parseId(value, field) {
  if (typeof value !== 'string' || !/^[1-9]\d{0,9}$/u.test(value)) {
    throw new BusinessError('INVALID_INPUT', 'Invalid ' + field)
  }
  return Number(value)
}

export const optionalId = (value, field) => (value === undefined || value === '' ? null : parseId(value, field))
