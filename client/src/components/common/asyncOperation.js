const statusKinds = {
  400: 'validation', 401: 'unauthorized', 403: 'forbidden',
  404: 'notFound', 409: 'conflict', 422: 'validation',
}

export function getOperationError(error) {
  const status = error?.response?.status ?? error?.status
  const body = error?.response?.data?.error ?? error
  const kind = statusKinds[status] ?? (error?.code === 'ERR_NETWORK' ? 'network' : 'server')
  return { kind, code: body?.code, fields: body?.fields }
}

export function createSubmission() {
  let pending = false

  return async function submit(write, onState) {
    if (pending) return
    pending = true
    onState({ status: 'submitting' })
    let result
    try {
      result = await write()
    } catch (error) {
      onState({ status: 'failure', error: getOperationError(error) })
      return
    } finally {
      pending = false
    }
    onState({ status: 'success' })
    return result
  }
}
