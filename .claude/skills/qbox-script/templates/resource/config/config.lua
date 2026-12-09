local Config = {}

-- Onde a interacao (ox_target) aparece.
Config.Location = vec3(441.0, -979.0, 30.69)

-- Precos e recompensas vivem SEMPRE aqui, nunca no cliente. O cliente diz
-- apenas *o que* quer comprar; o servidor procura o preco nesta tabela.
Config.Items = {
    { name = 'water', label = 'Agua',  price = 10 },
    { name = 'bread', label = 'Pao',   price = 15 },
}

-- Distancia maxima (metros) validada no servidor quando a compra e feita.
Config.MaxDistance = 5.0

Config.Blip = {
    enabled = true,
    sprite = 419,
    color = 3,
    scale = 0.7,
    label = 'Loja',
}

-- Permissao (ace) necessaria para os comandos admin.
Config.AdminAce = 'group.admin'

Config.Debug = false

return Config
