import type { Block } from 'payload'
import { postSortField } from '../../../../blocks/portal/shared/sortOptions'

export const GalleryBlock: Block = {
  slug: 'galleryBlock',
  interfaceName: 'GalleryBlock',
  labels: {
    singular: 'معرض الصور',
    plural: 'معارض الصور',
  },
  fields: [
    {
      name: 'style',
      type: 'select',
      label: 'نمط عرض المعرض',
      defaultValue: 'masonry',
      required: true,
      options: [
        { label: 'شبكة حرة بأبعاد طبيعية', value: 'masonry' },
        { label: 'شبكة صور منتظمة', value: 'photoGrid' },
        { label: 'شريط سينمائي متحرك', value: 'filmstrip' },
      ],
    },
    {
      type: 'collapsible',
      label: 'ترويسة وعنوان المعرض',
      admin: { initCollapsed: false },
      fields: [
        {
          name: 'showHeader',
          type: 'checkbox',
          label: 'إظهار ترويسة المعرض',
          defaultValue: true,
        },
        {
          name: 'eyebrow',
          type: 'text',
          label: 'شارة تمهيدية',
          defaultValue: 'معرض',
          admin: {
            condition: (_, siblingData) => siblingData?.showHeader !== false,
          },
        },
        {
          name: 'title',
          type: 'text',
          label: 'عنوان المعرض',
          defaultValue: 'معرض الصور',
          admin: {
            condition: (_, siblingData) => siblingData?.showHeader !== false,
          },
        },
        {
          name: 'subtitle',
          type: 'text',
          label: 'العنوان الفرعي',
          defaultValue: 'صور مختارة من التصنيفات',
          admin: {
            condition: (_, siblingData) => siblingData?.showHeader !== false,
          },
        },
      ],
    },
    {
      name: 'orientation',
      type: 'select',
      label: 'اتجاه إطار الصور',
      defaultValue: 'landscape',
      required: true,
      options: [
        { label: 'أفقي عريض', value: 'landscape' },
        { label: 'طولي عمودي (مناسب لصور الهاتف)', value: 'portrait' },
      ],
      admin: {
        description:
          'الإطار الطولي يناسب الصور العمودية دون اقتصاصها، بينما يحافظ نمط الشبكة الحرة على الأبعاد الطبيعية لكل صورة.',
        condition: (_, siblingData) => siblingData?.style !== 'masonry',
      },
    },
    {
      name: 'columns',
      type: 'select',
      label: 'عدد الأعمدة',
      defaultValue: '3',
      options: [
        { label: 'عمودان (2)', value: '2' },
        { label: '3 أعمدة', value: '3' },
        { label: '4 أعمدة', value: '4' },
      ],
      admin: {
        condition: (_, siblingData) => siblingData?.style !== 'filmstrip',
      },
    },
    {
      type: 'collapsible',
      label: 'مصدر الصور والفلاتر',
      admin: { initCollapsed: false },
      fields: [
        {
          name: 'populateBy',
          type: 'select',
          label: 'طريقة جلب الصور',
          defaultValue: 'categories',
          options: [
            { label: 'تصفية حسب التصنيفات', value: 'categories' },
            { label: 'تلقائياً حسب التصنيف الحالي (لصفحات الأقسام)', value: 'currentCategory' },
            { label: 'اختيار مقالات محددة يدوياً', value: 'selection' },
          ],
        },
        {
          name: 'categories',
          type: 'relationship',
          relationTo: 'categories',
          hasMany: true,
          label: 'التصنيفات',
          admin: {
            description: 'اختر تصنيفاً أو أكثر لعرض صور المقالات المندرجة تحته.',
            condition: (_, siblingData) => siblingData?.populateBy === 'categories',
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
          label: 'عدد العناصر في الدفعة / الحد الأقصى',
          defaultValue: 12,
          min: 1,
          max: 48,
          admin: {
            condition: (_, siblingData) => siblingData?.populateBy !== 'selection',
          },
        },
        postSortField(),
        {
          name: 'enablePagination',
          type: 'checkbox',
          label: 'تفعيل زر عرض المزيد',
          defaultValue: true,
          admin: {
            condition: (_, siblingData) => siblingData?.populateBy !== 'selection',
          },
        },
      ],
    },
  ],
}
