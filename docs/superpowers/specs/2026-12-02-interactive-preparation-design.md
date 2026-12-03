# Interaktivní příprava na TS — design

Issue: [#233](https://github.com/spirit-of-tap/Tappka/issues/233) · Date: 2026-12-02

## Změny po review (2026-12-02) — mají přednost před textem níže

- **Žádné shrnutí.** Interaktivní příprava je jen stránka; API ukládá prázdný
  `content_json` a publikuje podle přítomnosti stránky (`kind = 'interactive'`),
  ne podle textu. Prázdné stavy a zpráva do Teams berou stránku jako obsah.
- **Žádné pole s kódem.** Facilitace stránku **nahraje jako soubor `.html`**
  (tlačítko nebo přetažení) nebo **vloží ze schránky** (tlačítko nebo Ctrl+V
  mimo textová pole). Editor ukazuje jen indikátor „Stránka nahrána" (zdroj,
  velikost, Nahradit, Odebrat) a náhled tak, jak ho uvidí ostatní.
- **Odkaz na Claude** se blokuje, protože artefakt časem zmizí a učící
  organizace přijde o přípravu v historii TS (ne kvůli přihlášení — veřejný
  artefakt otevřít jde). Dialog to tak i vysvětluje.

### Norma „Tappka stránka v3" (prompt v3, `ai-prompt.ts`)

1. **Stránka je cokoli** — vlastní HTML, formátování, kvízy, karty, poznámky.
   Nepíše cíl, harmonogram, místo ani čas (to je v hlavičce TS).
2. **Paměť:** `localStorage` → Tappka ho ukládá každému zvlášť
   (`training_session_preparation_state`), na všech zařízeních. Jen řetězce,
   ≤ 100 KB. Vlastní „Začít znovu" stránka nemá — je pod rámem v Tappce.
3. **Checklist je standardní blok pro úkoly** (`TAPPKA CHECKLIST v2`,
   `checklist-snippet.ts`): kdykoli mají lidé něco splnit, stránka ho vloží
   beze změny a mění jen pole `CHECKLIST`. Odškrtnutí pod `tappka:checklist`
   jako pole id. Úkol pro konkrétní lidi: `for: ["klic"]`.
4. **Kdo se dívá:** `window.tappka.viewer` = `{ key, firstName, role }`,
   `window.tappka.people` = všichni na TS (facilitace, tým, crossy) ve stejném
   tvaru. Klíč = slug jména unikátní v rámci TS (`buildPreparationPeople`,
   `people.ts`); stejné klíče dostane AI v promptu. Stránka nikdy nedostane
   celé jméno, e-mail ani id. Kdo není na seznamu, je `role: "host"`.
5. **Obsah na míru:** stránka zobrazuje verzi pro `window.tappka.perspective`
   (výchozí = viewer) a zavolá `window.tappka.personalize()`. **Tappka pak
   sama nad rámem ukáže přepínač „Příprava pro…"** (vždy jde zobrazit verze
   ostatních, vypadá všude stejně; stránka vlastní přepínač nedělá). Přepnutí
   přijde jako událost `tappka:perspective`. Cizí verze je jen ke čtení —
   stránka v ní nic neukládá; ukládá se vždy jen do paměti toho, kdo se dívá.
   Vždy existuje obecná verze pro lidi mimo seznam.
6. **Mimo Tappku** (`window.tappka` chybí) stránka funguje dál a ukazuje
   obecnou verzi se všemi úkoly.

Riziko k vědomí: CSP povoluje `img-src https:`, takže stránka by teoreticky
mohla klíč a křestní jméno poslat ven v URL obrázku. Dostává jen tyto dva
údaje a jména lidí na TS jsou v Tappce stejně viditelná; zpřísnění `img-src`
na allowlist by rozbilo obrázky z běžných webů.
- **Facilitace vidí přípravu jako ostatní** přes „Jak to vidí ostatní".
- Stránka nemá vlastní „Začít znovu" — resetuje Tappka pod rámem (stránka
  v sandboxu by po `location.reload()` nastartovala se starými odpověďmi).

## Intent

Facilitátoři a facilitátorky vkládají do přípravy na TS jen odkaz na Claude
artefact. Artefact vyžaduje přihlášení a může zmizet, takže z historie TS
zmizí i příprava. Odkazy vznikají proto, že facilitace chce interaktivní
přípravu (kvíz, záložky, časovač…) a vlastní úpravu vzhledu — a to dnešní
editor neumí.

