import type { Access } from 'payload'

export const isAdminOrSelf: Access = ({ req: { user } }) => {
  if (!user) return false
  const role = (user as { role?: string | null })?.role
  if (role === 'admin') return true

  return {
    id: {
      equals: user.id,
    },
  }
}
