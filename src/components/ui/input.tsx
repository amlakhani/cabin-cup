import * as React from 'react'
import { cn } from '@/lib/utils'

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-10 w-full rounded-[12px] border border-line bg-panel px-3 text-sm text-cream placeholder:text-dust/80 outline-none transition-[border-color,box-shadow] duration-150 shadow-[inset_0_1px_2px_oklch(20%_0.014_255/0.06)] focus:border-blue/60 focus:ring-3 focus:ring-blue/15',
        className,
      )}
      {...props}
    />
  )
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-[12px] border border-line bg-panel px-3 py-2.5 text-sm leading-relaxed text-cream placeholder:text-dust/80 outline-none transition-[border-color,box-shadow] duration-150 shadow-[inset_0_1px_2px_oklch(20%_0.014_255/0.06)] focus:border-blue/60 focus:ring-3 focus:ring-blue/15',
        className,
      )}
      {...props}
    />
  )
}
