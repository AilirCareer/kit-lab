import type { Block } from 'payload'

export const TweetsBlock: Block = {
  slug: 'tweetsBlock',
  interfaceName: 'TweetsBlock',
  labels: {
    singular: 'قسم التدوينات والتغريدات',
    plural: 'أقسام التدوينات والتغريدات',
  },
  fields: [
    {
      name: 'showHeader',
      type: 'checkbox',
      label: 'إظهار رأس القسم',
      defaultValue: true,
    },
    {
      name: 'eyebrow',
      type: 'text',
      label: 'النص التمهيدي',
      defaultValue: 'منصة إكس (Twitter)',
      admin: {
        condition: (_, siblingData) => siblingData?.showHeader !== false,
      },
    },
    {
      name: 'title',
      type: 'text',
      label: 'عنوان القسم',
      defaultValue: 'التدوينات والتغريدات الرسمية',
      admin: {
        condition: (_, siblingData) => siblingData?.showHeader !== false,
      },
    },
    {
      name: 'subtitle',
      type: 'textarea',
      label: 'الوصف الفرعي',
      defaultValue: 'أحدث التدوينات والمشاركات القصيرة',
      admin: {
        condition: (_, siblingData) => siblingData?.showHeader !== false,
      },
    },
    {
      name: 'showProfileHeader',
      type: 'checkbox',
      label: 'إظهار بطاقة تعريف الحساب الرسمي مع الغلاف والصورة الشخصية',
      defaultValue: true,
    },
    {
      name: 'feedStyle',
      type: 'select',
      label: 'نمط العرض والتصفح',
      defaultValue: 'stream',
      options: [
        { label: 'خلاصة تغريدات متدفقة (تجربة X / Twitter الكلاسيكية)', value: 'stream' },
        { label: 'شريط بطاقات أفقي منزلق (Carousel Slider)', value: 'slider' },
      ],
    },
    {
      name: 'limit',
      type: 'number',
      label: 'العدد الأقصى للتدوينات المسترجعة',
      defaultValue: 20,
      min: 4,
      max: 100,
    },
  ],
}
