import { EmptyState } from './EmptyState.jsx'
import { ErrorState } from './ErrorState.jsx'
import { LoadingState } from './LoadingState.jsx'
import styles from './common.module.css'

const errorTitles = {
  network: 'Không thể kết nối. Hãy kiểm tra mạng.',
  server: 'Máy chủ chưa thể xử lý yêu cầu.',
  notFound: 'Không tìm thấy dữ liệu.',
  unauthorized: 'Vui lòng đăng nhập để tiếp tục.',
  forbidden: 'Bạn không có quyền xem dữ liệu này.',
}

export function AsyncReadState({ status, error, onRetry, hasData = false, children }) {
  if (status === 'loading') return <LoadingState />
  if (status === 'empty') return <EmptyState />
  if (status === 'noMatches') return <EmptyState title="Không tìm thấy kết quả phù hợp" />
  if (error?.kind === 'unauthorized' || error?.kind === 'forbidden' || error?.kind === 'notFound') {
    return <ErrorState title={errorTitles[error.kind]} />
  }
  return <section aria-busy={status === 'refreshing'}>
    {(hasData || status === 'refreshing' || status === 'ready') &&
      <div className={styles.refreshStatus} role="status">{status === 'refreshing' ? 'Đang cập nhật dữ liệu…' : ''}</div>}
    {status === 'error' && <ErrorState title={errorTitles[error?.kind] ?? errorTitles.server} onRetry={onRetry} />}
    {(hasData || status === 'ready') && children}
  </section>
}
