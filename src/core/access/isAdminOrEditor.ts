import type { Access } from 'payload'

export const isAdminOrEditor: Access = ({ req: { user } }) => {
  if (!user) return false
  const role = (user as { role?: string | null })?.role
  return role === 'admin' || role === 'editor'
}
