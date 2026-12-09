---
name: qbox-script
description: >-
  Builds FiveM resources for Qbox (qbx_core) with the ox stack — ox_lib,
  ox_target, ox_inventory, oxmysql — and the k4 NUI look (Poppins, translucent
  near-black surfaces, gold accent). Use when
  creating a new Qbox/QBX resource or script, converting a QBCore/ESX script to
  Qbox, adding a job/robbery/shop/minigame/admin system, wiring lib.callback,
  lib.points, lib.zones, ox_target or ox_inventory, writing an fxmanifest for a
  qbx resource, adding oxmysql queries, or building a NUI panel or HUD overlay
  in the k4 visual language (Poppins, rgba(18,20,24,.92) panels, hairline white
  borders, #e8b64b gold accent, inline SVG icons).
  Also for reviewing an existing resource against Qbox conventions.
version: 1.2.0
user-invocable: true
argument-hint: "[new|convert|ui|review] [resource-name or path]"
license: MIT
metadata:
  framework: qbox (qbx_core)
  stack: ox_lib, ox_target, ox_inventory, oxmysql
---

# Qbox Script Builder (k4 look)

Build resources on one consistent stack: `qbx_core` for the framework,
the `ox` family for everything else, Lua 5.4, config as a returned module,
`lib.*` instead of hand-rolled helpers, and a NUI in the k4 visual language.

**This skill is self-contained.** `reference/` and `templates/` carry the whole
design system and every convention — do not go hunting for other resources on
disk to copy from. If the resource you are editing already has its own house
style, that file wins; otherwise use what is here.

## Modes

| Mode | Meaning |
|---|---|
| `new <name>` | Scaffold a full resource from `templates/resource/` |
| `convert <path>` | Port a QBCore/ESX resource to Qbox + ox |
| `ui <name>` | Add or restyle a NUI page using `templates/ui/` |
| `review <path>` | Audit a resource against `reference/checklist.md` |

No mode given: infer from the request; default to `new`.

## Workflow for `new`

1. **Ask only what changes the code.** Resource name (prefix `k4-` if the user
   keeps that convention), what it does, and whether it needs: a database
   table, a NUI page, ox_target interactions, ox_inventory items, admin
   commands. Everything else takes a default.
2. **Copy the templates**, do not retype them. Delete the parts the resource
   does not need — an unused `html/` folder or empty `server/` file is a smell.
3. **Read `reference/qbox-api.md` before writing any framework call.** Getting
   the player object, money, job checks and metadata wrong is the single most
   common failure. Do not guess an export name.
4. **Read `reference/ox-lib.md`** for callbacks, points, zones, notify,
   progressbar, context menus, commands and locales.
5. **NUI only when a `lib.*` menu genuinely cannot do it.** An item picker, a
   quantity prompt, a confirmation — those are `lib.registerContext` /
   `lib.inputDialog` / `lib.progressBar`, not a web page. Build a page for
   HUD overlays, dashboards, tablets and stat-heavy menus. When you do, follow
   `reference/ui-style.md` and start from `templates/ui/overlay.html` or
   `templates/ui/panel.html`.
6. **Run `reference/checklist.md`** over the result before reporting done.

## Hard rules

- `fx_version 'cerulean'`, `game 'gta5'`, `lua54 'yes'` — always.
- `'@ox_lib/init.lua'` first in `shared_scripts`. `'@oxmysql/lib/MySQL.lua'`
  first in `server_scripts`. `ox_lib 'locale'` with `locales/*.json` at the
  resource root.
- Config is `local Config = {}` … `return Config` in `config/config.lua`,
  loaded with `local Config = require 'config.config'`. Module-scoped — never a
  global `Config`, which collides across resources. In a merged resource the
  require path starts at the app's subfolder: `require '<app>.config.config'`.
- Notify through `exports.qbx_core:Notify`, behind a local `notify()` helper.
- Callbacks in the callback form: `lib.callback(name, false, fn, ...)`.
- Never trust the client. Anything that grants money, items, XP or a job is
  decided server-side; the client only asks. Validate distance server-side for
  any position-bound action.
- No `while true do Wait(0)` unless something is drawn that frame. Use
  `lib.points`, `lib.zones`, `ox_target`, or a state-based loop that sleeps
  1000ms when idle.
- All player-facing strings go through `locales/` + `lib.locale()`. Keep an
  `en.json`; add `pt.json` when the user writes Portuguese.
- Cache handles: `cache.ped`, `cache.vehicle`, `cache.serverId` from ox_lib —
  not `PlayerPedId()` in a loop.
- Every server event that a client can trigger is validated: the source's
  player object must exist, and the payload is re-checked, never used raw.

## Style

Comments are Portuguese, identifiers and log strings English. Comments explain
*why* (a security check, a legacy behaviour, a load-order requirement), never
what the line does. 4-space indent, trailing commas in multi-line tables.
Match the surrounding file over anything written here.

## Merged resources

Some servers ship one resource holding several apps, each in its own subfolder
behind a single `fxmanifest.lua`. When the target is shaped like that:

- append scripts to the right block and respect any load-order comments — a
  bridge or framework file that must load first usually says so;
- require paths start at the app's subfolder (`require '<app>.config.config'`);
- if the resource routes NUI through a shared page, send messages with its
  wrappers rather than raw `SendNUIMessage` / `SetNuiFocus`;
- register new html and assets under `files {}`.

A standalone resource uses the raw NUI calls and its own manifest — that is
what `templates/resource/` is.

## Reference

- `reference/qbox-api.md` — qbx_core exports, player object, jobs, money, metadata
- `reference/ox-lib.md` — lib.callback, points, zones, notify, progress, context, commands
- `reference/ox-integrations.md` — ox_target, ox_inventory, oxmysql patterns
- `reference/ui-style.md` — the k4 visual language: tokens, panel/overlay anatomy, NUI messaging
- `reference/checklist.md` — pre-delivery audit
- `templates/resource/` — copy-ready resource skeleton
- `templates/ui/overlay.html` — HUD overlay: label, percentage, glowing bar
- `templates/ui/panel.html` — full panel: backdrop, header, tabs, cards, list, footer
