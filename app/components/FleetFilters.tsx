'use client'

import { useState, type ReactNode } from 'react'

export default function FleetFilters({ groups }: {
  groups: { slug: string; label: string; cards: ReactNode }[]
}) {
  const [selected, setSelected] = useState('all')
  const filters = [{ slug: 'all', label: 'All vehicles' }, ...groups]
  return (
    <section aria-label="Fleet directory" className="site-container py-12 lg:py-20">
      <div role="group" aria-label="Filter vehicles by category" className="mb-8 flex flex-wrap gap-2">
        {filters.map(({ slug, label }) => (
          <button key={slug} type="button" aria-pressed={selected === slug}
            onClick={() => setSelected(slug)}
            className="rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-white hover:border-[#EBBA6F] aria-pressed:border-[#EBBA6F] aria-pressed:bg-[#EBBA6F] aria-pressed:text-[#0C0F1C]">
            {label}
          </button>
        ))}
      </div>
      <div className="grid gap-5">
        {groups.filter(group => selected === 'all' || selected === group.slug).map(group => (
          <div key={group.slug} className="grid gap-5">{group.cards}</div>
        ))}
      </div>
    </section>
  )
}