Cíl: dát facilitaci interaktivitu přímo v Tappce, bezpečně, a teprve potom
zakázat odkazy na Claude artefacty. Interaktivní příprava si navíc umí
ukládat data každého člověka zvlášť (soukromě) do databáze, takže kdo začne
kvíz na počítači, najde svoje odpovědi i na mobilu.

## Goals

1. Příprava má dva druhy: **Text** (dnešní Tiptap editor) a **Interaktivní**
   (HTML stránka vytvořená vlastní AI facilitace, běží v sandboxu).
2. Interaktivní druh má tlačítko **„Zkopírovat prompt pro AI"** — prompt
   zaručí, že výsledek do Tappky sedí: jeden HTML soubor, responzivní,
   barvy z Tappky (světlý i tmavý režim), ukládání přes `localStorage`.
3. **Ukládání dat per člověk**: artefact používá obyčejný `localStorage`;
   Tappka ho podvrhne a ukládá do DB. Data vidí jen ten člověk, na všech
   zařízeních.
4. **Odkazy na Claude (`claude.ai`, `claude.site`) jsou zakázané v obou
   druzích** — na klientu i na API, bez možnosti „Uložit jen odkaz".
5. Kontrola „jen odkaz" pro textový druh (Notion, Google Docs…) zůstává jako
   dnes: varování, které jde potvrdit.

## Non-goals (v1)

