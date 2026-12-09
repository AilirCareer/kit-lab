export const OCCASIONS_OPTIONS = [
  { label: 'شهر رمضان المبارك', value: 'ramadan' },
  { label: 'ليلة القدر المباركة', value: 'laylat_al_qadr' },
  { label: 'موسم عاشوراء / محرم الحرام', value: 'ashura' },
  { label: 'أربعين الإمام الحسين (ع)', value: 'arbaeen' },
  { label: 'عيد الغدير الأغر', value: 'ghadeer' },
  { label: 'عيد الفطر المبارك', value: 'eid_fitr' },
  { label: 'عيد الأضحى المبارك', value: 'eid_adha' },
  { label: 'المولد النبوي الشريف', value: 'prophet_birthday' },
  { label: 'مواليد ووفيات أهل البيت (ع)', value: 'aimmah_occasions' },
  { label: 'ذكرى انطلاق ثورة 14 فبراير', value: 'feb14' },
  { label: 'يوم القدس العالمي', value: 'quds_day' },
  { label: 'مؤتمرات وندوات علمية', value: 'scholarly_conferences' },
  { label: 'محاضرات عامة ودروس', value: 'general_lectures' },
  { label: 'مواقف وبيانات مرئية', value: 'statements_stands' },
  { label: 'أخرى', value: 'other' },
]

export type OccasionValue = (typeof OCCASIONS_OPTIONS)[number]['value']
