import { Table } from 'antd'
import { EmptyState } from './EmptyState.jsx'

export function DataTable({ emptyText = 'Chưa có dữ liệu', locale, scroll, ...tableProps }) {
  return (
    <Table
      {...tableProps}
      locale={{ emptyText: <EmptyState title={emptyText} />, ...locale }}
      scroll={{ x: 'max-content', ...scroll }}
    />
  )
}
