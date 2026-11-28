import type { CollectionConfig } from 'payload'
import { anyone } from '../../../../core/access/anyone'
import { authenticated } from '../../../../core/access/authenticated'
import { isAdminOrEditor } from '../../../../core/access/isAdminOrEditor'

export const LibraryCategories: CollectionConfig = {
  slug: 'libraryCategories',
  labels: {
    singular: 'تصنيف مكتبة',
    plural: 'تصنيفات المكتبة',
  },
  access: {
    create: authenticated,
    delete: isAdminOrEditor,
    read: anyone,
    update: isAdminOrEditor
  },
  admin: {
    group: 'المكتبة والإصدارات',
    useAsTitle: 'title',
    defaultColumns: ['title', 'updatedAt'],
    listSearchableFields: ['title'],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      label: 'عنوان التصنيف (للمكتبة)',
    },
  ],
}
