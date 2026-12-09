# qbx_core API

Qbox is a QBCore fork. Legacy `QBCore` events still exist for compatibility,
but new code uses the `qbx_core` exports below. When unsure about an export,
grep the server's own `qbx_core` resource rather than guessing:

```bash
grep -rn "exports(" resources/[qbx]/qbx_core/server/
```

## Getting the player

```lua
-- server
local player = exports.qbx_core:GetPlayer(source)
if not player then return end

local citizenid = player.PlayerData.citizenid
local job       = player.PlayerData.job          -- .name .label .type .grade .onduty
local charinfo  = player.PlayerData.charinfo     -- .firstname .lastname .phone
local metadata  = player.PlayerData.metadata

-- by identifier
local target = exports.qbx_core:GetPlayerByCitizenId(citizenid)
local all    = exports.qbx_core:GetQBPlayers()   -- table keyed by source
```

```lua
-- client
local playerData = QBX.PlayerData          -- populated by qbx_core, always current
-- or, when the global is not yet loaded:
local playerData = exports.qbx_core:GetPlayerData()
```

Client lifecycle events:

```lua
RegisterNetEvent('QBCore:Client:OnPlayerLoaded', function() end)
RegisterNetEvent('qbx_core:client:playerLoggedOut', function() end)
RegisterNetEvent('QBCore:Client:OnJobUpdate', function(job) end)
RegisterNetEvent('QBCore:Client:SetDuty', function(onDuty) end)
```

Server lifecycle:

```lua
AddEventHandler('QBCore:Server:PlayerLoaded', function(player) end)
AddEventHandler('qbx_core:server:playerLoggedOut', function(source) end)
```

## Money

Money is server-side only. `reason` is required — it lands in the logs.

```lua
player.Functions.AddMoney('cash', amount, 'k4-shop:sale')
local ok = player.Functions.RemoveMoney('bank', amount, 'k4-shop:purchase')
if not ok then return end                       -- returns false when short
local balance = player.PlayerData.money.cash    -- 'cash' | 'bank' | 'crypto'
```

Never send an amount from the client and spend it. The client names *what* it
buys; the server looks the price up in its own config.

## Job / gang

```lua
-- server
player.Functions.SetJob('police', 2)
player.Functions.SetJobDuty(true)
player.Functions.SetGang('lostmc', 1)

-- either side, read only
local job = playerData.job
if job.name == 'police' and job.onduty and job.grade.level >= 2 then end
```

`job.type` (`'leo'`, `'ems'`, …) is the right check for "any police-like job".

Counting on-duty players server-side:

```lua
local count = exports.qbx_core:GetDutyCountType('leo')
local count = exports.qbx_core:GetDutyCountJob('police')
```

## Metadata

Persistent per-character storage — use it instead of inventing a table for
small values.

```lua
player.Functions.SetMetaData('k4_skill_mining', level)
local level = player.PlayerData.metadata.k4_skill_mining or 0
```

Namespace every key with the resource prefix. Metadata is written on save, so
do not use it as a hot counter updated every tick.

## Permissions

```lua
if not exports.qbx_core:HasPermission(source, 'admin') then return end
```

Prefer ox_lib's ACE-backed commands (`restricted = 'group.admin'`) over
checking permissions by hand inside a command body.

## Notifications

```lua
-- client
exports.qbx_core:Notify(msg, 'success')
-- server
exports.qbx_core:Notify(source, msg, 'error')
```

This is what the k4 resources use. See `ox-lib.md` for when `lib.notify` is
the better call.

## Vehicles

```lua
-- server: spawn a vehicle owned by the framework
local netId, veh = exports.qbx_core:SpawnVehicle(source, model, coords, { warp = true })
```

Vehicle keys, fuel and persistence belong to other resources (`qbx_vehiclekeys`,
`ox_fuel`); do not reimplement them.

## What NOT to bring over from QBCore

| QBCore | Qbox / ox |
|---|---|
| `QBCore.Functions.GetPlayer` | `exports.qbx_core:GetPlayer` |
| `QBCore.Functions.TriggerCallback` | `lib.callback` |
| `QBCore.Functions.Notify` | `exports.qbx_core:Notify` |
| `QBCore.Functions.Progressbar` | `lib.progressCircle` / `lib.progressBar` |
| `qb-target` | `ox_target` |
| `qb-inventory` | `ox_inventory` |
| `QBCore.Shared.Items` | `exports.ox_inventory:Items()` |
| `MySQL.Async.*` | `MySQL.query.await` etc. |
