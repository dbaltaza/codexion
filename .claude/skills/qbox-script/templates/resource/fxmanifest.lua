fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'k4-example'
author 'k4'
version '1.0.0'
description 'Exemplo de recurso Qbox no estilo k4'

ox_lib 'locale'

dependencies {
    'qbx_core',
    'ox_lib',
    'oxmysql',
    'ox_inventory',
    'ox_target',
}

shared_scripts {
    '@ox_lib/init.lua',
    'config/config.lua',
}

client_scripts {
    'client/main.lua',
}

server_scripts {
    '@oxmysql/lib/MySQL.lua',
    'server/main.lua',
}

ui_page 'html/index.html'

files {
    -- locales tem de estar na raiz do recurso para o `ox_lib 'locale'`
    'locales/*.json',
    'config/config.lua',
    'html/index.html',
}
