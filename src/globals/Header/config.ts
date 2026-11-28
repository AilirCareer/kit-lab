import type { GlobalConfig } from 'payload'

import { siteConfig } from '@/config/site.config'
import { isAdminOrEditor } from '@/core/access/isAdminOrEditor'
import { tLabel } from '@/core/i18n'
import { revalidateHeader } from './hooks/revalidateHeader'
import {
  filterManualSubcategories,
  normalizeHeaderNavigation,
  validateCategoryTarget,
  validateCustomURL,
  validateManualSubcategories,
  validatePageTarget,
} from './navigationAdmin'

export const Header: GlobalConfig = {
  slug: 'header',
  label: tLabel('Header & Navigation', 'الترويسة والقائمة الرئيسية'),
  admin: {
    group: tLabel('Site & Navigation', 'إعدادات الموقع والتنقل'),
  },
  access: {
    read: () => true,
    update: isAdminOrEditor,
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: tLabel('Branding & Identity', 'الشعار والهوية البصرية'),
          fields: [
            {
              name: 'logo',
              type: 'upload',
              relationTo: 'media',
              label: tLabel('Logo Image', 'صورة الشعار الرئيسي'),
              admin: {
                components: {
                  Field: '@/core/admin/MediaLibrary/MediaPickerField',
                },
              },
            },
            {
              name: 'logoTitle',
              type: 'text',
              label: tLabel('Brand Title', 'العنوان الرئيسي بجانب الشعار'),
              defaultValue: siteConfig.identity.name,
            },
            {
              name: 'logoSubtitle',
              type: 'text',
              label: tLabel('Brand Subtitle', 'العنوان الفرعي الإضافي'),
              defaultValue: siteConfig.identity.tagline,
            },
            {
              name: 'showDate',
              type: 'checkbox',
              label: tLabel('Show Current Date in Top Bar', 'إظهار التاريخ في الشريط العلوي'),
              defaultValue: true,
            },
          ],
        },
        {
          label: 'مواقع التواصل والشريط العلوي',
          fields: [
            {
              name: 'socialLinks',
              type: 'array',
              label: 'روابط مواقع التواصل الاجتماعي',
              labels: {
                singular: 'حساب تواصل',
                plural: 'حسابات التواصل',
              },
              admin: {
                initCollapsed: false,
                description:
                  'الروابط المضافة هنا تظهر تلقائياً في الشريط العلوي، القائمة الجانبية للشاشات الصغيرة، والتذييل أسفل الموقع.',
              },
              fields: [
                {
                  name: 'platform',
                  type: 'select',
                  required: true,
                  label: 'المنصة',
                  options: [
                    { label: 'تيليجرام', value: 'telegram' },
                    { label: 'يوتيوب', value: 'youtube' },
                    { label: 'منصة إكس (تويتر)', value: 'twitter' },
                    { label: 'فيسبوك', value: 'facebook' },
                    { label: 'إنستغرام', value: 'instagram' },
                    { label: 'واتساب', value: 'whatsapp' },
                    { label: 'تيك توك', value: 'tiktok' },
                    { label: 'ساوند كلاود', value: 'soundcloud' },
                    { label: 'لينكد إن', value: 'linkedin' },
                  ],
                },
                {
                  name: 'url',
                  type: 'text',
                  required: true,
                  label: 'الرابط الكامل للحساب',
                },
              ],
            },
            {
              name: 'showTopBar',
              type: 'checkbox',
              label: 'إظهار الشريط العلوي (حسابات التواصل والبحث)',
              defaultValue: true,
            },
            {
              name: 'showSearch',
              type: 'checkbox',
              label: 'إظهار شريط البحث في الترويسة',
              defaultValue: true,
              admin: {
                condition: (_, siblingData) => Boolean(siblingData?.showTopBar !== false),
              },
            },
            {
              name: 'searchPlaceholder',
              type: 'text',
              label: 'النص الإرشادي لحقل البحث',
              defaultValue: 'بحث عن ...',
              admin: {
                condition: (_, siblingData) => Boolean(siblingData?.showSearch),
              },
            },
            {
              name: 'showThemeToggle',
              type: 'checkbox',
              label: 'إظهار زر تبديل الوضع النهاري / الليلي',
              defaultValue: true,
              admin: {
                condition: (_, siblingData) => Boolean(siblingData?.showTopBar !== false),
              },
            },
          ],
        },
        {
          label: 'القائمة والتنقل',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'showHomeTab',
                  type: 'checkbox',
                  label: 'إظهار رابط البداية في القائمة',
                  defaultValue: true,
                  admin: {
                    width: '50%',
                  },
                },
                {
                  name: 'homeLabel',
                  type: 'text',
                  label: 'تسمية رابط البداية',
                  defaultValue: 'البداية',
                  admin: {
                    width: '50%',
                    condition: (_, siblingData) => Boolean(siblingData?.showHomeTab !== false),
                  },
                },
              ],
            },
            {
              name: 'stickyNav',
              type: 'checkbox',
              label: 'تثبيت شريط التنقل أثناء التمرير',
              defaultValue: true,
            },
            {
              name: 'navItems',
              type: 'array',
              label: 'عناصر القائمة الرئيسية',
              labels: {
                singular: 'عنصر قائمة',
                plural: 'عناصر القائمة',
              },
              admin: {
                initCollapsed: true,
                description: 'اسحب لإعادة الترتيب. الترتيب من اليمين إلى اليسار في الموقع.',
                components: {
                  RowLabel: '@/globals/Header/RowLabel#MenuItemRowLabel',
                },
              },
              maxRows: 12,
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'type',
                      type: 'select',
                      label: 'نوع العنصر',
                      defaultValue: 'category',
                      options: [
                        { label: '📁 تصنيف', value: 'category' },
                        { label: '📄 صفحة ثابتة', value: 'page' },
                        { label: '🔗 رابط مخصص', value: 'custom' },
                      ],
                      required: true,
                      admin: {
                        width: '50%',
                      },
                    },
                    {
                      name: 'label',
                      type: 'text',
                      label: 'تسمية الرابط / العنوان المخصص',
                      admin: {
                        width: '50%',
                        description:
                          'اختياري للتصنيفات والصفحات (سيتم استخدام الاسم الأصلي إن تُرِك فارغاً).',
                      },
                    },
                  ],
                },
                {
                  name: 'category',
                  type: 'relationship',
                  relationTo: 'categories',
                  label: 'اختر التصنيف الرئيسي',
                  validate: validateCategoryTarget,
                  admin: {
                    allowCreate: false,
                    condition: (_, siblingData) => siblingData?.type === 'category',
                    description:
                      'ابحث بالاسم أو وسّع التصنيف الرئيسي لرؤية الأبناء واختياره بنقرة واحدة.',
                    components: {
                      Field: '@/core/admin/CategoryTreeField',
                    },
                  },
                },
                {
                  name: 'subcategoriesMode',
                  type: 'select',
                  label: 'القوائم الفرعية للتصنيف',
                  defaultValue: 'auto',
                  options: [
                    {
                      label: 'جلب التصنيفات الفرعية تلقائياً',
                      value: 'auto',
                    },
                    {
                      label: 'تحديد تصنيفات فرعية يدوياً',
                      value: 'manual',
                    },
                    { label: 'بدون قائمة فرعية منسدلة', value: 'none' },
                  ],
                  admin: {
                    condition: (_, siblingData) => siblingData?.type === 'category',
                  },
                },
                {
                  name: 'manualSubcategories',
                  type: 'relationship',
                  relationTo: 'categories',
                  hasMany: true,
                  label: 'اختر التصنيفات الفرعية ورتبها',
                  validate: validateManualSubcategories,
                  admin: {
                    allowCreate: false,
                    condition: (_, siblingData) =>
                      siblingData?.type === 'category' &&
                      siblingData?.subcategoriesMode === 'manual',
                    description:
                      'حدّد التصنيفات الفرعية بالترتيب الذي تريد ظهوره في القائمة المنسدلة.',
                    custom: {
                      childrenOfSibling: true,
                    },
                    components: {
                      Field: '@/core/admin/CategoryTreeField',
                    },
                  },
                },
                {
                  name: 'page',
                  type: 'relationship',
                  relationTo: 'pages',
                  label: 'اختر الصفحة',
                  validate: validatePageTarget,
                  admin: {
                    condition: (_, siblingData) => siblingData?.type === 'page',
                  },
                },
                {
                  name: 'customUrl',
                  type: 'text',
                  label: 'الرابط المخصص',
                  validate: validateCustomURL,
                  admin: {
                    condition: (_, siblingData) => siblingData?.type === 'custom',
                  },
                },
                {
                  name: 'newTab',
                  type: 'checkbox',
                  label: 'فتح في علامة تبويب جديدة',
                  defaultValue: false,
                },
                {
                  name: 'subItems',
                  type: 'array',
                  label: 'عناصر منسدلة إضافية مخصصة',
                  labels: {
                    singular: 'عنصر فرعي',
                    plural: 'عناصر فرعية',
                  },
                  admin: {
                    initCollapsed: true,
                    condition: (_, siblingData) =>
                      siblingData?.type !== 'category' ||
                      siblingData?.subcategoriesMode === 'manual',
                    description: 'عناصر إضافية اختيارية تظهر بعد التصنيفات الفرعية المحددة يدوياً.',
                    components: {
                      RowLabel: '@/globals/Header/RowLabel#SubItemRowLabel',
                    },
                  },
                  fields: [
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'type',
                          type: 'select',
                          label: 'نوع العنصر الفرعي',
                          defaultValue: 'category',
                          options: [
                            { label: '📁 تصنيف', value: 'category' },
                            { label: '📄 صفحة ثابتة', value: 'page' },
                            { label: '🔗 رابط مخصص', value: 'custom' },
                          ],
                          required: true,
                          admin: {
                            width: '50%',
                          },
                        },
                        {
                          name: 'label',
                          type: 'text',
                          label: 'تسمية العنصر الفرعي',
                          admin: {
                            width: '50%',
                            description: 'اختياري للتصنيفات والصفحات.',
                          },
                        },
                      ],
                    },
                    {
                      name: 'category',
                      type: 'relationship',
                      relationTo: 'categories',
                      label: 'اختر التصنيف',
                      validate: validateCategoryTarget,
                      admin: {
                        allowCreate: false,
                        condition: (_, siblingData) => siblingData?.type === 'category',
                        components: {
                          Field: '@/core/admin/CategoryTreeField',
                        },
                      },
                    },
                    {
                      name: 'page',
                      type: 'relationship',
                      relationTo: 'pages',
                      label: 'اختر الصفحة',
                      validate: validatePageTarget,
                      admin: {
                        condition: (_, siblingData) => siblingData?.type === 'page',
                      },
                    },
                    {
                      name: 'customUrl',
                      type: 'text',
                      label: 'الرابط',
                      validate: validateCustomURL,
                      admin: {
                        condition: (_, siblingData) => siblingData?.type === 'custom',
                      },
                    },
                    {
                      name: 'newTab',
                      type: 'checkbox',
                      label: 'فتح في تبويب جديد',
                      defaultValue: false,
                    },
                  ],
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'إعدادات التوافق القديمة',
              admin: {
                initCollapsed: true,
              },
              fields: [
                {
                  name: 'displayCategories',
                  type: 'checkbox',
                  label: 'إظهار قائمة التصنيفات القديمة الاحتياطية',
                  defaultValue: false,
                  admin: {
                    description:
                      'خيار للتوافق مع الإعدادات القديمة فقط. لا يُستخدم عند وجود عناصر في القائمة الرئيسية.',
                  },
                },
                {
                  name: 'categories',
                  type: 'relationship',
                  relationTo: 'categories',
                  hasMany: true,
                  label: 'قائمة التصنيفات القديمة',
                  admin: {
                    allowCreate: false,
                    condition: (_, siblingData) => Boolean(siblingData?.displayCategories),
                    components: {
                      Field: '@/core/admin/CategoryTreeField',
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
  hooks: {
    beforeValidate: [normalizeHeaderNavigation],
    beforeChange: [filterManualSubcategories],
    afterChange: [revalidateHeader],
  },
}
