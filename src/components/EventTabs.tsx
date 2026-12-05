import { EVENT, EVENTS } from '@/lib/event'
import { cn } from '@/lib/utils'

/** Switch between the Cabin Cup and the Thanksgiving Trailer. `page` is '' (rules), '/host' or '/show'. */
export function EventTabs({ page = '', className }: { page?: '' | '/host'; className?: string }) {
  return (
    <nav aria-label="Game night" className={cn('inline-flex gap-1 rounded-[14px] bg-ink p-1 shadow-[inset_0_1px_2px_oklch(20%_0.014_255/0.08)]', className)}>
      {EVENTS.map((e) => (
        <a
          key={e.id}
          href={`${e.base}${page}` || '/'}
          aria-current={e.id === EVENT ? 'page' : undefined}
          className={cn(
            'press flex h-8 items-center whitespace-nowrap rounded-[10px] px-3 text-[13px] font-medium',
            e.id === EVENT ? 'stock text-cream' : 'text-sand hover:text-cream',
          )}
        >
          {e.label}
        </a>
      ))}
    </nav>
  )
}
