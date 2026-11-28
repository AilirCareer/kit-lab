import type { Access, FieldAccess } from 'payload'

export const isAdmin: Access = ({ req: { user } }) => {
  if (!user) return false
  const role = (user as { role?: string | null })?.role
  return role === 'admin'
}

export const isAdminFieldLevel: FieldAccess = ({ req: { user } }) => {
  if (!user) return false
  const role = (user as { role?: string | null })?.role
  return role === 'admin'
}
