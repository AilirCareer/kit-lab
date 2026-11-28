import type { CollectionConfig } from 'payload'

import { authenticated } from '../../core/access/authenticated'
import { isAdmin, isAdminFieldLevel } from '../../core/access/isAdmin'
import { isAdminOrSelf } from '../../core/access/isAdminOrSelf'
import { tLabel } from '../../core/i18n'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: {
    singular: tLabel('User', 'مستخدم'),
    plural: tLabel('Users', 'المحررون والمدراء'),
  },
  access: {
    admin: authenticated,
    create: isAdmin,
    delete: isAdmin,
    read: authenticated,
    update: isAdminOrSelf,
  },
  admin: {
    group: tLabel('Administration', 'الإدارة والمستخدمين'),
    defaultColumns: ['name', 'email', 'role'],
    listSearchableFields: ['name', 'email'],
    useAsTitle: 'name',
  },
  auth: {
    loginWithUsername: {
      allowEmailLogin: true,
      requireEmail: false,
      requireUsername: false,
    },
  },
  fields: [
    {
      name: 'username',
      type: 'text',
      label: tLabel('Username', 'اسم المستخدم'),
    },
    {
      name: 'email',
      type: 'text',
      label: tLabel('Email', 'البريد الإلكتروني'),
    },
    {
      name: 'name',
      type: 'text',
      label: tLabel('Full Name', 'الاسم الكامل'),
    },
    {
      name: 'role',
      type: 'select',
      label: tLabel('Role & Permissions', 'الدور والصلاحيات'),
      defaultValue: 'editor',
      saveToJWT: true,
      options: [
        { label: tLabel('Admin — Full Access', '👑 مدير عام — صلاحيات كاملة'), value: 'admin' },
        {
          label: tLabel('Editor — Content Management & Publishing', '✍️ محرر محتوى — إدارة المحتوى والنشر'),
          value: 'editor',
        },
        {
          label: tLabel('Author — Drafts & Media Uploads', '📝 كاتب / مراسل — كتابة المسودات والوسائط'),
          value: 'author',
        },
      ],
      access: {
        update: isAdminFieldLevel,
      },
      admin: {
        description: tLabel(
          'Controls user permissions inside the admin workspace.',
          'يحدد مستوى الصلاحيات والوصول للمستخدم في لوحة التحكم.',
        ),
      },
    },
  ],
  timestamps: true,
}
