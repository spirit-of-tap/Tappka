"use client"

import { ChevronDown, FileText, Sparkles } from "lucide-react"
import { useId, type ComponentType } from "react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { PREPARATION_KINDS, type PreparationKind } from "@/lib/training-sessions/preparation-input"

interface KindOption {
  value: PreparationKind
  title: string
  description: string
  icon: ComponentType<{ className?: string }>
}

const OPTIONS: ReadonlyArray<KindOption> = [
  {
    value: "rich",
    title: "Text",
    description: "Napiš přípravu přímo sem: text, odkazy, tabulky a obrázky.",
    icon: FileText,
  },
  {
    value: "interactive",
    title: "Interaktivní stránka",
    description: "Vlastní stránka od tvé AI: úkoly, kvízy, poznámky. Pamatuje si, co kdo vyplnil.",
    icon: Sparkles,
  },
]

function isPreparationKind(value: string): value is PreparationKind {
  return (PREPARATION_KINDS as readonly string[]).includes(value)
}

interface PreparationKindPickerProps {
  value: PreparationKind
  onChange: (kind: PreparationKind) => void
}

/** First use only: two cards that say what each kind of preparation is. */
export function PreparationKindPicker({ value, onChange }: PreparationKindPickerProps) {
  const id = useId()
  return (
    <RadioGroup
      value={value}
      onValueChange={(next) => isPreparationKind(next) && onChange(next)}
      aria-label="Druh přípravy"
      className="grid-cols-1 gap-2 sm:grid-cols-2"
    >
      {OPTIONS.map((option) => {
        const itemId = `${id}-${option.value}`
        const Icon = option.icon
        return (
          <label
            key={option.value}
            htmlFor={itemId}
            className="flex cursor-pointer items-start gap-3 rounded-lg border bg-card p-3 transition-colors hover:bg-muted/40 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Icon className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{option.title}</span>
              <span className="block text-xs text-muted-foreground">{option.description}</span>
            </span>
            <RadioGroupItem id={itemId} value={option.value} className="mt-0.5" />
          </label>
        )
      })}
    </RadioGroup>
  )
}

/** Once there is content: the kind is a quiet menu in the toolbar, since switching is rare. */
export function PreparationKindMenu({ value, onChange }: PreparationKindPickerProps) {
  const current = OPTIONS.find((option) => option.value === value) ?? OPTIONS[0]
  const Icon = current.icon
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" aria-label={`Druh přípravy: ${current.title}`} className="-ml-2">
          <Icon className="size-4 text-primary" aria-hidden />
          {current.title}
          <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-80">
        <DropdownMenuRadioGroup value={value} onValueChange={(next) => isPreparationKind(next) && onChange(next)}>
          {OPTIONS.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value} className="items-start py-2">
              <span>
                <span className="block text-sm font-medium">{option.title}</span>
                <span className="block text-xs text-muted-foreground">{option.description}</span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
