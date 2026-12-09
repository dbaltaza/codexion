# qbox-script skill

A Claude Code skill for building FiveM resources on Qbox (`qbx_core`) with the
ox stack, in the k4 house style: Poppins, translucent near-black surfaces,
hairline white borders and a gold accent. Self-contained — the design system
and every convention live in this folder.

## Install

Symlink or copy this folder into a skills directory:

```bash
ln -s "$PWD" ~/.claude/skills/qbox-script
```

Then invoke it with `/qbox-script new k4-something`, or just describe the
resource you want — the description triggers it automatically.

## Contents

- `SKILL.md` — the instructions Claude follows
- `reference/` — qbx_core API, ox_lib patterns, ox_target/ox_inventory/oxmysql,
  the k4 NUI design system, and a pre-delivery checklist
- `templates/resource/` — copy-ready resource skeleton
- `templates/ui/overlay.html` — HUD overlay: label, percentage, glowing bar
- `templates/ui/panel.html` — full panel: backdrop, header, tabs, cards, list, footer
