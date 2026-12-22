import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Pencil, Plus, RotateCcw, Sparkles, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { GROUPS, OTHER, usePacking, type PackItem } from '@/lib/packing'
import { Section } from './common'

/** Host page: everything to pack for game night, ticked off as it goes in the bag. */
export function PackingPage() {
  const { items, add, uncheckAll, restoreSuggested } = usePacking()
  const [text, setText] = useState('')
  const [group, setGroup] = useState(OTHER)
  const [note, setNote] = useState('')
  const done = items.filter((i) => i.done).length
  const groups = [...new Set([...GROUPS.filter((g) => items.some((i) => i.group === g)), ...items.map((i) => i.group)])]

  const submit = () => {
    if (!text.trim()) return
    add(text, group)
    setText('')
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[34px]">Things to bring</h1>
          <p className="mt-1 text-sm text-sand">
            Tick things off as they go in the bag. This list is saved on its own, so resetting games never clears it.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="ghost"
            onClick={() => {
              const n = restoreSuggested()
              setNote(n ? `Added ${n} suggested item${n === 1 ? '' : 's'} back.` : 'Every suggested item is already on the list.')
            }}
          >
            <Sparkles /> Add suggested items
          </Button>
          <Button disabled={done === 0} onClick={() => confirm('Untick everything for the next game night?') && uncheckAll()}>
            <RotateCcw /> Untick all
          </Button>
        </div>
      </div>

      {/* progress */}
      <div className="sheet rounded-[20px] px-5 py-4">
        <div className="flex items-baseline justify-between gap-4">
          <span className="font-display text-[22px] font-semibold tracking-[-0.02em]">
            {items.length === 0 ? 'Nothing on the list yet' : done === items.length ? 'All packed' : `${done} of ${items.length} packed`}
          </span>
          {note && <span className="text-sm text-dust">{note}</span>}
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-raised shadow-[inset_0_1px_2px_oklch(20%_0.014_255/0.12)]">
          <motion.div
            className={cn('h-full rounded-full', done === items.length && items.length ? 'bg-ok' : 'bg-pear-deep')}
            animate={{ width: `${items.length ? (done / items.length) * 100 : 0}%` }}
            transition={{ type: 'spring', stiffness: 200, damping: 26 }}
          />
        </div>
      </div>

      {/* add an item */}
      <Section title="Add something">
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. Extra batteries"
            aria-label="Item"
            className="min-w-[220px] flex-1"
          />
          <select
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            aria-label="Which list"
            className="h-10 rounded-[12px] border border-line bg-panel px-3 text-sm text-cream"
          >
            {[...new Set([...GROUPS, ...groups])].map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <Button type="submit" variant="primary" disabled={!text.trim()}>
            <Plus /> Add
          </Button>
        </form>
      </Section>

      {groups.map((g) => {
        const list = items.filter((i) => i.group === g)
        if (!list.length) return null
        const got = list.filter((i) => i.done).length
        return (
          <Section key={g} title={g} action={<span className="text-sm tabular-nums text-dust">{got} of {list.length}</span>}>
            <ul className="grid gap-1.5">
              <AnimatePresence initial={false}>
                {list.map((item) => (
                  <PackRow key={item.id} item={item} />
                ))}
              </AnimatePresence>
            </ul>
          </Section>
        )
      })}
    </div>
  )
}

function PackRow({ item }: { item: PackItem }) {
  const { toggle, rename, remove } = usePacking()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(item.text)
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 24, transition: { duration: 0.18 } }}
      className="group flex items-center gap-3 rounded-[12px] px-2 py-1.5 hover:bg-raised/50"
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={item.done}
        aria-label={item.text}
        onClick={() => toggle(item.id)}
        className={cn(
          'press flex size-7 shrink-0 items-center justify-center rounded-[9px] transition-colors',
          item.done ? 'bg-ok text-white shadow-[inset_0_-2px_0_oklch(40%_0.13_150)]' : 'stock',
        )}
      >
        <AnimatePresence>
          {item.done && (
            <motion.span
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 18 }}
            >
              <Check className="size-4" strokeWidth={3} />
            </motion.span>
          )}
        </AnimatePresence>
      </button>
      {editing ? (
        <form
          className="flex flex-1 gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            rename(item.id, draft)
            setEditing(false)
          }}
        >
          <Input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Item name" className="h-9 flex-1" />
          <Button type="submit" size="sm" variant="primary">
            Save
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => (setDraft(item.text), setEditing(false))}>
            Cancel
          </Button>
        </form>
      ) : (
        <>
          <button
            type="button"
            onClick={() => toggle(item.id)}
            className={cn('flex-1 text-left text-[15px] transition-colors', item.done ? 'text-dust line-through decoration-2' : 'text-cream')}
          >
            {item.text}
          </button>
          <div className="flex gap-0.5 opacity-60 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
            <Button size="sm" variant="ghost" aria-label={`Rename ${item.text}`} onClick={() => (setDraft(item.text), setEditing(true))}>
              <Pencil />
            </Button>
            <Button size="sm" variant="ghost" aria-label={`Remove ${item.text}`} onClick={() => remove(item.id)}>
              <Trash2 />
            </Button>
          </div>
        </>
      )}
    </motion.li>
  )
}
