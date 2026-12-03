import { INTERACTIVE_HTML_MAX_BYTES } from "../preparation-input"
import { CHECKLIST_SNIPPET } from "./checklist-snippet"
import type { NamedPreparationPerson, PreparationPersonRole } from "./people"
import { PREPARATION_STATE_LIMITS } from "./state"

/** Bump when the page contract (checklist block, tokens, storage, people, limits) changes. */
export const TAPPKA_PROMPT_VERSION = 3

const KB = 1000

const ROLE_LABELS: Record<PreparationPersonRole, string> = {
  facilitace: "facilitace",
  tym: "tým",
  cross: "cross",
  host: "host",
}

/** Who comes to the TS — the prompt lists them with the keys the page receives. Time and room are in the TS header already. */
export interface PromptParticipants {
  teamName: string | null
  people: NamedPreparationPerson[]
}

export interface AiPromptInput {
  topic: string
  participants: PromptParticipants
}

function participantsSection({ teamName, people }: PromptParticipants): string {
  const lines = people.map((person) => `- ${person.name} – \`${person.key}\` (${ROLE_LABELS[person.role]})`)
  const team = teamName ? `Tým ${teamName}` : "Tým"
  return [`${team} a crossy (hosté z jiných týmů), u každého klíč a role:`, ...(lines.length ? lines : ["- seznam zatím není k dispozici"])].join("\n")
}

/**
 * What facilitators paste into their AI. The page can be anything (own
 * layout, formatting, quizzes, notes) built on one contract: Tappka colours,
 * per-person memory, the shared checklist block for tasks, and optional
 * per-person versions with Tappka's own switcher.
 */
export function buildAiPrompt({ topic, participants }: AiPromptInput): string {
  return `Vytvoř interaktivní přípravu na tréninkové setkání (TS) do aplikace Tappka.

Téma TS: ${topic}
Co je potřeba před TS udělat a co má stránka obsahovat: [DOPLŇ – co přečíst, pustit si, vyzkoušet, promyslet; případně kvíz, poznámky, materiály na míru jednotlivým lidem…]

${participantsSection(participants)}

## Co mi vrať
**Jeden kompletní HTML soubor** (\`.html\`) – ke stažení, nebo celý v jednom bloku kódu (\`\`\`html). Žádný odkaz na artefakt: soubor nahraju do Tappky, nebo zkopíruju jeho kód. Nic dalšího nepřikládej.

## Co stránka je
Vlastní stránka na míru tématu: vlastní rozvržení a formátování, kvízy, kartičky, záložky, pole na poznámky – co k přípravě sedí. Nepiš cíl, harmonogram, místo ani čas – to je v Tappce v hlavičce TS.

Tappka stránce dává tři věci:
1. **Paměť** – \`localStorage\` funguje a Tappka ho ukládá každému člověku zvlášť (i na jiném zařízení). Ostatní cizí odpovědi nevidí.
2. **Kdo se dívá** – \`window.tappka.viewer\` = \`{ key, firstName, role }\` a \`window.tappka.people\` = všichni na TS ve stejném tvaru. Klíče jsou ty ze seznamu výše. Mimo Tappku jsou \`viewer\` null a \`people\` prázdné – stránka musí fungovat i tak.
3. **Barvy a režim** – CSS proměnné \`--tappka-*\` (níže), mění se samy se světlým a tmavým režimem.

## Checklist úkolů (standardní blok)
Kdykoli mají lidé před TS něco splnit (skoro vždy), použij **přesně tento blok** jako první část stránky. Zkopíruj ho beze změny a uprav v něm jen pole \`CHECKLIST\`. Díky němu vypadá a ukládá se checklist ve všech přípravách stejně.

\`\`\`html
${CHECKLIST_SNIPPET}
\`\`\`

- 3–8 konkrétních, splnitelných úkolů. Začni slovesem („Přečti…", „Pusť si…", „Zapiš si…").
- Volitelně \`detail\` (odhad času, na co se zaměřit) a \`link\` (zdroj, https).
- \`id\` je krátký slug bez diakritiky. Po zveřejnění ho neměň – podle něj se ukládá, co kdo odškrtl.
- Úkol jen pro některé lidi: \`for: ["klic-cloveka", …]\`. Ostatní ho neuvidí.

## Obsah na míru jednotlivým lidem (volitelné)
Když se část stránky liší podle člověka (vlastní úkoly, role ve hře, materiály):
- Zobrazuj verzi pro \`window.tappka.perspective\` (klíč člověka; výchozí je ten, kdo se dívá).
- Zavolej jednou \`window.tappka.personalize()\`. Tappka pak nad stránkou ukáže přepínač „Příprava pro…", aby si každý mohl prohlédnout i verze ostatních. Vlastní přepínač nedělej.
- Při přepnutí přijde událost \`window.addEventListener("tappka:perspective", …)\` – překresli obsah.
- Když \`perspective\` není \`viewer.key\`, je to cizí verze: jen ji ukaž, nic v ní neukládej ani nedovol vyplňovat.
- Vždy měj obecnou verzi pro lidi, kteří v seznamu nejsou (přidají se později).
- Oslovuj křestním jménem z \`firstName\`, nikdy nevkládej celá jména do kódu kvůli přizpůsobení – rozhoduj podle \`key\`.

## Technická pravidla (Tappka v${TAPPKA_PROMPT_VERSION})
- Vše v jednom souboru. Externí knihovny jen z cdnjs.cloudflare.com, cdn.jsdelivr.net, unpkg.com; písma jen z Google Fonts.
- Stránka běží v izolovaném rámu bez sítě: žádné \`fetch\`, odesílání formulářů ani \`alert\`/\`confirm\`/\`prompt\`.
- Velikost do ${INTERACTIVE_HTML_MAX_BYTES / KB} KB. Obrázky jen odkazem (https), nikdy jako base64.
- Paměť: jen řetězce (\`JSON.stringify\`), celkem do ${PREPARATION_STATE_LIMITS.maxBytes / KB} KB. Klíč \`tappka:checklist\` patří checklistu; vlastní obsah ukládej pod jiné klíče (\`kviz:\`, \`poznamky:\`) a vždy počítej s tím, že klíč chybí. Ukládej průběžně, ne tlačítkem. Tlačítko „Začít znovu" nedělej – je pod stránkou v Tappce.
- \`window.tappka\` může chybět (stránka otevřená mimo Tappku) – vždy ho testuj.

## Vzhled
- Barvy jen přes proměnné Tappky s fallbackem, jako v bloku checklistu: \`--tappka-background\`, \`--tappka-foreground\`, \`--tappka-card\`, \`--tappka-card-foreground\`, \`--tappka-muted\`, \`--tappka-muted-foreground\`, \`--tappka-primary\`, \`--tappka-primary-foreground\`, \`--tappka-border\`, \`--tappka-success\`, \`--tappka-warning\`, \`--tappka-destructive\`, \`--tappka-radius\`, písmo \`--tappka-font\`. Žádné pevné barvy ani \`prefers-color-scheme\`.
- \`body\`: \`margin: 0; padding: 16px; background: var(--tappka-background, #fffaf5); color: var(--tappka-foreground, #2b211c)\`.
- Mobile-first, od šířky 320 px, bez vodorovného scrollu, výška podle obsahu. Ovládací prvky aspoň 44 × 44 px, viditelný focus.

## Jazyk
- Česky, tykej, stručně a přátelsky.
- Genderově neutrálně: neutrální formulace („kdo přijde", „studující", „tým"); kde to nejde, dvojtečka (\`facilitátor:ka\`). Nikdy závorky ani lomítka.
`
}
