/** localStorage key of the shared checklist: an array of finished task ids, saved per person by Tappka. */
export const CHECKLIST_STORAGE_KEY = "tappka:checklist"

/** The line the AI replaces with the real tasks; everything else in the block stays verbatim. */
export const CHECKLIST_ITEMS_PLACEHOLDER = `var CHECKLIST = [
    { id: "precti-kapitolu-4", text: "Přečti si 4. kapitolu knihy", detail: "Asi 20 minut. Stačí hlavní myšlenky.", link: "https://example.com/kapitola-4" },
    { id: "priprav-otazku", text: "Připrav si jednu otázku do diskuze" },
    { id: "uvod-pro-crossy", text: "Projdi si krátký úvod do tématu", for: ["klic-cloveka"] }
  ];`

/**
 * The preparation checklist every interactive page starts with. Same markup,
 * look and storage everywhere, so people recognise it and their ticks are
 * saved (Tappka stores localStorage per person, across devices). Ids, not
 * positions, are saved — facilitators can reword or reorder tasks without
 * resetting anyone's progress.
 */
export const CHECKLIST_SNIPPET = `<!-- TAPPKA CHECKLIST v2 — vlož beze změny, uprav jen pole CHECKLIST -->
<section class="tappka-checklist" aria-labelledby="tappka-checklist-title">
  <div class="tappka-checklist__head">
    <h2 id="tappka-checklist-title">Co mám před TS splnit</h2>
    <span class="tappka-checklist__count" aria-live="polite"></span>
  </div>
  <div class="tappka-checklist__bar" role="progressbar" aria-label="Splněno" aria-valuemin="0" aria-valuemax="100"><div></div></div>
  <ul class="tappka-checklist__list"></ul>
  <p class="tappka-checklist__done" hidden>Hotovo, máš všechno připravené.</p>
  <p class="tappka-checklist__readonly" hidden></p>
</section>
<style>
  .tappka-checklist { background: var(--tappka-card, #fff); color: var(--tappka-card-foreground, #2b211c); border: 1px solid var(--tappka-border, #e7ddd3); border-radius: var(--tappka-radius, 0.5rem); padding: 16px; margin: 0 0 16px; font-family: var(--tappka-font, Roboto, system-ui, sans-serif); }
  .tappka-checklist__head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
  .tappka-checklist__head h2 { font-size: 1.05rem; margin: 0; }
  .tappka-checklist__count { font-size: 0.85rem; color: var(--tappka-muted-foreground, #6b5e55); white-space: nowrap; }
  .tappka-checklist__bar { height: 6px; border-radius: 999px; background: var(--tappka-muted, #f3ede7); overflow: hidden; margin: 10px 0 4px; }
  .tappka-checklist__bar > div { height: 100%; width: 0; background: var(--tappka-primary, #c2410c); transition: width .3s ease; }
  .tappka-checklist__list { list-style: none; margin: 0; padding: 0; }
  .tappka-checklist__item { border-top: 1px solid var(--tappka-border, #e7ddd3); }
  .tappka-checklist__item:first-child { border-top: 0; }
  .tappka-checklist__label { display: flex; gap: 12px; align-items: flex-start; min-height: 44px; padding: 10px 0; cursor: pointer; }
  .tappka-checklist__label input { width: 22px; height: 22px; margin: 1px 0 0; flex-shrink: 0; accent-color: var(--tappka-primary, #c2410c); cursor: pointer; }
  .tappka-checklist__text { font-weight: 500; line-height: 1.4; }
  .tappka-checklist__detail { display: block; font-weight: 400; font-size: 0.875rem; color: var(--tappka-muted-foreground, #6b5e55); margin-top: 2px; }
  .tappka-checklist__link { display: inline-block; font-size: 0.875rem; color: var(--tappka-primary, #c2410c); margin: -4px 0 10px 34px; }
  .tappka-checklist__item.is-done .tappka-checklist__text { text-decoration: line-through; color: var(--tappka-muted-foreground, #6b5e55); }
  .tappka-checklist__done { margin: 8px 0 0; font-size: 0.9rem; color: var(--tappka-success, #15803d); font-weight: 500; }
  .tappka-checklist__readonly { margin: 8px 0 0; font-size: 0.85rem; color: var(--tappka-muted-foreground, #6b5e55); }
  .tappka-checklist__tag { display: inline-block; margin-left: 6px; padding: 0 8px; border-radius: 999px; font-size: 0.75rem; font-weight: 500; background: var(--tappka-muted, #f3ede7); color: var(--tappka-muted-foreground, #6b5e55); vertical-align: 1px; }
  .tappka-checklist__label input:disabled { cursor: not-allowed; }
  .tappka-checklist :focus-visible { outline: 2px solid var(--tappka-primary, #c2410c); outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) { .tappka-checklist__bar > div { transition: none; } }
</style>
<script>
(function () {
  ${CHECKLIST_ITEMS_PLACEHOLDER}
  var KEY = ${JSON.stringify(CHECKLIST_STORAGE_KEY)};
  var root = document.querySelector(".tappka-checklist");
  if (!root) return;
  var ids = CHECKLIST.map(function (item) { return item.id; });
  // Who is looking, and whose version is shown (Tappka's switcher). Outside Tappka both are null.
  function me() { var t = window.tappka; return t && t.viewer ? t.viewer.key : null; }
  function shown() { var t = window.tappka; return (t && t.perspective) || me(); }
  function readOnly() { return me() !== null && shown() !== me(); }
  function visible() {
    var key = shown();
    return CHECKLIST.filter(function (item) { return !item.for || key === null || item.for.indexOf(key) >= 0; });
  }
  function firstName(key) {
    var people = (window.tappka && window.tappka.people) || [];
    for (var i = 0; i < people.length; i++) if (people[i].key === key) return people[i].firstName;
    return key;
  }
  if (CHECKLIST.some(function (item) { return item.for; }) && window.tappka && window.tappka.personalize) window.tappka.personalize();
  var done = [];
  try { done = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { done = []; }
  if (!Array.isArray(done)) done = [];
  done = done.filter(function (id) { return ids.indexOf(id) >= 0; });

  function save() { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) {} }

  function render() {
    var list = root.querySelector(".tappka-checklist__list");
    list.textContent = "";
    var items = visible();
    var locked = readOnly();
    items.forEach(function (item) {
      var isDone = done.indexOf(item.id) >= 0;
      var li = document.createElement("li");
      li.className = "tappka-checklist__item" + (isDone ? " is-done" : "");
      var label = document.createElement("label");
      label.className = "tappka-checklist__label";
      var box = document.createElement("input");
      box.type = "checkbox";
      box.checked = isDone && !locked;
      box.disabled = locked;
      box.addEventListener("change", function () {
        done = box.checked ? done.concat([item.id]) : done.filter(function (id) { return id !== item.id; });
        save();
        render();
      });
      var text = document.createElement("span");
      text.className = "tappka-checklist__text";
      text.textContent = item.text;
      if (item.for && !locked) {
        var tag = document.createElement("span");
        tag.className = "tappka-checklist__tag";
        tag.textContent = "jen pro tebe";
        text.append(tag);
      }
      if (item.detail) {
        var detail = document.createElement("span");
        detail.className = "tappka-checklist__detail";
        detail.textContent = item.detail;
        text.append(detail);
      }
      label.append(box, text);
      li.append(label);
      if (item.link) {
        var a = document.createElement("a");
        a.className = "tappka-checklist__link";
        a.href = item.link;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = "Otevřít";
        li.append(a);
      }
      list.append(li);
    });
    var finished = locked ? 0 : items.filter(function (item) { return done.indexOf(item.id) >= 0; }).length;
    var pct = items.length ? Math.round((finished / items.length) * 100) : 0;
    var bar = root.querySelector(".tappka-checklist__bar");
    bar.firstElementChild.style.width = pct + "%";
    bar.setAttribute("aria-valuenow", String(pct));
    root.querySelector(".tappka-checklist__count").textContent = finished + " z " + items.length;
    root.querySelector(".tappka-checklist__done").hidden = locked || finished !== items.length || items.length === 0;
    var note = root.querySelector(".tappka-checklist__readonly");
    note.hidden = !locked;
    note.textContent = locked ? "Prohlížíš úkoly pro: " + firstName(shown()) + ". Odškrtávat můžeš jen ve své verzi." : "";
  }
  render();
  window.addEventListener("tappka:perspective", render);
})();
</script>
<!-- /TAPPKA CHECKLIST -->`
