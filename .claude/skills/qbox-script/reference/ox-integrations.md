# ox_target / ox_inventory / oxmysql

## ox_target

```lua
exports.ox_target:addBoxZone({
    coords = vec3(441.0, -979.0, 30.69),
    size = vec3(2, 2, 3),
    rotation = 0,
    debug = config.debug,
    options = {
        {
            name = 'k4_shop_open',            -- unique, prefixed
            label = locale('open_shop'),
            icon = 'fa-solid fa-cart-shopping',
            distance = 2.0,
            groups = { police = 0 },          -- job gate, optional
            items = 'lockpick',               -- item gate, optional
            canInteract = function(entity, distance, coords, name, bone)
                return LocalPlayer.state.isLoggedIn
            end,
            onSelect = function() end
        }
    }
})
```

Other entry points: `addModel`, `addEntity` (network id / local handle),
`addGlobalVehicle`, `addGlobalPlayer`, `addSphereZone`. Remove with
`removeZone(id)` / `removeModel(models, 'k4_shop_open')` — always clean up in
`onResourceStop` for zones created at runtime.

## ox_inventory

```lua
-- server
local ok = exports.ox_inventory:AddItem(source, 'water', 1, metadata)
local ok = exports.ox_inventory:RemoveItem(source, 'water', 1)
local count = exports.ox_inventory:GetItemCount(source, 'water')
local canCarry = exports.ox_inventory:CanCarryItem(source, 'water', 1)

-- register a usable item
exports.ox_inventory:registerHook('swapItems', function(payload) end)
```

Consumables and their effects are declared in `ox_inventory/data/items.lua`,
not in your resource. When a new item is needed, give the user the exact block
to paste:

```lua
['k4_toolkit'] = {
    label = 'Toolkit',
    weight = 1000,
    stack = false,
    close = true,
    description = 'Heavy but useful.',
    client = { image = 'k4_toolkit.png' }
},
```

Client-side usable item hook:

```lua
-- in your resource, client
exports('useToolkit', function(data, slot) end)
-- items.lua: client = { export = 'k4-resource.useToolkit' }
```

Stashes / shops:

```lua
exports.ox_inventory:RegisterStash('k4_evidence_'..id, 'Evidence', 30, 50000, false, { police = 0 })
exports.ox_inventory:RegisterShop('k4_tools', { name = 'Tools', inventory = { … }, locations = { … } })
```

## oxmysql

Always the `.await` form inside a thread; never the legacy `MySQL.Async.*`.

```lua
local row = MySQL.single.await('SELECT amount FROM k4_comserv WHERE citizenid = ?', { citizenid })
local rows = MySQL.query.await('SELECT * FROM k4_comserv')
local amount = MySQL.scalar.await('SELECT amount FROM k4_comserv WHERE citizenid = ?', { citizenid })
local affected = MySQL.update.await('UPDATE k4_comserv SET amount = ? WHERE citizenid = ?', { amount, citizenid })
MySQL.insert.await('INSERT INTO k4_comserv (citizenid, amount) VALUES (?, ?)', { citizenid, amount })
```

Rules:

- Parameters always as `?` placeholders. Never concatenate a citizenid or any
  client-supplied value into SQL.
- Create the table on resource start, idempotently:

```lua
MySQL.query([[
    CREATE TABLE IF NOT EXISTS k4_comserv (
        citizenid VARCHAR(50) NOT NULL,
        amount    INT NOT NULL DEFAULT 0,
        PRIMARY KEY (citizenid)
    )
]])
```

  and ship the same statement in `sql/install.sql` for people who prefer to
  run it manually.
- Cache hot reads in memory, write on change and on `onResourceStop`. Do not
  hit the database inside a loop or a target `canInteract`.
