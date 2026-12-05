import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'press inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[12px] font-medium select-none transition-[translate,transform,background-color,box-shadow,filter] not-disabled:hover:-translate-y-px not-disabled:active:translate-y-px disabled:opacity-40 disabled:shadow-none [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:transition-transform [&:not(:disabled):hover_svg]:scale-110 [&:not(:disabled):hover_svg]:-rotate-6',
  {
    variants: {
      variant: {
        // card stock: a pressed bottom edge that flattens when you push it
        primary:
          'pear text-cream font-semibold shadow-[inset_0_1.5px_0_oklch(100%_0_0/0.45),inset_0_-3px_0_var(--color-pear-deep)] hover:brightness-[1.03] active:shadow-[inset_0_-1px_0_var(--color-pear-deep)]',
        secondary:
          'stock text-cream hover:bg-white active:shadow-[inset_0_-1px_0_var(--color-edge)]',
        success:
          'bg-ok text-white font-semibold shadow-[inset_0_1.5px_0_oklch(100%_0_0/0.25),inset_0_-4px_0_oklch(40%_0.13_150)] hover:brightness-[1.05] active:shadow-[inset_0_-1px_0_oklch(40%_0.13_150)]',
        ghost: 'text-sand hover:text-cream hover:bg-raised',
        danger:
          'bg-bad/10 text-bad shadow-[inset_0_0_0_1px_oklch(55%_0.2_25/0.3),inset_0_-3px_0_oklch(55%_0.2_25/0.25)] hover:bg-bad/15',
        outline: 'border border-line-strong text-cream hover:bg-raised',
      },
      size: {
        sm: 'h-8 px-3 text-[13px]',
        md: 'h-10 px-4 text-sm',
        lg: 'h-12 px-5 text-[15px]',
        xl: 'h-16 px-6 text-lg',
        icon: 'size-9',
      },
    },
    defaultVariants: { variant: 'secondary', size: 'md' },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export function Button({ className, variant, size, asChild, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : 'button'
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />
}

export { buttonVariants }
