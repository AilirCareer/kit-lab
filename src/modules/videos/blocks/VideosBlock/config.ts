import type { Block } from 'payload'
import { tLabel } from '@/core/i18n'

export const VideosBlock: Block = {
  slug: 'videosBlock',
  interfaceName: 'VideosBlock',
  labels: {
    singular: tLabel('Video Feed', 'قسم فيديو'),
    plural: tLabel('Video Feeds', 'أقسام فيديو'),
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      label: tLabel('Section Title', 'عنوان القسم'),
      defaultValue: tLabel('Videos', 'فيديو'),
      required: true,
    },
    {
      name: 'subtitle',
      type: 'textarea',
      label: tLabel('Subtitle', 'الوصف الفرعي'),
      defaultValue: tLabel('Latest featured videos and recordings', 'أحدث التسجيلات والمحاضرات المرئية'),
    },
    {
      name: 'limit',
      type: 'number',
      label: tLabel('Number of Videos', 'عدد الفيديوهات المعروضة'),
      defaultValue: 3,
    },
  ],
}
