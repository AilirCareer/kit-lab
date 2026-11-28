import type { Block } from 'payload'

export const StatsBlock: Block = {
  slug: 'statsBlock',
  interfaceName: 'StatsBlock',
  labels: {
    singular: 'أرقام وإحصائيات المنصة',
    plural: 'أرقام وإحصائيات المنصة',
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      label: 'العنوان الرئيسي',
      defaultValue: 'المنصة بالأرقام',
    },
    {
      name: 'subtitle',
      type: 'text',
      label: 'الوصف الفرعي',
      defaultValue: 'أرقام قياسية ونمو متواصل في خدمة الحقيقة ونشر المعرفة الرصينة',
    },
    {
      name: 'stats',
      type: 'array',
      label: 'الإحصائيات',
      fields: [
        {
          name: 'number',
          type: 'text',
          label: 'الرقم / القيمة',
          required: true,
        },
        {
          name: 'suffix',
          type: 'text',
          label: 'اللاحقة (مثل: + أو ألف أو مليون)',
          defaultValue: '+',
        },
        {
          name: 'label',
          type: 'text',
          label: 'اسم المؤشر',
          required: true,
        },
        {
          name: 'description',
          type: 'text',
          label: 'وصف مختصر',
        },
      ],
    },
  ],
}
