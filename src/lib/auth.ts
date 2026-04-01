export type Role = 'admin' | 'member' | null

export const getRole = (): Role => {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('lp_role') as Role
}

export const setRole = (role: Role) => {
  if (role) localStorage.setItem('lp_role', role)
  else localStorage.removeItem('lp_role')
}

export const logout = () => {
  localStorage.removeItem('lp_role')
}

export const checkPassword = (password: string): Role => {
  if (password === '2026#') return 'admin'
  if (password === '2026*') return 'member'
  return null
}
