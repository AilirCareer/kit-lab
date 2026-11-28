import type { Block } from 'payload'

export const MediaBlock: Block = {
  slug: 'mediaBlock',
  interfaceName: 'MediaBlock',
  labels: {
    singular: 'صورة أو وسائط مضمنة',
    plural: 'صور ووسائط مضمنة',
  },
  fields: [
    {
      name: 'media',
      label: 'ملف الوسائط',
      type: 'upload',
      relationTo: 'media',
      required: true,
      admin: {
        components: {
          Field: '@/core/admin/MediaLibrary/MediaPickerField',
        },
      },
    },
  ],
}
