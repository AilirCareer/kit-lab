import { Field } from 'payload'

export const searchFields: Field[] = [
  {
    name: 'slug',
    label: 'الرابط المختصر',
    type: 'text',
    index: true,
    admin: {
      readOnly: true,
    },
  },
  {
    name: 'plainTextContent',
    label: 'النص المستخرج للبحث',
    type: 'textarea',
    index: true,
    admin: {
      readOnly: true,
      description: 'نص مستخرج تلقائياً من محتوى المادة لدعم البحث النصي السريع.',
    },
  },
  {
    name: 'publishedAt',
    label: 'تاريخ النشر',
    type: 'date',
    index: true,
    admin: {
      readOnly: true,
    },
  },
  {
    name: 'collectionType',
    label: 'نوع المصدر',
    type: 'text',
    index: true,
    admin: {
      readOnly: true,
      description: 'القسم المصدر (مقالات، كتب، مرئيات، سلاسل مرئية، صوتيات، تغطيات مصورة، تدوينات، صفحات).',
    },
  },
  {
    name: 'meta',
    label: 'بيانات البحث والمشاركة',
    type: 'group',
    index: true,
    admin: {
      readOnly: true,
    },
    fields: [
      {
        type: 'text',
        name: 'title',
        label: 'العنوان',
      },
      {
        type: 'text',
        name: 'description',
        label: 'الوصف',
      },
      {
        name: 'image',
        label: 'الصورة',
        type: 'upload',
        relationTo: 'media',
        admin: {
          components: {
            Field: '@/core/admin/MediaLibrary/MediaPickerField',
          },
        },
      },
    ],
  },
  {
    label: 'التصنيفات المرتبطة',
    name: 'categories',
    type: 'array',
    admin: {
      readOnly: true,
    },
    fields: [
      {
        name: 'relationTo',
        label: 'القسم',
        type: 'text',
      },
      {
        name: 'categoryID',
        label: 'معرّف التصنيف',
        type: 'text',
      },
      {
        name: 'title',
        label: 'اسم التصنيف',
        type: 'text',
      },
    ],
  },
]
