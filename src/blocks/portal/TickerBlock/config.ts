import type { Block } from 'payload'

export const TickerBlock: Block = {
  slug: 'tickerBlock',
  interfaceName: 'TickerBlock',
  labels: {
    singular: 'شريط الأخبار العاجلة',
    plural: 'أشرطة الأخبار العاجلة',
  },
  fields: [
    {
      name: 'badgeText',
      type: 'text',
      label: 'نص الشارة',
      defaultValue: 'عاجل',
    },
    {
      name: 'autoFetchLatest',
      type: 'checkbox',
      label: 'جلب أحدث الأخبار تلقائياً',
      defaultValue: true,
    },
    {
      name: 'items',
      type: 'array',
      label: 'عناصر يدوية للشريط',
      admin: {
        condition: (_, siblingData) => !siblingData?.autoFetchLatest,
      },
      fields: [
        {
          name: 'text',
          type: 'text',
          label: 'نص الخبر',
          required: true,
        },
        {
          name: 'url',
          type: 'text',
          label: 'الرابط',
        },
        {
          name: 'time',
          type: 'text',
          label: 'التوقيت',
        },
      ],
    },
    {
      name: 'showAudioBrief',
      type: 'checkbox',
      label: 'إظهار زر الإيجاز الصوتي',
      defaultValue: true,
    },
  ],
}
