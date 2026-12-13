import { useLocation, useParams } from 'react-router-dom'
import { PageHeader } from '../../components/common'
import { workspaceQueryContext } from '../../routes/workspaceRoutes.js'

export default function PendingModulePage({ route }) {
  const { search } = useLocation()
  const { id } = useParams()
  const context = workspaceQueryContext(route, search)
  if (id) context.unshift({ label: 'Mã bản ghi', value: id })

  return (
    <section>
      <PageHeader title={route.title} description="Chức năng này đang được phát triển." />
      {context.length > 0 && (
        <dl>
          {context.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      )}
    </section>
  )
}
