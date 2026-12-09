# Pre-delivery checklist

Run every line before telling the user the resource is done.

## Manifest
- [ ] `fx_version 'cerulean'`, `game 'gta5'`, `lua54 'yes'`
- [ ] `'@ox_lib/init.lua'` is the first shared script
- [ ] `'@oxmysql/lib/MySQL.lua'` is the first server script (only if SQL is used)
- [ ] `ox_lib 'locale'` present and `locales/*.json` sits at the resource root
- [ ] every `require`d config and every NUI file is listed in `files`
- [ ] `dependencies` names what is actually used, nothing more

## Security
- [ ] no client event grants money, items, XP or a job
- [ ] every `lib.callback.register` starts by resolving and nil-checking the player
- [ ] position-bound actions re-check distance server-side
- [ ] prices, rewards and drop tables live in the config, never sent by the client
- [ ] all SQL uses `?` placeholders
- [ ] admin paths use ACE (`restricted = 'group.x'`), not a config list

## Performance
- [ ] no `while true do Wait(0)` that is not drawing this frame
- [ ] proximity handled by `lib.points`, `lib.zones` or `ox_target`
- [ ] `cache.ped` / `cache.vehicle` instead of `PlayerPedId()` in loops
- [ ] no database call inside a loop, `nearby`, or `canInteract`
- [ ] idle resmon under ~0.01ms — say so if you could not measure it

## Cleanup
- [ ] `onResourceStop` clears NUI focus, target zones, blips and peds it created
- [ ] state is flushed to the database on stop and on player logout

## Polish
- [ ] every player-facing string goes through `locale()`; `en.json` complete
- [ ] notify calls pass a `kind` (`'success'` / `'error'` / `'inform'`), never bare
- [ ] NUI (if any) matches `ui-style.md`: Poppins, the k4 tokens, gold accent,
      inline SVG icons, one single `index.html`
- [ ] NUI guards on `data.action` before reading the payload (router safety)
- [ ] panel starts hidden, closes on ESC and on the header icon button
- [ ] `config/config.lua` is commented well enough that the user never edits Lua logic
- [ ] `README.md` lists dependencies, install steps, SQL, and every export/event

## Report honestly
State clearly what was not tested — nothing here can be verified without a
running server, so do not claim it works, claim what was checked.
