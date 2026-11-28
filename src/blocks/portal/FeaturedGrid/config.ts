import type { Block } from 'payload'
import { postSortField } from '../shared/sortOptions'

export const FeaturedGrid: Block = {
  slug: 'featuredGrid',
  interfaceName: 'FeaturedGridBlock',
  labels: {
    singular: 'شبكة الموضوعات البارزة',
    plural: 'شبكات الموضوعات البارزة',
  },
  fields: [
    {
      name: 'style',
      type: 'select',
      label: 'نمط التخطيط البصري',
      defaultValue: 'leadAside',
      required: true,
      options: [
        {
          label: 'بوابة الكلمات والمشاركات (مقال رئيسي + شبكة)',
          value: 'portalSpeeches',
        },
        {
          label: 'مقال رئيسي مع قائمة جانبية (مجلة كلاسيكية)',
          value: 'leadAside',
        },
        {
          label: 'شبكة بطاقات غير متماثلة (فسيفساء)',
          value: 'bentoMosaic',
        },
        {
          label: 'غلاف عريض مع صف بطاقات سفلي',
          value: 'coverStack',
        },
        {
          label: 'تقسيم تحريري بأعمدة مرقمة',
          value: 'editorialSplit',
        },
        {
          label: 'تركيز وسطي مع شريطين جانبيين',
          value: 'spotlightRail',
        },
      ],
    },
    {
      name: 'title',
      type: 'text',
      label: 'عنوان القسم',
      defaultValue: 'الكلمات و المشاركات',
    },
    {
      name: 'subtitle',
      type: 'text',
      label: 'العنوان الفرعي',
    },
    {
      name: 'populateBy',
      label: 'طريقة جلب المحتوى',
      type: 'select',
      defaultValue: 'collection',
      options: [
        {
          label: 'تلقائياً حسب التصنيفات',
          value: 'collection',
        },
        {
          label: 'اختيار مقالات محددة يدوياً',
          value: 'selection',
        },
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
      defaultValue: 5,
      min: 1,
      max: 24,
      admin: {
        condition: (_, siblingData) => siblingData?.populateBy === 'collection',
      },
    },
    postSortField((_, siblingData) => siblingData?.populateBy === 'collection'),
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
      ],
    },
  ],
}
