import { HeaderClient } from './Component.client'
import { getCachedHeaderViewData } from './getHeaderViewData'
import React from 'react'

export async function Header() {
  const { data, navItems } = await getCachedHeaderViewData()()

  return <HeaderClient data={data} navItems={navItems} />
}
