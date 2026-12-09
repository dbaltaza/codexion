# The k4 look (NUI)

Everything needed to build this UI is in this file and in `templates/ui/`.
Nothing else has to exist on disk — do not go looking for other resources to
copy from.

This is **not** the ox_lib/Mantine look. It is darker, softer and warmer:
translucent near-black surfaces, hairline white borders, Poppins at heavy
weights, a gold accent, generous radii, and one short pop-in animation.

## Two variants

| Variant | Use for | Template |
|---|---|---|
| **Overlay** | HUD bars, capture progress, timers — drawn over gameplay, never takes focus | `templates/ui/overlay.html` |
| **Panel** | Menus, dashboards, tablets — takes NUI focus, dims the game behind a backdrop | `templates/ui/panel.html` |

Both are a **single `index.html`** with an inline `<style>` and inline
`<script>`. Split into `style.css` / `script.js` only once the UI grows past a
few hundred lines. Whatever the split, every file must be listed in `files {}`.

## Tokens — panel variant

Copy this block verbatim into every panel.

```css
@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap');

:root {
    --bg:        rgba(18, 20, 24, 0.92);   /* panel body */
    --panel:     rgba(30, 33, 39, 0.72);   /* card / section */
    --panel-2:   rgba(42, 46, 54, 0.55);   /* tab strip, icon button */
    --line:      rgba(255, 255, 255, 0.07);
    --line-2:    rgba(255, 255, 255, 0.12);
    --txt:       #f4f5f7;
    --muted:     #9aa0ab;
    --muted-2:   #6b7280;
    --gold:      #e8b64b;                  /* the k4 accent */
    --gold-soft: rgba(232, 182, 75, 0.14);
    --green:     #6ee7a8;
    --green-soft:rgba(110, 231, 168, 0.13);
    --red:       #ef6d6d;
    --silver:    #c7cdd6;
    --bronze:    #d08a4e;
}
```

Base rules that go with it:

```css
* { margin: 0; padding: 0; box-sizing: border-box; font-family: 'Poppins', system-ui, sans-serif; }

html, body {
    width: 100%; height: 100%;
    overflow: hidden;
    background: transparent;          /* the game stays visible */
    color: var(--txt);
    user-select: none;
    -webkit-font-smoothing: antialiased;
}
```

## Panel anatomy

```css
#backdrop {
    position: fixed; inset: 0;
    display: none; align-items: center; justify-content: center;
    background: radial-gradient(circle at 50% 30%, rgba(0,0,0,.35), rgba(0,0,0,.65));
}
#backdrop.show { display: flex; animation: fade .2s ease; }

.panel {
    width: min(1360px, 96vw);
    height: min(840px, 93vh);
    background: var(--bg);
    border: 1px solid var(--line-2);
    border-radius: 20px;
    box-shadow: 0 40px 120px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.05);
    display: flex; flex-direction: column; overflow: hidden;
    animation: pop .22s cubic-bezier(.2,.8,.3,1);
}

@keyframes fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes pop  { from { transform: translateY(14px) scale(.98); opacity: 0; } to { transform: none; opacity: 1; } }
```

- **Header**: `padding: 22px 26px 20px`, bottom `1px solid var(--line)`. Inside
  it, the title stack is `.eyebrow` (11px / 700 / uppercase / 2.5px tracking /
  `--muted-2`), `.title` (30px / 800 / `-.5px` tracking), `.season` (13px / 500
  / `--muted`).
- **Tabs**: a `--panel-2` strip with `padding: 5px; border-radius: 12px`; each
  tab 13px / 600, radius 9px, `--muted` until `.active` → `--txt` on
  `rgba(255,255,255,.06)` with `--line-2` border.
- **Icon buttons**: 40x40, radius 11px, `--panel-2`, `--line` border, SVG 17px.
- **Cards**: `--panel` on `--line`, radius 14px, padding 18px. Label 10.5px /
  900 / uppercase / 1.5px tracking; value 26px / 800; sub 12px `--muted`. A
  highlighted card is `linear-gradient(180deg, var(--gold-soft), rgba(232,182,75,.03))`
  with a `rgba(232,182,75,.28)` border and gold value.
- **Sections**: `--panel`, radius 16px, padding 20px, 18px gap.
- **Scrollbar**: 9px, thumb `rgba(255,255,255,.12)`, radius 9px, 2px
  transparent border with `background-clip: padding-box`.
- **Transitions**: `.16s`. Views cross-fade with `fade .18s ease`.

## Overlay anatomy

```css
#hud {
    position: absolute; top: 22px; left: 50%;
    transform: translateX(-50%) translateY(-14px);
    width: 22vw; min-width: 240px; max-width: 420px;
    opacity: 0;
    transition: opacity .25s ease, transform .25s ease;
    text-shadow: 0 1px 3px rgba(0, 0, 0, .8);   /* readable over any sky */
}
#hud.visible { opacity: 1; transform: translateX(-50%) translateY(0); }

.track {
    position: relative; width: 100%; height: 9px;
    border-radius: 999px;
    background: rgba(0, 0, 0, 0.637);
    border: 1px solid rgba(255, 255, 255, 0.2);
    box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.35);
    overflow: hidden;
}

#fill {
    position: absolute; inset: 0 auto 0 0;
    width: 0%; height: 100%; border-radius: 999px;
    background: #ffffffd7;
    box-shadow: 0 0 8px rgba(255, 255, 255, .45);
    transition: width .35s ease, background-color .35s ease, box-shadow .35s ease;
}
```

Overlay text is plain white at 15px, Poppins 700, with `tabular-nums` on any
number that ticks. The fill colour is set from Lua (gang colour, state colour)
and the glow is derived from it: `boxShadow = '0 0 8px ' + color + '80'`.

Overlays never take focus. `SetNuiFocus` stays false; there is no backdrop and
no close button.

## Icons

Inline SVG, 15–17px, `currentColor`, `opacity: .85` when inactive. No Font
Awesome and no icon font in these UIs — paste the path data into the HTML.

## Messaging

Flat payload with an `action` key; no nested `data` object:

```lua
SendNUIMessage({ action = 'show', label = zone.label, pct = pct, color = color })
SendNUIMessage({ action = 'hide' })
```

```js
window.addEventListener('message', (event) => {
    const data = event.data
    if (!data || !data.action) return

    if (data.action === 'show') { … }
    else if (data.action === 'hide') { … }
})
```

Always guard on `data.action` before touching the payload. A page can receive
messages it did not ask for — the browser posts its own, and a resource that
hosts several UIs in iframes behind a router will fan every message out to all
of them.

## When not to build this

`lib.registerContext`, `lib.registerMenu`, `lib.inputDialog`, `lib.alertDialog`
and `lib.progressBar` are already used throughout k4 and cost nothing. Simple
menus, item pickers and confirmations belong there: an item picker plus a
quantity prompt plus a progress bar is three `lib.*` calls and zero HTML.
Write a page when the UI is a persistent HUD element, or when there are stats,
tabs, or a lot of data on screen at once.
