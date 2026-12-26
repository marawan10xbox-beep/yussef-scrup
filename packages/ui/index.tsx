'use client'
import { useRef, type ComponentProps, type ReactNode } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { Dialog, Slot } from 'radix-ui'
import { X } from 'lucide-react'

// Adapted from the shadcn/ui New York button registry. See LICENSE.shadcn.md.
const buttonVariants = cva(
  'control inline-flex shrink-0 items-center justify-center font-semibold disabled:opacity-50',
  {
    variants: {
      variant: { default: 'solid', light: 'light', ghost: 'ghost', outline: 'outline-button' },
      size: { default: 'regular', icon: 'icon' },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)
export function Button({
  asChild = false,
  variant,
  size,
  className,
  ...props
}: ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'button'
  return (
    <Comp
      data-slot="button"
      className={twMerge(clsx(buttonVariants({ variant, size }), className))}
      {...props}
    />
  )
}
export function Credit() {
  return (
    <small lang="en" dir="ltr" translate="no" className="creator-credit">
      created by <strong>eng. marwan elhusseiny</strong>
    </small>
  )
}
export function Mark() {
  return (
    <span className="wordmark" translate="no" dir="ltr">
      <svg className="glyph" viewBox="0 0 72 46" aria-hidden="true">
        <path
          d="M4 17Q20 12 31 17C35 37 8 42 4 17ZM41 17Q55 11 69 17C67 42 39 38 41 17ZM31 20Q36 16 41 20"
          stroke="currentColor"
          fill="none"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path d="M54 9L58 3M64 10L69 7" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />
      </svg>
      <span lang="ar" dir="rtl">
        يــوســف
      </span>
      <small>YOUSSEF EYEWEAR</small>
    </span>
  )
}
export function Sheet({
  style,
  title,
  close,
  children,
  onClose,
  open,
}: {
  style?: React.CSSProperties
  title: string
  close: string
  children: ReactNode
  onClose: () => void
  open: boolean
}) {
  const trigger = useRef<HTMLElement | null>(null)
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="scrim" />
        <Dialog.Content
          onOpenAutoFocus={(e) => {
            trigger.current = document.activeElement as HTMLElement
            const input = (e.target as HTMLElement).querySelector('input[type="search"]')
            if (input instanceof HTMLElement) {
              e.preventDefault()
              input.focus()
            }
          }}
          onCloseAutoFocus={(e) => {
            if (trigger.current?.isConnected) {
              e.preventDefault()
              trigger.current.focus({ preventScroll: true })
            }
          }}
          style={style}
          aria-describedby={undefined}
          className="drawer"
        >
          <div className="flex items-center justify-between mb-8">
            <Dialog.Title className="text-2xl font-bold">{title}</Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label={close}>
                <X />
              </Button>
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
