---
name: handoff
description: Passa uma sessão do Claude Code para uma sessão nova sem perder nada, e retoma a partir dessa passagem. Escreve uma nota de handoff compacta (objetivo, estado, decisões, armadilhas, próximos passos, como verificar, ficheiros) na vault (~/Vault/_Claude/Session Log/ e Current Context) e, se fizer sentido, um HANDOFF.md no projeto, e devolve um prompt de uma linha para colar na sessão nova. Usa SEMPRE que o utilizador disser "handoff", "passa para outra sessão", "vou abrir um chat novo", "o contexto está cheio", "guarda onde ficámos", "resume para continuar depois", "fecha a sessão", antes de /clear ou de compactar, ou no fim de uma sessão com trabalho real. Usa também para RETOMAR: "continua de onde ficámos", "lê o handoff", "retoma", "o que estávamos a fazer?".
---

# Handoff entre sessões

Uma sessão nova não sabe nada. A nota de handoff é a única ponte, por isso escreve-a para alguém **com zero contexto** que tem de continuar o trabalho em 2 minutos, sem reler a conversa. Curta, concreta e verificável vale mais do que completa.

## A. Fazer o handoff

### 1. Recolher (da conversa, não de memória vaga)
Percorre a sessão e tira:
- **Objetivo:** o que o utilizador quer no fim, em 1-2 linhas, com as palavras dele.
- **Estado agora:** o que funciona, o que não funciona, o que está a meio.
- **Feito:** os passos com resultado, com caminhos absolutos.
- **Decisões:** o que se escolheu **e porquê**, sobretudo as que o utilizador tomou. Assim não se reabrem.
- **Armadilhas e factos aprendidos:** erros que já custaram tempo, comportamentos estranhos de ferramentas, coisas que parecem certas mas não são.
- **Próximos passos:** ordenados, cada um concreto o suficiente para começar logo.
- **Perguntas em aberto:** o que só o utilizador pode decidir.
- **Como verificar:** comandos exatos (testes, build, abrir a app) e o que deve aparecer.
- **Estado externo:** servidores a correr, apps abertas, ficheiros temporários, reinícios pendentes, permissões.

### 2. Confirmar antes de escrever
Uma nota com afirmações falsas é pior do que nenhuma.
- Confirma que os ficheiros que vais citar existem (`ls`).
- Num repositório git: `git status --short` e `git log -1 --oneline`, para registar o que está por fazer commit.
- Só escreve "testes passam" se correram nesta sessão; senão escreve "não verificado".
- Não copies segredos (chaves, tokens, `.env`, passwords) nem dados pessoais de terceiros.

### 3. Onde guardar
- **Vault** (se `~/Vault/_Claude/` existir; é o sistema principal do utilizador):
  1. Cria `~/Vault/_Claude/Session Log/AAAA-MM-DD <tema curto>.md` com o modelo abaixo. Se já houver uma nota desse dia e tema, acrescenta uma secção em vez de duplicar.
  2. **Reescreve** `~/Vault/_Claude/Current Context.md`: substituir, não acrescentar, máx. ~30 linhas, mantendo a estrutura (Foco agora, Projetos ativos, Bloqueios, Próximo passo, Última sessão → `[[nota nova]]`). Lê-o antes; não percas projetos que não foram tocados.
  3. Se o estado de um projeto mudou, atualiza a nota em `~/Vault/Projetos/` e o campo `atualizado:`.
- **Projeto:** se o trabalho é de um repositório ou pasta de projeto, escreve também `HANDOFF.md` na raiz, com o mesmo conteúdo, para a sessão que abrir nessa pasta. Substitui o anterior, porque é sempre o estado mais recente. Se o projeto já usa outro nome (ex.: um `HANDOFF.md` existente com regras do dono), mantém as regras que lá estão.
- Sem vault e sem projeto: escreve `HANDOFF.md` na pasta de trabalho atual.

### 4. Modelo da nota (pt-PT, frases curtas, datas absolutas, ≤ ~70 linhas)
```markdown
---
tags: [sessão, handoff]
data: AAAA-MM-DD
projeto: "[[Nome do projeto]]"
pasta: ~/caminho/do/projeto
---
# AAAA-MM-DD <tema>

## Objetivo
<1-2 linhas>

## Estado agora
- Funciona: …
- Não funciona / a meio: …

## Feito nesta sessão
- … (`/caminho/absoluto`)

## Decisões
- <decisão> — porque <razão>.

## Armadilhas e aprendido
- …

## Próximos passos
1. <o primeiro, concreto o suficiente para começar já>
2. …

## Perguntas em aberto (para o utilizador)
- …

## Como verificar
- `comando` → o que deve aparecer.

## Ficheiros
- `/caminho` — para que serve.

## Para retomar
> Lê `<caminho desta nota>` e continua pelo passo 1 de "Próximos passos".
```
Corta as secções vazias. Liga notas com `[[wikilinks]]`. Não colas código: aponta para o ficheiro e a linha.

### 5. Entregar ao utilizador
Responde curto:
- onde gravaste (caminhos);
- 2-3 linhas com o estado e o próximo passo;
- o **prompt para colar na sessão nova**, num bloco de código, por exemplo:
  ```
  Retoma o handoff em ~/Vault/_Claude/Session Log/2026-11-24 Second Brain 3D.md e começa pelo passo 1.
  ```
- se fizer sentido, lembra que podem fazer `/clear` ou abrir uma sessão nova.

## B. Retomar (sessão nova)
1. Lê `~/Vault/_Claude/Current Context.md`; depois o handoff indicado pelo utilizador, ou a nota mais recente em `Session Log/` sobre o tema, ou o `HANDOFF.md` da pasta atual.
2. Confirma o estado real antes de agir: os ficheiros existem, `git status`, o comando de "Como verificar". Se algo divergir da nota, diz o que mudou.
3. Responde em 3-5 linhas: onde estávamos, o que confirmaste, e o passo 1 que vais fazer. Avança logo, salvo se o passo depender de uma "pergunta em aberto": nesse caso pergunta só isso.
4. Não releias a vault toda nem peças ao utilizador para colar a conversa antiga.
