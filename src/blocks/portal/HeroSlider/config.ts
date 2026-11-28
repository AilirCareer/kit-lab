import type { Block } from 'payload'
import { postSortField } from '../shared/sortOptions'

export const HeroSlider: Block = {
  slug: 'heroSlider',
  interfaceName: 'HeroSliderBlock',
  labels: {
    singular: 'سلايدر الواجهة الرئيسي',
    plural: 'سلايدر الواجهة الرئيسي',
  },
  fields: [
    {
      name: 'style',
      type: 'select',
      label: 'نمط عرض السلايدر',
      defaultValue: 'heroOverlay',
      required: true,
      options: [
        { label: 'بانر وسطي متراكب', value: 'heroOverlay' },
        { label: 'بانر زاوية جانبية', value: 'heroCorner' },
      ],
    },
    {
      name: 'showCategories',
      type: 'checkbox',
      label: 'إظهار شارة التصنيف',
      defaultValue: true,
    },
    {
      type: 'collapsible',
      label: 'مصدر المحتوى والفلاتر',
      admin: { initCollapsed: false },
      fields: [
        {
          name: 'populateBy',
          label: 'طريقة جلب المحتوى',
          type: 'select',
          defaultValue: 'collection',
          options: [
            { label: 'تلقائياً حسب التصنيفات', value: 'collection' },
            { label: 'اختيار مقالات محددة يدوياً', value: 'selection' },
          ],
        },
        {
          name: 'categories',
          type: 'relationship',
          relationTo: 'categories',
          hasMany: true,
          label: 'تصفية حسب التصنيفات',
          admin: {
            condition: (_, siblingData) => siblingData?.populateBy === 'collection',
          },
        },
        {
          name: 'selectedDocs',
          type: 'relationship',
          relationTo: 'posts',
          hasMany: true,
          label: 'المقالات المختارة',
          admin: {
            condition: (_, siblingData) => siblingData?.populateBy === 'selection',
          },
        },
        {
          name: 'limit',
          type: 'number',
          label: 'الحد الأقصى للعناصر',
          defaultValue: 6,
          min: 1,
          max: 12,
          admin: {
            condition: (_, siblingData) => siblingData?.populateBy === 'collection',
          },
        },
        postSortField((_, siblingData) => siblingData?.populateBy === 'collection'),
      ],
    },
  ],
}
