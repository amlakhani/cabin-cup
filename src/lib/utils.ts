import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
export function fmtTime(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}
export const ordinal = (n: number) => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`)

/** A card-stock tile with its team colour as a tab along the top edge. */
export const teamCard = (hex: string) => ({
  borderColor: 'transparent',
  backgroundColor: 'var(--color-card)',
  backgroundImage: 'var(--grain)',
  boxShadow: `inset 0 0.55rem 0 ${hex}, var(--shadow-paper)`,
})
