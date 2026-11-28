import type { GlobalConfig } from 'payload'

import { isAdminOrEditor } from '@/core/access/isAdminOrEditor'
import { link } from '@/core/fields/link'
import { revalidateFooter } from './hooks/revalidateFooter'

export const Footer: GlobalConfig = {
  slug: 'footer',
  label: 'تذييل الموقع',
  admin: {
    group: 'إعدادات الموقع والتنقل',
  },
  access: {
    read: () => true,
    update: isAdminOrEditor,
  },
  fields: [
    {
      name: 'navItems',
      type: 'array',
      label: 'روابط التذييل',
      labels: {
        singular: 'رابط تذييل',
        plural: 'روابط التذييل',
      },
      fields: [
        link({
          appearances: false,
        }),
      ],
      maxRows: 6,
      admin: {
        initCollapsed: true,
        components: {
          RowLabel: '@/globals/Footer/RowLabel#RowLabel',
        },
      },
    },
  ],
  hooks: {
    afterChange: [revalidateFooter],
  },
}
