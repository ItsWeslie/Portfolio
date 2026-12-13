/* Magic UI upstream: https://github.com/magicuidesign/magicui/blob/main/apps/www/registry/magicui/border-beam.tsx
 * Adapted to JSX for this project. License: ./LICENSE.md
 */
"use client"

import { motion } from "motion/react"
import { useRef } from "react"
import useAnimationVisibility from "../../hooks/useAnimationVisibility"

import { cn } from "@/lib/utils"

export const BorderBeam = ({
  className,
  size = 50,
  delay = 0,
  duration = 6,
  colorFrom = "#ffaa40",
  colorTo = "#9c40ff",
  transition,
  style,
  reverse = false,
  initialOffset = 0,
  borderWidth = 1,
}) => {
  const beam = useRef(null)
  const active = useAnimationVisibility(beam)
  return (
    <div
      ref={beam}
      data-motion-active={active}
      aria-hidden="true"
      data-slot="border-beam"
      className="pointer-events-none absolute inset-0 rounded-[inherit] border-transparent"
      style={
        {
          borderWidth: `${borderWidth}px`,
          borderStyle: "solid",
          mask: "linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0) border-box",
          maskComposite: "exclude",
        }
      }
    >
      <motion.div
        className={cn(
          "absolute aspect-square",
          "bg-linear-to-l from-(--color-from) via-(--color-to) to-transparent",
          className
        )}
        style={
          {
            width: size,
            background: `linear-gradient(to left, ${colorFrom}, ${colorTo}, transparent)`,
            offsetPath: `rect(0 auto auto 0 round ${size}px)`,
            "--color-from": colorFrom,
            "--color-to": colorTo,
            ...style,
          }
        }
        initial={{ offsetDistance: `${initialOffset}%` }}
        animate={active ? {
          offsetDistance: reverse
            ? [`${100 - initialOffset}%`, `${-initialOffset}%`]
            : [`${initialOffset}%`, `${100 + initialOffset}%`],
        } : { offsetDistance: `${initialOffset}%` }}
        transition={active ? {
          repeat: Infinity,
          ease: "linear",
          duration,
          delay: -delay,
          ...transition,
        } : { duration: 0 }}
      />
    </div>
  )
}
