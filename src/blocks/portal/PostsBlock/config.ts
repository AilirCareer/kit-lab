import type { Block } from 'payload'
import { postSortField } from '../shared/sortOptions'

export const PostsBlock: Block = {
  slug: 'postsBlock',
  interfaceName: 'PostsBlock',
  labels: {
    singular: 'قسم عرض المقالات والأخبار',
    plural: 'أقسام عرض المقالات والأخبار',
  },
  fields: [
    {
      name: 'style',
      type: 'select',
      label: 'نمط التصميم والتخطيط',
      defaultValue: 'modernGrid',
      required: true,
      options: [
        { label: 'شبكة أخبار البوابة (3 أعمدة)', value: 'portalNewsGrid' },
        { label: 'النمط 1: شبكة بطاقات عصرية', value: 'modernGrid' },
        { label: 'النمط 2: تخطيط المجلة التحريرية', value: 'magazineBento' },
        { label: 'النمط 3: شريط بطاقات أفقي متتابع', value: 'horizontalStream' },
        { label: 'النمط 4: مقال رئيسي مع مصفوفة بطاقات', value: 'heroMatrix' },
        { label: 'النمط 5: شبكة تفاعلية مع تصفية مباشرة', value: 'filterableMasonry' },
        { label: 'النمط 6: خط زمني تحريري متسلسل', value: 'timelineStream' },
        { label: 'النمط 7: شبكة زجاجية داكنة', value: 'darkGlassGrid' },
      ],
    },
    {
      name: 'columns',
      type: 'select',
      label: 'عدد أعمدة الشبكة',
      defaultValue: '3',
      options: [
        { label: 'عمودان (2)', value: '2' },
        { label: '3 أعمدة', value: '3' },
        { label: '4 أعمدة', value: '4' },
      ],
      admin: {
        condition: (_, siblingData) =>
          ['modernGrid', 'filterableMasonry', 'darkGlassGrid'].includes(siblingData?.style),
      },
    },

    {
      type: 'collapsible',
      label: 'إعدادات عنوان وترويسة القسم',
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
          admin: {
            description: 'نص قصير يظهر كشارة صغيرة أعلى العنوان الرئيسي',
            condition: (_, siblingData) => siblingData?.showHeader !== false,
          },
        },
        {
          name: 'title',
          type: 'text',
          label: 'العنوان الرئيسي للقسم',
          defaultValue: 'أحدث المقالات والأخبار',
          admin: {
            condition: (_, siblingData) => siblingData?.showHeader !== false,
          },
        },
        {
          name: 'subtitle',
          type: 'text',
          label: 'العنوان الفرعي / الوصف',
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
              label: 'نص رابط (عرض الكل) في الترويسة',
            },
            {
              name: 'headerLinkUrl',
              type: 'text',
              label: 'مسار رابط الترويسة',
            },
          ],
        },
      ],
    },

    {
      type: 'collapsible',
      label: 'إعدادات عرض البطاقات والتفاصيل',
      admin: { initCollapsed: false },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'showCategories',
              type: 'checkbox',
              label: 'إظهار شارات التصنيف',
              defaultValue: true,
            },
            {
              name: 'showAuthor',
              type: 'checkbox',
              label: 'إظهار اسم الكاتب',
              defaultValue: true,
            },
            {
              name: 'showDate',
              type: 'checkbox',
              label: 'إظهار تاريخ النشر',
              defaultValue: true,
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'showExcerpt',
              type: 'checkbox',
              label: 'إظهار المقتطف النصي',
              defaultValue: true,
            },
            {
              name: 'showReadTime',
              type: 'checkbox',
              label: 'إظهار مدة القراءة المقدرة',
              defaultValue: true,
            },
            {
              name: 'showReadCta',
              type: 'checkbox',
              label: 'إظهار زر اقرأ المزيد',
              defaultValue: true,
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'excerptLines',
              type: 'select',
              label: 'عدد أسطر المقتطف',
              defaultValue: '2',
              options: [
                { label: 'سطر واحد', value: '1' },
                { label: 'سطران', value: '2' },
                { label: '3 أسطر', value: '3' },
              ],
              admin: {
                condition: (_, siblingData) => siblingData?.showExcerpt !== false,
              },
            },
            {
              name: 'dateStyle',
              type: 'select',
              label: 'صيغة عرض التاريخ',
              defaultValue: 'long',
              options: [
                { label: 'صيغة كاملة (مثال: ٧ أغسطس ٢٠٢٦)', value: 'long' },
                { label: 'صيغة رقمية مختصرة (مثال: ٧‏/٨‏/٢٠٢٦)', value: 'short' },
              ],
              admin: {
                condition: (_, siblingData) => siblingData?.showDate !== false,
              },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'ctaLabel',
              type: 'text',
              label: 'نص زر القراءة',
              defaultValue: 'اقرأ المزيد',
              admin: {
                condition: (_, siblingData) => siblingData?.showReadCta !== false,
              },
            },
            {
              name: 'fallbackAuthor',
              type: 'text',
              label: 'اسم الكاتب الافتراضي',
              defaultValue: 'فريق التحرير',
              admin: {
                condition: (_, siblingData) => siblingData?.showAuthor !== false,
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
      label: 'مصدر المحتوى والفلاتر',
      admin: { initCollapsed: false },
      fields: [
        {
          name: 'populateBy',
          label: 'طريقة جلب المقالات',
          type: 'select',
          defaultValue: 'all',
          options: [
            { label: 'جميع المقالات (الأحدث)', value: 'all' },
            { label: 'تلقائياً حسب التصنيف الحالي (لصفحات الأقسام)', value: 'currentCategory' },
            { label: 'تصفية حسب تصنيفات محددة', value: 'categories' },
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
          label: 'عدد المقالات في الصفحة / الحد الأقصى',
          defaultValue: 9,
          min: 1,
          max: 24,
          admin: {
            condition: (_, siblingData) => siblingData?.populateBy !== 'selection',
          },
        },
        postSortField(),
      ],
    },
  ],
}
