// Card-table motion helpers: a score card that hops when its number changes, and a dealt-card entrance.
import { useEffect, useRef, type ReactNode } from 'react'
import { motion, useAnimate, useReducedMotion, type HTMLMotionProps } from 'motion/react'

/** Wraps something (a score chip, a tile) so it hops and tilts for a beat whenever `value` goes up or down. */
export function Bump({
  value,
  children,
  className,
  style,
}: {
  value: number | null | undefined
  children: ReactNode
  className?: string
  style?: React.CSSProperties
}) {
  const [scope, animate] = useAnimate<HTMLSpanElement>()
  const reduce = useReducedMotion()
  const last = useRef(value)
  useEffect(() => {
    if (last.current === value) return
    const up = (value ?? 0) > (last.current ?? 0)
    last.current = value
    if (reduce || !scope.current) return
    animate(
      scope.current,
      { y: [0, up ? -7 : 3, 0], scale: [1, up ? 1.07 : 0.97, 1], rotate: [0, up ? -1.6 : 1, 0] },
      { duration: 0.5, ease: [0.34, 1.56, 0.64, 1] },
    )
  }, [value, reduce, animate, scope])
  return (
    <span ref={scope} className={className} style={{ display: 'inline-flex', ...style }}>
      {children}
    </span>
  )
}

/** Deals a card onto the table: drops in from above with a little spin and settles at `rotate`. */
export function Dealt({
  i = 0,
  rotate = 0,
  from = -1,
  delay = 0,
  className,
  children,
  ...rest
}: { i?: number; rotate?: number; from?: 1 | -1; delay?: number } & HTMLMotionProps<'div'>) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -46, x: 18 * from, rotate: rotate + 9 * from, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, x: 0, rotate, scale: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 20, mass: 0.8, delay: delay + i * 0.09 }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  )
}
