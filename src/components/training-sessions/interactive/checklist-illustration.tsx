import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

const TASKS = [
  { text: "Přečti si 1. kapitolu", detail: "asi 30 minut", done: true },
  { text: "Pusť si krátké video", detail: "12 minut", done: true, animated: true },
  { text: "Připrav si otázku do diskuze", done: false },
] as const

/**
 * A miniature of what participants get: the shared Tappka checklist. Pure
 * tokens, decorative (aria-hidden). Its second task ticks itself off once
 * on mount — the only motion on the screen.
 */
export function ChecklistIllustration({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("w-full max-w-72 select-none rounded-xl border bg-card p-4 shadow-sm", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-heading text-sm font-bold">Co mám před TS splnit</p>
        <p className="text-xs text-muted-foreground">2 z 3</p>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full w-2/3 origin-left rounded-full bg-primary motion-safe:animate-fill-x" />
      </div>
      <ul className="mt-2 divide-y">
        {TASKS.map((task) => (
          <li key={task.text} className="flex items-start gap-2.5 py-2">
            <span
              className={cn(
                "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-[4px] border",
                task.done ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background",
              )}
            >
              {task.done && (
                <Check className={cn("size-3", "animated" in task && "motion-safe:animate-tick")} strokeWidth={3} />
              )}
            </span>
            <span className="min-w-0 text-xs leading-snug">
              <span className={cn("font-medium", task.done && "text-muted-foreground line-through")}>{task.text}</span>
              {"detail" in task && <span className="block text-muted-foreground">{task.detail}</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
