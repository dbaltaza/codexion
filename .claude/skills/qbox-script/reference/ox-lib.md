# ox_lib patterns

`shared_scripts { '@ox_lib/init.lua' }` makes `lib` and `cache` global in the
resource. Nothing else needs importing.

## cache

```lua
cache.ped        -- current ped handle, kept fresh
cache.vehicle    -- vehicle handle or nil
cache.seat
cache.serverId
cache.playerId
```

React to changes instead of polling:

```lua
lib.onCache('vehicle', function(vehicle)
    if not vehicle then return end
end)
```

## Callbacks

```lua
-- server
lib.callback.register('k4-shop:server:buy', function(source, item, amount)
    local player = exports.qbx_core:GetPlayer(source)
    if not player then return false end
    -- validate everything here
    return true
end)

-- client — the k4 codebase uses the callback form, not await
lib.callback('k4-shop:server:buy', false, function(res)
    if res and res.ok then end
end, item, amount)
```

`lib.callback.await` also exists and blocks the calling thread; prefer the
callback form to match the rest of the codebase, and never call `await` inside
a draw loop.

## Notifications

The k4 resources notify through qbx_core, usually behind a one-line local
helper:

```lua
local function notify(msg, kind)
    exports.qbx_core:Notify(msg, kind or 'error')   -- 'success' | 'error' | 'inform'
end

notify(locale('not_enough_money'))
```

Server side the target comes first: `exports.qbx_core:Notify(source, msg, kind)`.

`lib.notify({ id = …, title = …, description = …, type = …, icon = … })` is
available and takes richer options; use it only when a resource already uses
it, so a single script does not mix both.

## Progress

```lua
if lib.progressCircle({
    duration = 6000,
    label = locale('cleaning'),
    position = 'bottom',
    useWhileDead = false,
    canCancel = true,
    disable = { move = true, car = true, combat = true },
    anim = { dict = 'amb@world_human_janitor@male@idle_a', clip = 'idle_a' }
}) then
    -- completed
else
    -- cancelled
end
```

`lib.progressBar` is the linear variant, same options.

## Points (cheap radius triggers — replaces distance loops)

```lua
for i, coords in ipairs(config.taskPoints) do
    lib.points.new({
        coords = coords,
        distance = 15.0,
        index = i,
        onEnter = function() end,
        onExit = function() end,
        nearby = function(self)     -- called each frame while inside
            DrawMarker(1, self.coords.x, self.coords.y, self.coords.z - 0.95, …)
        end
    })
end
```

Only `nearby` runs per frame, and only for players actually in range.

## Zones

```lua
lib.zones.box({
    coords = vec3(…), size = vec3(4, 4, 3), rotation = 45.0,
    onEnter = function() end,
    onExit  = function() end
})
```

`lib.zones.sphere` and `lib.zones.poly` follow the same shape.

## Menus and dialogs

```lua
lib.registerContext({
    id = 'k4_shop_menu',
    title = locale('shop'),
    options = {
        { title = locale('buy'), description = '$500', icon = 'cart-shopping',
          onSelect = function() end },
        { title = locale('close'), icon = 'xmark', onSelect = function() end }
    }
})
lib.showContext('k4_shop_menu')
```

```lua
local input = lib.inputDialog(locale('transfer'), {
    { type = 'number', label = locale('amount'), required = true, min = 1 },
    { type = 'select', label = locale('account'), options = { … } }
})
if not input then return end
```

Also available: `lib.alertDialog`, `lib.registerMenu` (list menu with
keybinds), `lib.skillCheck`, `lib.textUI` (`lib.showTextUI` /
`lib.hideTextUI`). Reach for these before writing NUI.

## Commands and keybinds

```lua
lib.addCommand('comserv', {
    help = locale('cmd_comserv'),
    restricted = 'group.admin',
    params = {
        { name = 'id',     type = 'playerId', help = locale('cmd_target') },
        { name = 'amount', type = 'number',   help = locale('cmd_amount') }
    }
}, function(source, args)
    -- args.id, args.amount are already validated and typed
end)

lib.addKeybind({
    name = 'k4_open',
    description = locale('kb_open'),
    defaultKey = 'E',
    onPressed = function() end
})
```

`restricted` uses ACE (`add_ace group.admin command.comserv allow`), which is
the correct place for permissions — not an `if` on a config table.

## Locales

`locales/en.json`, loaded implicitly; `lib.locale()` at the top of each script
that uses `locale(...)`.

```json
{ "not_enough_money": "You need $%s more.", "shop": "Shop" }
```

```lua
lib.locale()
lib.notify({ description = locale('not_enough_money', 500) })
```

Register `files { 'locales/*.json' }` in the manifest.

## Misc worth knowing

- `lib.print.info/error/debug` — leveled logging, silent in production.
- `lib.waitFor(fn, errMessage, timeout)` — replaces retry loops.
- `lib.requestModel`, `lib.requestAnimDict` — awaitable, with timeouts.
- `lib.table.contains`, `lib.array` — before writing a helper, check it exists.
