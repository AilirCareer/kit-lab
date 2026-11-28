'use client'

import React from 'react'
import { ContentStatsFilter } from '@/core/admin/ContentStatsFilter'

export const AudioStatsFilter: React.FC = () => (
  <ContentStatsFilter
    collectionSlug="audio"
    allLabel="جميع الصوتيات"
    publishedLabel="الصوتيات المنشورة"
    draftLabel="مسودات قيد المراجعة"
    linkedLabel="مرتبطة بملف"
  />
)

export default AudioStatsFilter
