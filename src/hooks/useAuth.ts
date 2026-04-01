import { useState, useEffect } from 'react'
import { getRole } from '@/lib/auth'
import type { Role } from '@/lib/auth'

export function useAuth() {
  const [role, setRole] = useState<Role>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    setRole(getRole())
    setLoaded(true)
  }, [])

  return { role, loaded }
}
