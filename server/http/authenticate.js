import { BusinessError } from '../services/foundation.js'

// Đọc token trong header Authorization, gắn req.actor và req.session.
export function authenticate(auth) {
  return async function requireSession(req, res, next) {
    const [scheme, token] = (req.get('Authorization') ?? '').split(' ')
    if (scheme !== 'Bearer' || !token) throw new BusinessError('UNAUTHENTICATED', 'Chưa đăng nhập.')
    const { actor, session } = await auth.verify(token)
    req.actor = actor
    req.session = session
    next()
  }
}
