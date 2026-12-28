import { Info } from "lucide-react"

export function InfoCard() {
  return (
    <div className="flex gap-2 rounded-lg border border-border/50 bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">
      <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground/50" />
      <div className="space-y-1">
        <p>
          <strong>Crossfertilizace</strong> je účast na setkání jiného týmu nebo komunity: na jejich
          Training Session, Business Meetingu, projektové schůzce nebo TAP Spiritu.
        </p>
        <p>
          Když se v Tappce přihlásíš na cross u TS, objeví se tady sám, jakmile TS proběhne. Ostatní
          crossy přidej ručně. Ke každému si zapiš, co sis odnesl:a a jak souvisí s tvým Learning
          Contractem.
        </p>
      </div>
    </div>
  )
}
