import type { Block } from 'payload'

export const VideoSection: Block = {
  slug: 'videoSection',
  interfaceName: 'VideoSectionBlock',
  labels: {
    singular: 'قسم المرئيات والفيديو',
    plural: 'أقسام المرئيات والفيديو',
  },
  fields: [
    {
      name: 'layoutStyle',
      type: 'select',
      label: 'نمط تخطيط الفيديوهات',
      defaultValue: 'featuredCinema',
      required: true,
      options: [
        { label: 'عرض سينمائي (فيديو رئيسي + قائمة جانبية)', value: 'featuredCinema' },
        { label: 'شبكة فيديوهات', value: 'videoGrid' },
        { label: 'شريط فيديوهات أفقي', value: 'horizontalShelf' },
      ],
    },
    {
      name: 'aspectRatio',
      type: 'select',
      label: 'أبعاد إطار الفيديو',
      defaultValue: '16:9',
      options: [
        { label: 'عريض قياسي (16:9)', value: '16:9' },
        { label: 'عمودي / مقاطع قصيرة (9:16)', value: '9:16' },
        { label: 'كلاسيكي (4:3)', value: '4:3' },
      ],
    },
    {
      name: 'enableCategoryFilter',
      type: 'checkbox',
      label: 'تفعيل أزرار التصفية حسب التصنيف',
      defaultValue: true,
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
          label: 'شارة تمهيدية',
          defaultValue: 'فيديو',
          admin: {
            condition: (_, siblingData) => siblingData?.showHeader !== false,
          },
        },
        {
          name: 'title',
          type: 'text',
          label: 'العنوان الرئيسي',
          defaultValue: 'مشاهد مختارة',
          admin: {
            condition: (_, siblingData) => siblingData?.showHeader !== false,
          },
        },
        {
          name: 'subtitle',
          type: 'text',
          label: 'العنوان الفرعي',
          defaultValue: 'أحدث المقاطع والمواد المرئية',
          admin: {
            condition: (_, siblingData) => siblingData?.showHeader !== false,
          },
        },
      ],
    },
    {
      name: 'videos',
      type: 'array',
      label: 'قائمة الفيديوهات',
      minRows: 1,
      labels: {
        singular: 'فيديو',
        plural: 'فيديوهات',
      },
      admin: {
        initCollapsed: true,
      },
      fields: [
        {
          name: 'title',
          type: 'text',
          label: 'عنوان الفيديو',
          required: true,
        },
        {
          name: 'description',
          type: 'textarea',
          label: 'وصف الفيديو',
        },
        {
          name: 'sourceType',
          type: 'select',
          label: 'مصدر الفيديو',
          defaultValue: 'youtube',
          required: true,
          options: [
            { label: 'رابط يوتيوب', value: 'youtube' },
            { label: 'ملف فيديو مرفوع في المكتبة', value: 'upload' },
          ],
        },
        {
          name: 'youtubeUrl',
          type: 'text',
          label: 'رابط يوتيوب',
          admin: {
            description: 'يدعم روابط المشاهدة العادية أو المختصرة أو المقاطع القصيرة',
            condition: (_, siblingData) => siblingData?.sourceType === 'youtube',
          },
        },
        {
          name: 'videoUpload',
          type: 'upload',
          relationTo: 'media',
          label: 'ملف الفيديو',
          admin: {
            condition: (_, siblingData) => siblingData?.sourceType === 'upload',
            custom: {
              pickerFilter: 'video',
            },
            components: {
              Field: '@/core/admin/MediaLibrary/MediaPickerField',
            },
          },
        },
        {
          name: 'thumbnail',
          type: 'upload',
          relationTo: 'media',
          label: 'صورة مصغرة مخصصة',
          admin: {
            description: 'اختياري — صورة غلاف مخصصة للفيديو',
            components: {
              Field: '@/core/admin/MediaLibrary/MediaPickerField',
            },
          },
        },
        {
          type: 'row',
          fields: [
            {
              name: 'duration',
              type: 'text',
              label: 'مدة الفيديو',
              admin: { description: 'مثال: ١٢:٣٠' },
            },
            {
              name: 'categoryBadge',
              type: 'text',
              label: 'شارة التصنيف',
            },
          ],
        },
        {
          name: 'isFeatured',
          type: 'checkbox',
          label: 'فيديو رئيسي مميز (في التخطيط السينمائي)',
          defaultValue: false,
        },
      ],
    },
  ],
}