- Sdílená data mezi lidmi (hlasování, počty odpovědí), Realtime.
- Facilitace nevidí odpovědi ostatních.
- Úprava vzhledu celé stránky TS podle artefactu (téma, barvy, cover).
- Editace dat artefactu facilitací (`config`), `tappka.viewer`.
- Nahrávání `.html` souborů (jen vložení kódu).
- Vylepšené vkládání markdownu do textového editoru — samostatná položka
  (viz „Navazující práce"), nesouvisí s interaktivním druhem.

## Anti-goals

- Kód z přípravy nesmí nikdy běžet v originu Tappky (žádný stored XSS,
  žádný přístup ke cookies, Supabase session ani DOM aplikace).
- Interaktivní příprava nesmí být „neviditelná" pro zbytek aplikace
  (vyhledávání, kopírování, zpráva do Teams, statistiky, kalendář).
- Artefact nesmí znát identitu prohlížejícího (žádné jméno, e-mail, id).

## Constraints

- Publikace přípravy dnes závisí na `content_text`: prázdný text = žádná
  příprava (`src/app/api/training-sessions/[id]/preparation/route.ts`).
  Na tom stojí kalendář, statistiky, prázdné stavy, kopírování i Teams.
- RLS na `training_session_preparations`: zápis jen facilitace TS + admin.
- Seznamy a statistiky selectují jen `published_at`; detail selectuje
  `published_at, content_json, updated_at` (`src/lib/training-sessions/types.ts:60`).
- Aplikace nemá vlastní CSP (`next.config.ts`, `src/proxy.ts`), takže
  `srcdoc` iframe nic nedědí a CSP si nastavuje sám.
- Schéma přes Drizzle (`db/schema/training-sessions.ts`) + `pnpm db:migrate`;
  nový `NOT NULL` sloupec jen s `DEFAULT` (viz paměť o 23502 na produkci).
- Czech copy genderově neutrální (DESIGN.md).

## Approaches (jak se HTML dostane do Tappky)

| | Přístup | Trade-off |
|---|---|---|
| **A — zvoleno** | Vložit kód do pole; uložit do nového sloupce `interactive_html` na řádku přípravy (limit ~500 KB) | Nejméně kroků (Claude → Copy → Ctrl+V), verzuje se s přípravou, stávající RLS. Limit velikosti — obrázky jen odkazem. |
| B | Nahrát `.html` soubor do Storage, nová tabulka artefactů | Velké soubory, malý řádek. Ale extra krok „stáhnout soubor" — přesně ten tření, kvůli kterému vznikají odkazy; nový bucket. |
| C | Obojí | Dvojnásobné UI a testy; dává smysl jen pokud A nestačí. |

Zvoleno A (Ondřej přenechal volbu, rozhodnutí Claude). Ukládání stavu:
**jedna řádka per (TS, člověk)** s celým snapshotem `localStorage`, nikoli
řádky per klíč — data jsou soukromá a zapisuje je jediný člověk, takže
konflikty neřešíme (poslední zápis vyhrává).

## Design

### 1. Data

**`training_session_preparations`** — nové sloupce:

```ts
export const preparationKind = pgEnum("preparation_kind", ["rich", "interactive"])

kind: preparationKind().default("rich").notNull(),   // DEFAULT → bezpečné pro existující řádky
interactiveHtml: text("interactive_html"),
// checks
check("preparations_interactive_html_check",
  sql`kind = 'rich' OR (interactive_html IS NOT NULL AND octet_length(interactive_html) BETWEEN 1 AND 512000)`),
```

- `content_json` / `content_text` zůstávají a u interaktivního druhu nesou
  **shrnutí** (povinné). Publikace, statistiky, kalendář se nemění.
- Uložení jako `rich` posílá `interactiveHtml: null` → sloupec se vymaže
  (rozhodnutí Claude; přepínač před uložením upozorní, viz UI).

**Nová tabulka `training_session_preparation_state`**:

```ts
export const trainingSessionPreparationState = pgTable("training_session_preparation_state", {
  trainingSessionId: uuid("training_session_id").notNull(),  // FK → training_sessions, cascade
  profileId: uuid("profile_id").notNull(),                   // FK → profiles, cascade
  data: jsonb().default({}).notNull(),                       // { [key]: string } — snapshot localStorage
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }).defaultNow().notNull(),
}, (table) => [
  primaryKey({ columns: [table.trainingSessionId, table.profileId] }),
  check("preparation_state_data_size_check", sql`pg_column_size(data) <= 131072`),
  // RLS (všechny se plným using/withCheck):
  //  select / delete: profile_id = current_profile_id()
  //  insert / update: profile_id = current_profile_id()
  //                   AND (training_session_id IN PUBLISHED_PREPARATION_SESSION_IDS
  //                        OR training_session_id IN OWN_TEAM_SESSION_IDS OR is_admin())
]).enableRLS()
```

- FK na TS (ne na přípravu): stav přežije úpravy HTML i přepnutí druhu;
  smaže se se smazáním TS nebo profilu. Oprava překlepu v HTML nikomu
  nesmaže odpovědi; artefact musí zvládat chybějící klíče (řekne prompt).
- Limit 100 KB na snapshot vynucuje API (přesně, v bajtech JSONu);
  CHECK 128 KB je pojistka.

### 2. API

`src/app/api/training-sessions/[id]/preparation/route.ts` (PUT) — vstup:

```ts
preparationInputSchema = z.object({
  contentJson: contentJsonSchema,
  kind: z.enum(["rich", "interactive"]).default("rich"),
  interactiveHtml: z.string().max(512_000).nullable().default(null),
})
```

Validace (server, sdílené funkce z `src/lib/training-sessions/`):

- `findBlockedClaudeLink(contentJson)` — jakýkoli odkaz (link mark i holá URL)
  na host `claude.ai`, `*.claude.ai`, `claude.site`, `*.claude.site` → 422
  `„Odkazy na Claude do přípravy vložit nejde. …"`. Platí pro oba druhy.
  (Rozhodnutí Claude: blokuje se celá doména, i sdílené chaty — také
  vyžadují přihlášení nebo mizí.)
- `kind = "interactive"`:
  - `interactiveHtml` neprázdné a vypadá jako HTML (obsahuje `<` tag, ne holou
    URL) → jinak 422 „Vlož kód stránky, ne odkaz".
  - `interactiveHtml` nesmí obsahovat URL `claude.ai` / `claude.site` jako
    *celý* obsah (pokrývá výše uvedené pravidlo).
  - shrnutí: `contentText` bez URL ≥ `LINK_ONLY_MEANINGFUL_TEXT_MIN_LENGTH`
    (50) → jinak 422 „Doplň krátké shrnutí přípravy".
- `kind = "rich"`: beze změny (varování „jen odkaz" je jen na klientu).
- Prázdný dokument + `rich` = žádná příprava (jako dnes).

Nová route `src/app/api/training-sessions/[id]/preparation/state/route.ts`:

| Metoda | Co dělá |
|---|---|
| `GET` | `{ data: Record<string,string> }` vlastního stavu (prázdný objekt když chybí) |
| `PUT` | body `{ data: Record<string,string> }`; zod: ≤ 500 klíčů, klíč ≤ 200 znaků, hodnoty string, `JSON.stringify(data)` ≤ 100 KB (bajty). Upsert přes `context.supabase` (`onConflict: training_session_id,profile_id`). Druh přípravy nekontroluje — náhled v editoru ukládá stav i před prvním uložením interaktivní přípravy; přístup hlídá RLS. |
| `DELETE` | smaže vlastní stav („Začít znovu") |

Vše přes `requireTsApiContext()` + RLS; `profile_id` vždy z kontextu.

### 3. Sandbox (`ArtifactFrame`, client component)

`src/components/training-sessions/interactive/artifact-frame.tsx`

```html
<iframe sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
        srcdoc="…" title="Interaktivní příprava" />
```

- Bez `allow-same-origin` (opaque origin), `allow-forms`, `allow-top-navigation`,
  `allow-modals`. `allow-popups*` aby odkazy na zdroje šly otevřít v novém
  panelu (rozhodnutí Claude; top-navigation zůstává zakázaná).
- `srcdoc` staví čistá funkce `buildArtifactSrcdoc({ html, state, theme })`
  (`src/lib/training-sessions/interactive/srcdoc.ts`): vloží **prelude** jako
  první obsah `<head>` (případně obalí fragment do kostry dokumentu):
  1. `<meta http-equiv="Content-Security-Policy">`:
     `default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://unpkg.com; style-src 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; font-src https://fonts.gstatic.com data:; img-src https: data: blob:; media-src https:; frame-src https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com; connect-src 'none'; form-action 'none'; base-uri 'none'`
     (`unsafe-eval` kvůli Babel/React buildům artefactů; v opaque originu
     neškodí. `img-src https:` je teoretický kanál ven, ale artefact zná jen
     data daného člověka a žádnou identitu — přijatelné.)
  2. `<style>` s `:root { --tappka-*: … }` a `color-scheme`.
  3. inline shim (`src/lib/training-sessions/interactive/shim.ts`, serializovaný
     do stringu) s inline počátečním stavem a tématem.
- Escapování vkládaných dat: `JSON.stringify` + `<` → `<`, U+2028/2029.
  Unit test na `</script>` v hodnotách.
- **Výška**: shim pozoruje `document.documentElement` (`ResizeObserver`) a
  posílá `tappka:resize { height }`; rodič nastaví výšku, clamp 160–20 000 px.
- **Overflow**: shim hlásí `tappka:overflow { scrollWidth, clientWidth }`;
  editorový náhled ukáže varování „Stránka se nevejde na šířku mobilu".
- **Zprávy**: rodič přijímá jen `event.source === iframe.contentWindow`,
  `type` z allowlistu, payload přes zod. Nic jiného nedělá.

### 4. Shim (běží v iframe)

```js
const data = new Map(Object.entries(INITIAL_STATE))
const store = { getItem, setItem, removeItem, clear, key, get length() }  // jako Storage
Object.defineProperty(window, "localStorage", { value: store, configurable: true })
window.tappka = { version: 1, theme: THEME }
```

- `setItem` hodí `DOMException("QuotaExceededError")` nad 100 KB snapshot
  (stejné chování jako skutečný `localStorage`).
- Po změně: debounce 300 ms → `parent.postMessage({ type: "tappka:storage", data })`.
- `sessionStorage`, IndexedDB, cookies zůstávají nedostupné (prompt to říká).
- Téma: `tappka:theme { tokens, mode }` z rodiče → přepíše `--tappka-*`
  na `:root`, nastaví `data-tappka-mode`, vyvolá `window` event `tappka:theme`.
- **Ověřit v plánu jako první krok (spike)**: že stínování
  `window.localStorage` funguje v Safari/iOS, Chrome a Firefoxu v
  sandboxovaném `srcdoc`. Fallback, pokud ne: `window.tappka.storage` se
  stejným API a prompt řekne `const store = window.tappka?.storage ?? localStorage`.

### 5. Ukládání stavu (rodič)

`src/components/training-sessions/interactive/use-preparation-state.ts`

- Počáteční stav se načte na serveru (stránka TS, select vlastní řádky) a
  inlinuje do `srcdoc` — žádné bliknutí prázdného stavu.
- `tappka:storage` → debounce 1 s → `PUT /preparation/state`. Při `pagehide`
  / `visibilitychange=hidden` flush přes `fetch(…, { keepalive: true })`, pokud
  body < 60 KB; jinak běžný fetch.
- Chyba ukládání: jeden `toast.error("Odpovědi se nepodařilo uložit")`, další
  změna zkusí znovu.
- Mezi zařízeními vyhrává poslední zápis; čerstvý stav se načte při
  otevření stránky (bez živé synchronizace).
- **Začít znovu**: tlačítko pod rámem → `AlertDialog` → `DELETE` → remount
  rámu s prázdným stavem.
- `srcdoc` se **nestaví znovu** při každé změně stavu (jinak by se artefact
  restartoval) — jen při změně HTML nebo resetu. Téma jde zprávou.

### 6. Téma

`src/lib/training-sessions/interactive/theme.ts` — při mountu přečte z
`getComputedStyle(document.documentElement)` tokeny `--background`,
`--foreground`, `--card`, `--card-foreground`, `--muted`,
`--muted-foreground`, `--primary`, `--primary-foreground`, `--border`,
`--radius`, `--success`, `--warning`, `--destructive` a font family, a předá je
jako `--tappka-background` atd. `MutationObserver` na `<html>`
(`class`, `data-palette`, `data-shade`) → `tappka:theme`. Funguje se všemi
paletami a světlým/tmavým/tlumeným režimem.

### 7. UI — editor (`PreparationPanel`, `canEdit`)

```
Příprava
[ Text | Interaktivní ]                       ← ToggleGroup (src/components/ui/toggle-group.tsx)

── Interaktivní ──────────────────────────────────────────
 1  Vytvoř stránku se svou AI
    Zkopíruj prompt, doplň, o čem má příprava být, a pošli ho AI.
    [ Zkopírovat prompt pro AI ]

 2  Vlož kód stránky
    ┌ textarea (monospace, 12 řádků) ───────────────┐
    └───────────────────────────────────────────────┘
    38 KB z 500 KB

 3  Krátké shrnutí
    Uvidí ho všichni ve vyhledávání, ve zprávě do Teams a jako záložní text.
    [ Tiptap editor ]

 Náhled                               [ Počítač | Mobil ]
 ┌ ArtifactFrame ─────────────────────────────────┐
 └────────────────────────────────────────────────┘
 ⚠ Stránka se nevejde na šířku mobilu   (jen když hlásí overflow)

                                              [ Uložit ]
```

- Náhled používá **neuložené** HTML, ale skutečný (perzistentní) stav
  facilitátora — facilitace si tak kvíz rovnou vyzkouší.
  Mobil = rám šířky 375 px.
- Přepnutí Interaktivní → Text s neprázdným HTML: `AlertDialog`
  „Interaktivní stránka se při uložení smaže" (pokračovat / zrušit).
- Claude odkaz (oba druhy): inline `role="alert"` pod editorem s textem
  „Odkaz na Claude po přihlášení ostatním nefunguje a časem zmizí. Vlož sem
  rovnou obsah – u interaktivní stránky její kód." a uložení skončí chybou
  (tlačítko zůstává aktivní, server vrací 422 → toast).
- Druh `rich`: dnešní chování včetně nudge a dialogu „Uložit jen odkaz",
  kromě Claude odkazů, kde dialog nenabízí „Uložit jen odkaz".
- Draft recovery (`useEditorDraft`) rozšířit o `kind` a `interactiveHtml`.
- Ctrl+S funguje jen mimo iframe (klávesy v iframe nebublají) — v pořádku.

### 8. UI — zobrazení (`!canEdit` a stránka TS)

```
Příprava                                              [kopírovat]
<shrnutí — TiptapRenderer>

┌ Interaktivní příprava · Tvoje odpovědi vidíš jen ty ──────┐
│  ArtifactFrame (plná šířka, auto výška)                     │
└─────────────────────────────────────────────────────────────┘
                                         [ Začít znovu ]
```

- Štítek nad rámem odlišuje obsah od facilitace od UI Tappky (proti
  phishingu uvnitř rámu).
- Kopírování přípravy (`CopyPreparationButton`) kopíruje shrnutí + řádek
  „Interaktivní část je v Tappce: <URL TS>".
- Prázdné stavy, statistiky, kalendář, Teams beze změny (stojí na shrnutí).
- Data stránky: detail query přidá `kind, interactive_html`
  (`src/lib/training-sessions/types.ts:60`); seznamy dál jen `published_at`.

### 9. Prompt pro AI

`src/lib/training-sessions/interactive/ai-prompt.ts` — konstanta
`TAPPKA_PROMPT_VERSION = 1` a `buildAiPrompt({ topic })`. Česky, obsah:

- Výstup: **(a)** jeden kompletní HTML soubor v jednom code blocku,
  **(b)** krátké shrnutí přípravy v markdownu (3–6 vět / odrážek).
- Vše inline; skripty a styly jen z cdnjs.cloudflare.com, cdn.jsdelivr.net,
  unpkg.com, Google Fonts. Žádné `fetch`, formuláře s odesíláním, `alert`.
- Barvy výhradně přes `var(--tappka-background)`, `--tappka-foreground`,
  `--tappka-card`, `--tappka-muted`, `--tappka-muted-foreground`,
  `--tappka-primary`, `--tappka-primary-foreground`, `--tappka-border`,
  `--tappka-radius` (+ fallbacky, aby stránka fungovala i mimo Tappku);
  reagovat na světlý i tmavý režim.
- Mobile-first, funguje od 320 px, žádné pevné šířky, žádný vodorovný scroll,
  ovládání palcem (cíle ≥ 44 px).
- Ukládání: `localStorage` normálně funguje a ukládá se každému člověku zvlášť
  (i mezi zařízeními); jen stringy (`JSON.stringify`), max 100 KB, vždy
  počítat s chybějícím klíčem; žádný `sessionStorage`/IndexedDB/cookies.
  Prefix klíčů dle aktivity (`kviz:`, `checklist:` …).
- Obrázky jen odkazem (https), nikdy base64 (limit 500 KB).
- Texty česky, genderově neutrálně (dvojtečka `facilitátor:ka`, neutralizace).
- Téma TS: `{topic}` + místo pro vlastní zadání.

### 10. Dotčené soubory (orientačně)

- `db/schema/training-sessions.ts` — enum, sloupce, nová tabulka, RLS.
- `src/lib/training-sessions/validation.ts`, `preparation-links.ts`
  (`findBlockedClaudeLink`), `types.ts`.
- `src/app/api/training-sessions/[id]/preparation/route.ts`, nová `state/route.ts`.
- `src/lib/training-sessions/interactive/{srcdoc,shim,theme,ai-prompt}.ts`.
- `src/components/training-sessions/interactive/{artifact-frame,interactive-preparation-editor,use-preparation-state}.tsx`.
- `src/components/training-sessions/preparation-panel.tsx`,
  `copy-preparation-button.tsx`, `src/app/(main)/ts/[id]/page.tsx`.

### 11. Testy

- **Unit**: `buildArtifactSrcdoc` (prelude první v `<head>`, fragment bez
  `<head>`, escapování `</script>` a U+2028), `findBlockedClaudeLink`
  (link mark, holá URL, subdomény, `notclaude.ai` neblokuje), validace
  vstupů přípravy a stavu (limity), `buildAiPrompt`.
- **Component**: `ArtifactFrame` ignoruje zprávy z jiného `source` a neznámé
  typy; přepínač druhů; Claude odkaz blokuje „Uložit jen odkaz".
- **Integration (RLS)**: nikdo nečte cizí stav; nelze zapsat s cizím
  `profile_id`; zápis jen u viditelné TS; CHECK na HTML a velikost stavu;
  default `kind = 'rich'` pro existující řádky.
- **E2E**: facilitace vloží HTML + shrnutí → uloží; člověk z týmu
  zaškrtne položku → reload → stav drží; jiný člověk stav nevidí;
  Claude odkaz nejde uložit.

## Rollout

1. Spike: stínování `localStorage` v sandboxu napříč prohlížeči (Safari/iOS).
2. Schéma + migrace (`pnpm db:migrate`, zkontrolovat DROPy) + RLS testy.
3. API + validace (včetně Claude bloku — ten jde nasadit i samostatně).
4. Sandbox, shim, téma, stav.
5. Editor + zobrazení + prompt.
6. Ověřit světlý/tmavý/tlumený režim a palety, mobil.

## Navazující práce (mimo v1)

- Vkládání markdownu do textového editoru (nadpisy, seznamy, tučné) — dnes
  se převádějí jen tabulky (`tiptap-editor.tsx:176`).
- Sdílená data (hlasování, počty), výsledky pro facilitaci, `config` a
  editační režim facilitace, téma celé stránky TS z manifestu artefactu.

## Rozhodnutí Claude k ověření

- Varianta A (vložení kódu, sloupec na přípravě, 500 KB).
- Povinné shrnutí u interaktivního druhu (min. 50 znaků bez URL).
- Blok celé domény `claude.ai` / `claude.site`, včetně sdílených chatů.
- Stav navázaný na TS, přežije úpravy HTML; poslední zápis vyhrává.
- `allow-popups` pro odkazy na zdroje; CSP s `unsafe-eval` a `img-src https:`.
- Uložení jako Text smaže interaktivní HTML (s upozorněním).
- Náhled v editoru používá skutečný stav facilitátora.
