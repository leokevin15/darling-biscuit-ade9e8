import { HeadContent, Outlet, Scripts, createRootRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { NavBar } from '@/components/NavBar'
import { getRole } from '@/lib/auth'
import type { Role } from '@/lib/auth'
import '../styles.css'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Lôung Pômieh — Gestion financière' },
    ],
  }),
  shellComponent: RootDocument,
  component: RootLayout,
})

function RootLayout() {
  const [role, setRole] = useState<Role>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    setRole(getRole())
    setLoaded(true)

    const onStorage = () => setRole(getRole())
    window.addEventListener('lp-auth', onStorage)
    return () => window.removeEventListener('lp-auth', onStorage)
  }, [])

  if (!loaded) return null

  return (
    <>
      <NavBar role={role} />
      <Outlet />
    </>
  )
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      <body className="bg-gray-50 min-h-screen">
        {children}
        <Scripts />
      </body>
    </html>
  )
}
