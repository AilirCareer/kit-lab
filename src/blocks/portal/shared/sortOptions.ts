import type { Field } from 'payload'

export const postSortOptions = [
  { label: 'الأحدث أولاً (حسب تاريخ النشر)', value: '-publishedAt' },
  { label: 'الأقدم أولاً (حسب تاريخ النشر)', value: 'publishedAt' },
  { label: 'العنوان أبجدياً (أ - ي)', value: 'title' },
  { label: 'العنوان عكسياً (ي - أ)', value: '-title' },
  { label: 'تم تحديثه مؤخراً', value: '-updatedAt' },
  { label: 'تاريخ الإنشاء (الأحدث)', value: '-createdAt' },
  { label: 'تاريخ الإنشاء (الأقدم)', value: 'createdAt' },
]

export const bookSortOptions = [
  { label: 'الترتيب اليدوي المخصص', value: 'displayOrder' },
  { label: 'الأحدث إضافة', value: '-createdAt' },
  { label: 'الأقدم إضافة', value: 'createdAt' },
  { label: 'العنوان أبجدياً (أ - ي)', value: 'title' },
  { label: 'العنوان عكسياً (ي - أ)', value: '-title' },
  { label: 'تم تحديثه مؤخراً', value: '-updatedAt' },
]

export const postSortField = (condition?: (data: any, siblingData: any) => boolean): Field => ({
  name: 'sort',
  type: 'select',
  label: 'ترتيب عرض المقالات',
  defaultValue: '-publishedAt',
  options: postSortOptions,
  admin: {
    condition: condition || ((_, siblingData) => siblingData?.populateBy !== 'selection'),
  },
})

export const bookSortField = (condition?: (data: any, siblingData: any) => boolean): Field => ({
  name: 'sort',
  type: 'select',
  label: 'ترتيب عرض الكتب',
  defaultValue: 'displayOrder',
  options: bookSortOptions,
  admin: {
    condition: condition || ((_, siblingData) => siblingData?.populateBy !== 'selection'),
  },
})
