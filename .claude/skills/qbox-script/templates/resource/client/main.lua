-- Recurso standalone: 'config.config'. Num recurso com varias apps o caminho
-- comeca na subpasta da app: require '<app>.config.config'.
local Config = require 'config.config'

local uiOpen = false

local function notify(msg, kind)
    exports.qbx_core:Notify(msg, kind or 'error')
end

-- Abre a NUI com o snapshot que o servidor mandou. O cliente nunca inventa
-- precos nem saldo: recebe-os e mostra-os.
local function openUi()
    if uiOpen then return end

    lib.callback('k4-example:getData', false, function(data)
        if not data then return notify(locale('load_failed')) end

        uiOpen = true
        SetNuiFocus(true, true)
        SendNUIMessage({ action = 'show', items = data.items, balance = data.balance })
    end)
end

local function closeUi()
    if not uiOpen then return end
    uiOpen = false
    SetNuiFocus(false, false)
    SendNUIMessage({ action = 'hide' })
end

RegisterNUICallback('close', function(_, cb)
    closeUi()
    cb('ok')
end)

RegisterNUICallback('buy', function(data, cb)
    lib.callback('k4-example:buy', false, function(res)
        if res and res.ok then
            notify(locale('purchased', res.label), 'success')
        else
            notify(locale('purchase_failed'))
        end
        cb(res and res.ok or false)
    end, data.item)
end)

exports.ox_target:addSphereZone({
    coords = Config.Location,
    radius = 1.5,
    debug = Config.Debug,
    options = {
        {
            name = 'k4_example_open',
            label = locale('target_open'),
            icon = 'fa-solid fa-cart-shopping',
            onSelect = openUi,
        },
    },
})

if Config.Blip.enabled then
    local blip = AddBlipForCoord(Config.Location.x, Config.Location.y, Config.Location.z)
    SetBlipSprite(blip, Config.Blip.sprite)
    SetBlipColour(blip, Config.Blip.color)
    SetBlipScale(blip, Config.Blip.scale)
    SetBlipAsShortRange(blip, true)
    BeginTextCommandSetBlipName('STRING')
    AddTextComponentSubstringPlayerName(Config.Blip.label)
    EndTextCommandSetBlipName(blip)
end

AddEventHandler('onResourceStop', function(resource)
    if resource ~= cache.resource then return end
    -- Nunca deixar o jogador preso com o rato depois de um restart.
    SetNuiFocus(false, false)
end)
