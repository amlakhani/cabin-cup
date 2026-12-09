// "Things to bring": a packing checklist for each event, saved on its own so no game reset ever clears it.
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { STORAGE_KEY } from '@/lib/store'
import { EVENT } from '@/lib/event'

export interface PackItem {
  id: string
  text: string
  group: string
  done: boolean
}

export const GENERAL = 'For the night'
export const OTHER = 'Other'

const CABIN: [string, string[]][] = [
  [GENERAL, ['Laptop and charger', 'HDMI cable for the TV', 'Speaker for game sounds', 'Extension cord', 'Pens and paper for every team', 'Prize fridge magnets']],
  ['Cotton Balls in a Cup', ['Big bag of cotton balls', 'Straws, one per player plus spares', 'Small cups, one per player']],
  ['Head, Shoulders, Knees, Cup', ['4 cups for the duels']],
  ['Running Tic-Tac-Toe', ['Painter’s tape for the 3×3 grid', 'Cups to flip', '3 markers per team, in team colours']],
  ['Balloon Cup Relay', ['Balloons, plenty of spares', '25 plastic cups', 'Long table']],
  ['Match the Pictures', ['Printed family photo pairs']],
  ['Chopstick Hershey Kisses Transfer', ['Chopsticks, a pair per team plus spares', 'Bag of Hershey’s Kisses', '1 cup per team']],
  ['Cup Balance Finale', ['Ping-pong balls', 'Stack of plastic cups']],
]

const TRAILER: [string, string[]][] = [
  [GENERAL, ['Laptop and charger', 'HDMI cable for the TV', 'Speaker for the songs', 'Extension cord', 'Pens and paper']],
  ['Name That Tune', ['2 bells or buzzers']],
  ['Pictionary Relay', ['Whiteboard or big paper pad', 'Markers that work']],
  ['Desi Chaat', ['Phone or iPad, charged', 'Phone charger']],
  ['Back-to-Back Drawing', ['2 clipboards', 'Paper and pens for drawers', '2 chairs']],
]

export const SUGGESTED = (EVENT === 'trailer' ? TRAILER : CABIN).flatMap(([group, texts]) =>
  texts.map((text) => ({ group, text })),
)
export const GROUPS = [...new Set([...(EVENT === 'trailer' ? TRAILER : CABIN).map(([g]) => g), OTHER])]

/** Section names that changed: lists saved under the old name move to the new one. */
const RENAMED: Record<string, string> = { 'Chopstick Kiss Transfer': 'Chopstick Hershey Kisses Transfer' }
export const renameGroups = (items: PackItem[]) =>
  items.some((i) => RENAMED[i.group]) ? items.map((i) => (RENAMED[i.group] ? { ...i, group: RENAMED[i.group] } : i)) : items

const id = () => Math.random().toString(36).slice(2, 10)
const suggested = (): PackItem[] => SUGGESTED.map((s) => ({ ...s, id: id(), done: false }))

interface PackState {
  items: PackItem[]
  toggle: (id: string) => void
  add: (text: string, group: string) => void
  rename: (id: string, text: string) => void
  remove: (id: string) => void
  uncheckAll: () => void
  restoreSuggested: () => number
}

export const usePacking = create<PackState>()(
  persist(
    (set, get) => ({
      items: suggested(),
      toggle: (k) => set((s) => ({ items: s.items.map((i) => (i.id === k ? { ...i, done: !i.done } : i)) })),
      add: (text, group) => {
        const t = text.trim()
        if (t) set((s) => ({ items: [...s.items, { id: id(), text: t, group, done: false }] }))
      },
      rename: (k, text) => {
        const t = text.trim()
        if (t) set((s) => ({ items: s.items.map((i) => (i.id === k ? { ...i, text: t } : i)) }))
      },
      remove: (k) => set((s) => ({ items: s.items.filter((i) => i.id !== k) })),
      uncheckAll: () => set((s) => ({ items: s.items.map((i) => ({ ...i, done: false })) })),
      restoreSuggested: () => {
        const have = new Set(get().items.map((i) => i.text.toLowerCase()))
        const missing = SUGGESTED.filter((s) => !have.has(s.text.toLowerCase())).map((s) => ({ ...s, id: id(), done: false }))
        if (missing.length) set((s) => ({ items: [...s.items, ...missing] }))
        return missing.length
      },
    }),
    {
      name: `${STORAGE_KEY}-packing`,
      version: 2,
      partialize: (s) => ({ items: s.items }),
      migrate: (old) => ({ items: renameGroups((old as { items?: PackItem[] })?.items ?? suggested()) }) as PackState,
    },
  ),
)
