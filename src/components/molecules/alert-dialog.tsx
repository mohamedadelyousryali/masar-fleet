"use client"

import * as React from "react"
import { AlertDialog as AlertPrimitive } from "@base-ui/react/alert-dialog"
import { cn } from "@/lib/utils"

import { Button } from "@/components/atoms/button"

// A centered confirm for actions that need a second look (deactivate,
// revoke). Esc and Cancel close it; it never closes on an outside click.
function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  confirmLabel,
  cancelLabel,
  onConfirm,
  destructive = false,
  disabled = false,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: React.ReactNode
  description?: React.ReactNode
  children?: React.ReactNode
  confirmLabel: React.ReactNode
  cancelLabel: React.ReactNode
  onConfirm: () => void
  destructive?: boolean
  disabled?: boolean
}) {
  return (
    <AlertPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AlertPrimitive.Portal>
        <AlertPrimitive.Backdrop className="fixed inset-0 z-50 bg-overlay transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 supports-backdrop-filter:backdrop-blur-xs" />
        <AlertPrimitive.Popup
          className={cn(
            "fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-xl bg-raised p-5 text-body text-default shadow-modal ring-thin ring-default outline-none",
            "transition-[opacity,scale] duration-200 ease-out data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none"
          )}
        >
          <div className="space-y-1.5">
            <AlertPrimitive.Title className="text-body-large font-semibold">{title}</AlertPrimitive.Title>
            {description && <AlertPrimitive.Description className="text-tertiary">{description}</AlertPrimitive.Description>}
          </div>
          {children}
          <div className="mt-1 flex justify-end gap-2">
            <AlertPrimitive.Close render={<Button variant="ghost" />}>{cancelLabel}</AlertPrimitive.Close>
            <Button variant={destructive ? "subtle" : "solid"} tone={destructive ? "danger" : undefined} disabled={disabled} onClick={onConfirm}>
              {confirmLabel}
            </Button>
          </div>
        </AlertPrimitive.Popup>
      </AlertPrimitive.Portal>
    </AlertPrimitive.Root>
  )
}

export { ConfirmDialog }
