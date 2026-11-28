import type { Block } from 'payload'
import { bookSortField } from '../../../../blocks/portal/shared/sortOptions'

export const BooksBlock: Block = {
  slug: 'booksBlock',
  interfaceName: 'BooksBlock',
  labels: {
    singular: 'قسم مكتبة الكتب والإصدارات',
    plural: 'أقسام مكتبة الكتب والإصدارات',
  },
  fields: [
    {
      name: 'style',
      type: 'select',
      label: 'نمط عرض المكتبة',
      defaultValue: 'woodenShelf',
      required: true,
      options: [
        { label: 'النمط 1: رفوف خشبية وزجاجية ثلاثية الأبعاد', value: 'woodenShelf' },
        { label: 'النمط 2: شبكة المكتبة الرقمية العصرية', value: 'digitalGrid' },
        { label: 'النمط 3: صفوف تحريرية متتالية للكتب', value: 'rowStream' },
        { label: 'النمط 4: استعراض كتاب مميز بارز', value: 'spotlightShowcase' },
        { label: 'النمط 5: فهرس تفاعلي مع بحث وتصفية مباشرة', value: 'interactiveCatalog' },
        { label: 'النمط 6: خزانة زجاجية داكنة', value: 'darkVault' },
      ],
    },
    {
      name: 'shelfTheme',
      type: 'select',
      label: 'خامة ولون الرف (لنمط الرفوف)',
      defaultValue: 'oakWood',
      options: [
        { label: 'خشب البلوط الكلاسيكي', value: 'oakWood' },
        { label: 'خشب الجوز الداكن', value: 'darkWalnut' },
        { label: 'رف زجاجي ومعدني حديث', value: 'glassmorphic' },
        { label: 'رف حجري عصري داكن', value: 'minimalSlate' },
      ],
      admin: {
        condition: (_, siblingData) => siblingData?.style === 'woodenShelf',
      },
    },
    {
      name: 'columns',
      type: 'select',
      label: 'عدد الكتب في الصف الواحد',
      defaultValue: '4',
      options: [
        { label: '3 كتب في الصف', value: '3' },
        { label: '4 كتب في الصف', value: '4' },
        { label: '5 كتب في الصف', value: '5' },
        { label: '6 كتب في الصف', value: '6' },
      ],
      admin: {
        condition: (_, siblingData) =>
          ['woodenShelf', 'digitalGrid', 'interactiveCatalog', 'darkVault'].includes(
            siblingData?.style,
          ),
      },
    },

    {
      type: 'collapsible',
      label: 'إعدادات ترويسة وعنوان القسم',
      admin: { initCollapsed: false },
      fields: [
        {
          name: 'showHeader',
          type: 'checkbox',
          label: 'إظهار ترويسة القسم',
          defaultValue: true,
        },
        {
          name: 'eyebrow',
          type: 'text',
          label: 'شارة تمهيدية فوق العنوان',
          defaultValue: 'المكتبة الرقمية',
          admin: {
            condition: (_, siblingData) => siblingData?.showHeader !== false,
          },
        },
        {
          name: 'title',
          type: 'text',
          label: 'العنوان الرئيسي',
          defaultValue: 'مكتبة الكتب والتحليلات الأدبية',
          admin: {
            condition: (_, siblingData) => siblingData?.showHeader !== false,
          },
        },
        {
          name: 'subtitle',
          type: 'text',
          label: 'العنوان الفرعي / الوصف',
          defaultValue: 'تصفح وحمل أحدث الكتب والمراجع القيمة مجاناً بصيغة PDF',
          admin: {
            condition: (_, siblingData) => siblingData?.showHeader !== false,
          },
        },
        {
          type: 'row',
          admin: {
            condition: (_, siblingData) => siblingData?.showHeader !== false,
          },
          fields: [
            {
              name: 'titleAlign',
              type: 'select',
              label: 'محاذاة العنوان',
              defaultValue: 'start',
              options: [
                { label: 'بداية السطر (يمين)', value: 'start' },
                { label: 'توسيط', value: 'center' },
              ],
            },
            {
              name: 'titleSize',
              type: 'select',
              label: 'حجم العنوان',
              defaultValue: 'lg',
              options: [
                { label: 'صغير', value: 'sm' },
                { label: 'متوسط', value: 'md' },
                { label: 'كبير', value: 'lg' },
              ],
            },
          ],
        },
        {
          type: 'row',
          admin: {
            condition: (_, siblingData) => siblingData?.showHeader !== false,
          },
          fields: [
            {
              name: 'headerLinkLabel',
              type: 'text',
              label: 'نص زر استعراض المكتبة',
              defaultValue: 'استكشف كل الكتب',
            },
            {
              name: 'headerLinkUrl',
              type: 'text',
              label: 'مسار رابط المكتبة',
              defaultValue: '/books',
            },
          ],
        },
      ],
    },

    {
      type: 'collapsible',
      label: 'إعدادات عرض بيانات الكتاب',
      admin: { initCollapsed: false },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'showCoverImage',
              type: 'checkbox',
              label: 'إظهار صورة غلاف الكتاب',
              defaultValue: true,
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'showDescription',
              type: 'checkbox',
              label: 'إظهار نبذة الكتاب',
              defaultValue: true,
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'showDownloadCta',
              type: 'checkbox',
              label: 'إظهار زر القراءة / التحميل',
              defaultValue: true,
            },
            {
              name: 'downloadCtaLabel',
              type: 'text',
              label: 'نص زر التحميل',
              defaultValue: 'تحميل الكتاب (PDF)',
              admin: {
                condition: (_, siblingData) => siblingData?.showDownloadCta !== false,
              },
            },
          ],
        },
      ],
    },

    {
      type: 'collapsible',
      label: 'تعدد الصفحات والتنقل',
      admin: { initCollapsed: false },
      fields: [
        {
          name: 'enablePagination',
          type: 'checkbox',
          label: 'تفعيل تعدد الصفحات',
          defaultValue: true,
        },
        {
          name: 'paginationType',
          type: 'select',
          label: 'نمط تعدد الصفحات',
          defaultValue: 'loadMore',
          options: [
            { label: 'زر تفاعلي (عرض المزيد)', value: 'loadMore' },
            { label: 'أرقام صفحات متتالية', value: 'pageNumbers' },
            { label: 'عدد ثابت بدون ترقيم صفحات', value: 'none' },
          ],
          admin: {
            condition: (_, siblingData) => siblingData?.enablePagination !== false,
          },
        },
      ],
    },

    {
      type: 'collapsible',
      label: 'مصدر الكتب والفلاتر',
      admin: { initCollapsed: false },
      fields: [
        {
          name: 'populateBy',
          label: 'طريقة جلب الكتب',
          type: 'select',
          defaultValue: 'all',
          options: [
            { label: 'جميع الكتب (حسب الترتيب)', value: 'all' },
            { label: 'تصفية حسب تصنيفات المكتبة', value: 'categories' },
            { label: 'اختيار كتب محددة يدوياً', value: 'selection' },
          ],
        },
        {
          name: 'libraryCategories',
          type: 'relationship',
          relationTo: 'libraryCategories',
          hasMany: true,
          label: 'تصفية حسب تصنيفات المكتبة',
          admin: {
            condition: (_, siblingData) => siblingData?.populateBy === 'categories',
          },
        },
        {
          name: 'selectedDocs',
          type: 'relationship',
          relationTo: 'books',
          hasMany: true,
          label: 'الكتب المختارة',
          admin: {
            condition: (_, siblingData) => siblingData?.populateBy === 'selection',
          },
        },
        {
          name: 'limit',
          type: 'number',
          label: 'عدد الكتب في الصفحة / الحد الأقصى',
          defaultValue: 8,
          min: 1,
          max: 24,
          admin: {
            condition: (_, siblingData) => siblingData?.populateBy !== 'selection',
          },
        },
        bookSortField(),
      ],
    },
  ],
}
