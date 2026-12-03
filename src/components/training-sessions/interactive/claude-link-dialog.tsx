"use client"

import { Clock, Library, Smartphone } from "lucide-react"
import type { ReactNode } from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/responsive-alert-dialog"

import { ChecklistIllustration } from "./checklist-illustration"

interface ClaudeLinkDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Switches the preparation to the interactive kind. Omitted when it already is interactive. */
  onCreateInteractive?: () => void
}

function Reason({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-warning/15 text-warning-strong">
        {icon}
      </span>
      <span>{children}</span>
    </li>
  )
}

/**
 * Shown when someone pastes a Claude artifact link: explains, without
 * scolding, why the link fails others and offers the interactive preparation
 * as the way to keep what made the artifact appealing.
 */
export function ClaudeLinkDialog({ open, onOpenChange, onCreateInteractive }: ClaudeLinkDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-lg">
        <div className="flex justify-center rounded-lg bg-muted/50 p-4">
          <ChecklistIllustration />
        </div>
        <AlertDialogHeader>
          <AlertDialogTitle>Ať příprava v Tappce zůstane</AlertDialogTitle>
          <AlertDialogDescription>
            Artefakt z Clauda po čase zmizí. Nahraj ho do Tappky jako interaktivní přípravu: bude vypadat
            a fungovat stejně a zůstane v historii TS.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <Reason icon={<Clock className="size-3.5" aria-hidden />}>
            Odkaz časem přestane fungovat a s ním zmizí i příprava v historii TS.
          </Reason>
          <Reason icon={<Library className="size-3.5" aria-hidden />}>
            Učící organizace přijde o přípravu, ze které by mohly čerpat další týmy a ročníky.
          </Reason>
          <Reason icon={<Smartphone className="size-3.5" aria-hidden />}>
            V Tappce si stránka pamatuje, co kdo vyplnil, i na mobilu.
          </Reason>
        </ul>
        {/* Primary last: right on desktop, on top in the mobile drawer (its footer is column-reversed). */}
        <AlertDialogFooter>
          {onCreateInteractive ? (
            <>
              <AlertDialogCancel variant="ghost">Zpět k textu</AlertDialogCancel>
              <AlertDialogAction onClick={onCreateInteractive}>Vytvořit interaktivní přípravu</AlertDialogAction>
            </>
          ) : (
            <AlertDialogAction>Rozumím, nahraju stránku</AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
