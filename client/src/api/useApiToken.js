import { useEffect, useState } from 'react'
import { getApiToken, onApiTokenChange } from './http.js'

export function useApiToken() {
  const [token, setToken] = useState(getApiToken)
  useEffect(() => onApiTokenChange(setToken), [])
  return token
}
