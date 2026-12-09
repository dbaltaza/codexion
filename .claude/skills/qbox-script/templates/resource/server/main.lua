local Config = require 'config.config'

-- Index por nome para procurar o preco em O(1) sem confiar no cliente.
local itemsByName = {}
for _, item in ipairs(Config.Items) do
    itemsByName[item.name] = item
end

MySQL.query([[
    CREATE TABLE IF NOT EXISTS k4_example (
        citizenid VARCHAR(50) NOT NULL,
        spent     INT NOT NULL DEFAULT 0,
        PRIMARY KEY (citizenid)
    )
]])

lib.callback.register('k4-example:getData', function(source)
    local player = exports.qbx_core:GetPlayer(source)
    if not player then return end

    return {
        items = Config.Items,
        balance = player.PlayerData.money.cash,
    }
end)

lib.callback.register('k4-example:buy', function(source, itemName)
    local player = exports.qbx_core:GetPlayer(source)
    if not player then return { ok = false } end

    local item = itemsByName[itemName]
    if not item then return { ok = false } end

    -- O cliente pode mentir sobre onde esta: validar a distancia aqui.
    local coords = GetEntityCoords(GetPlayerPed(source))
    if #(coords - Config.Location) > Config.MaxDistance then
        return { ok = false }
    end

    if not player.Functions.RemoveMoney('cash', item.price, 'k4-example:purchase') then
        return { ok = false }
    end

    if not exports.ox_inventory:AddItem(source, item.name, 1) then
        -- Devolver o dinheiro se o inventario recusou (peso / espaco).
        player.Functions.AddMoney('cash', item.price, 'k4-example:refund')
        return { ok = false }
    end

    MySQL.query('INSERT INTO k4_example (citizenid, spent) VALUES (?, ?) ON DUPLICATE KEY UPDATE spent = spent + ?', {
        player.PlayerData.citizenid, item.price, item.price
    })

    return { ok = true, label = item.label }
end)

lib.addCommand('exampleadmin', {
    help = locale('cmd_admin'),
    restricted = Config.AdminAce,
    params = {
        { name = 'id', type = 'playerId', help = locale('cmd_target') },
    },
}, function(source, args)
    local target = exports.qbx_core:GetPlayer(args.id)
    if not target then
        return exports.qbx_core:Notify(source, locale('player_not_found'), 'error')
    end
end)
