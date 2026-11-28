import type { Block } from 'payload'
import { postSortField } from '../shared/sortOptions'

export const PostSlider: Block = {
  slug: 'postSlider',
  interfaceName: 'PostSliderBlock',
  labels: {
    singular: 'شريط المقالات المتحرك (سلايدر)',
    plural: 'أشرطة المقالات المتحركة',
  },
  fields: [
    {
      name: 'style',
      type: 'select',
      label: 'نمط السلايدر',
      defaultValue: 'carousel',
      required: true,
      options: [
        { label: 'بطاقات دوّارة كلاسيكية', value: 'carousel' },
        { label: 'مسار بطاقات مرتفعة', value: 'cardsGridSlider' },
        { label: 'بطاقات زجاجية متراكبة', value: 'glassmorphicDeck' },
        { label: 'قائمة تحريرية مرقمة', value: 'minimalList' },
        { label: 'شريط مجلة متتابع', value: 'magazinePeek' },
        { label: 'استعراض أغلفة بارزة', value: 'coverFlow' },
      ],
    },

    {
      type: 'collapsible',
      label: 'ترويسة وعنوان القسم',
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
            description: 'تسمية قصيرة أعلى العنوان الرئيسي',
            condition: (_, siblingData) => siblingData?.showHeader !== false,
          },
        },
        {
          name: 'title',
          type: 'text',
          label: 'العنوان الرئيسي',
          defaultValue: 'قصص مميزة',
          admin: {
            condition: (_, siblingData) => siblingData?.showHeader !== false,
          },
        },
        {
          name: 'subtitle',
          type: 'text',
          label: 'العنوان الفرعي',
          defaultValue: 'أحدث المقالات والتحليلات من فريق التحرير',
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
              label: 'نص رابط الترويسة',
              admin: { description: 'زر اختياري بجانب العنوان (مثال: عرض الكل)' },
            },
            {
              name: 'headerLinkUrl',
              type: 'text',
              label: 'مسار رابط الترويسة',
              admin: { description: 'مثال: /posts أو مسار التصنيف' },
            },
          ],
        },
        {
          name: 'showNavControls',
          type: 'checkbox',
          label: 'إظهار أزرار التنقل (السابق / التالي)',
          defaultValue: true,
          admin: {
            condition: (_, siblingData) => siblingData?.showHeader !== false,
          },
        },
      ],
    },

    {
      type: 'collapsible',
      label: 'إعدادات عرض البطاقات',
      admin: { initCollapsed: false },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'showCategories',
              type: 'checkbox',
              label: 'إظهار التصنيفات',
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
              label: 'إظهار التاريخ',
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
              name: 'showReadCta',
              type: 'checkbox',
              label: 'إظهار زر القراءة',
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
              label: 'صيغة التاريخ',
              defaultValue: 'long',
              options: [
                { label: 'كاملة (٣ أغسطس ٢٠٢٦)', value: 'long' },
                { label: 'مختصرة (٣‏/٨‏/٢٠٢٦)', value: 'short' },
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
              defaultValue: 'اقرأ',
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
      label: 'مصدر المحتوى والفلاتر',
      admin: { initCollapsed: false },
      fields: [
        {
          name: 'populateBy',
          label: 'طريقة جلب المقالات',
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
