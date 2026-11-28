'use client'

import React from 'react'
import { ContentStatsFilter } from '@/core/admin/ContentStatsFilter'

export const GalleriesStatsFilter: React.FC = () => (
  <ContentStatsFilter
    collectionSlug="galleries"
    allLabel="جميع التغطيات المصورة"
    publishedLabel="التغطيات المنشورة"
    draftLabel="مسودات قيد المراجعة"
    linkedLabel="مرتبطة بملف"
  />
)

export default GalleriesStatsFilter
