# Publicar o OrthoTest (API na internet + app no celular)

Três peças: **API** (Vercel), **app Android** (APK) e **app para iPhone** (versão web instalada na tela
inicial). O banco já está no Supabase.

## 1. Hospedar a API

| Opção | Vale a pena? |
|---|---|
| **Vercel** (recomendado) | Grátis, deploy direto do GitHub, sem cartão. API leve e sem estado, então combina. Primeira chamada após ficar parado pode levar 1 a 3 s. O resumo por IA pode levar até 40 s: já deixei o limite em 60 s no `vercel.json`. |
| Render (plano grátis) | Funciona, mas a API "dorme" e a primeira chamada leva cerca de 50 s. Ruim para apresentação ao vivo. |
| Railway / Fly | Pedem cartão ou créditos. Sem vantagem para este projeto. |
| Cloudflare Workers | Não: a API é Python com `requests`. |

**Passo a passo no Vercel**
1. Em vercel.com: *Add New → Project* → importe `alveslim/orthotest`. *Framework Preset*: **Other**. Raiz: `.`.
2. O Vercel publica em produção a branch principal. Faça o merge do PR na `main` antes (ou, em *Settings → Git*, troque a *Production Branch*).
3. Em *Settings → Environment Variables*, crie:
   - `SUPABASE_URL` = `https://ddlkfevmmpuofyrghfni.supabase.co`
   - `SUPABASE_ANON_KEY` = a chave **publishable** (veja a seção 2)
   - `CORS_ORIGINS` = endereço da versão web do app (seção 4), se for usar; separe vários por vírgula
   - (opcional) `NVIDIA_API_URL`, `NVIDIA_API_KEY`, `NVIDIA_MODEL` para a IA. Sem isso o resumo sai das regras locais.
4. *Deploy*. Teste abrindo `https://SEU-PROJETO.vercel.app/health`: deve responder `{"status":"ok",...}`.
   Se pedir login da Vercel, desligue *Settings → Deployment Protection → Vercel Authentication* para o ambiente de produção.
5. Abra `app/config_publica.json` e preencha:
   `"API_BASE_URL": "https://SEU-PROJETO.vercel.app/api/v1"`. Faça commit e gere o app de novo.

## 2. Onde buscar as chaves (Supabase)
Dashboard do Supabase → projeto **orthotest** → *Project Settings → API Keys*:
- **Project URL**: `https://ddlkfevmmpuofyrghfni.supabase.co`
- **Publishable key** (`sb_publishable_...`): pode ir no app e na Vercel.
- **Secret / service_role**: NUNCA no app, no GitHub nem na Vercel. O OrthoTest não usa essa chave.

`app/config_publica.json` já vem com a URL e a publishable key deste projeto. No computador, o `.env`
continua valendo e tem prioridade sobre esse arquivo.

## 3. Android (APK)
Pré-requisito: Python 3.10+ e `pip install -r requirements-app.txt`. O `flet build` baixa Flutter e o SDK do Android na primeira vez (demora e usa alguns GB).
```bash
flet build apk
```
O arquivo sai em `build/apk/`. Envie ao celular, abra e permita instalar de fontes desconhecidas.

**Pelo GitHub (sem instalar nada no computador):** aba *Actions* → **Gerar app Android** → *Run workflow*. O APK é publicado na Release `app-latest` e o botão do site (veja "Botão Instalar o app" abaixo) baixa esse arquivo. O APK não vai dentro da pasta do site porque o Cloudflare Pages não aceita arquivo acima de 25 MB.
Para a Play Store: `flet build aab` e conta de desenvolvedor Google (taxa única de uns US$ 25).

## 4. iPhone (sem Mac e sem pagar): versão web na tela inicial
```bash
flet build web
```
Publique a pasta `build/web` como site estático: Cloudflare Pages (*Workers & Pages → Create → Pages → Upload assets*) ou um segundo projeto no Vercel (*Other*, sem build, diretório de saída `build/web`).
Depois: coloque o endereço do site em `CORS_ORIGINS` na Vercel (a versão web chama a API de outro endereço) e faça *Redeploy*.

No iPhone: abra o endereço no **Safari** → *Compartilhar* → **Adicionar à Tela de Início**.

Pontos de atenção da versão web (não foram testados em aparelho real):
- Login salvo e fila offline usam o `localStorage` do navegador. Se o navegador não oferecer, ficam só na memória da aba: o app funciona, mas pede login a cada abertura e a fila se perde ao fechar. Teste isso primeiro.
- O primeiro carregamento é lento (o navegador baixa o Python).
- Se a tela entrar mas o login falhar com erro de rede, o `requests` não está funcionando no navegador: me envie o erro.
- Para iPhone com app de verdade (instalável, com tudo offline): precisa de Mac, Xcode e conta Apple Developer (US$ 99/ano): `flet build ipa` e TestFlight.

## 5. Conferir depois de publicar
1. `/health` da API responde ok.
2. Login com um usuário criado no Supabase (*Authentication → Users*).
3. Cadastrar participante (sem termo de consentimento: foi removido do app), salvar um teste.
4. Ligar o modo avião, salvar outro teste, desligar, tocar em sincronizar e conferir no Supabase (*Table Editor → resultados_testes*).

## Botão "Instalar o app" no site

O site mostra um botão flutuante (com × para fechar) que muda conforme o aparelho; some se o app já estiver instalado:

| Aparelho | O que aparece |
|---|---|
| iPhone/iPad | "Adicionar à tela inicial" com o passo a passo do Safari (a Apple não permite instalar por botão) |
| Android | "Baixar o app (Android)" baixa o APK; se o APK ainda não existe, "Instalar o app" pelo Chrome |
| Windows | "Instalar no Windows" (instala como app pelo Chrome/Edge) |
| Mac, Linux | nada |

Código: `web_extra/instalar.js`. O workflow **Gerar versão web** o coloca no site e grava `instalar_config.json`.

Para o APK: Actions → **Gerar app Android** → Run workflow (publica em Releases, tag `app-latest`; também roda sozinho quando o app muda na main). Depois rode **Gerar versão web** de novo e publique o site. O APK instalado fora da Play Store pede que o usuário permita "instalar apps desconhecidos".

## Manter o Supabase sempre ativo (3 camadas)

O Supabase gratuito pausa o projeto com pouca atividade real no banco (já aconteceu em 23/11 e 07/12 e o app mostrou "Sem internet"). Camadas:
1. **GitHub Actions** (`manter-supabase-ativo.yml`): chama `public.ping()` (que grava em `public.heartbeat`) 3x por dia.
2. **Worker da Cloudflare** `orthotest-keepalive` (código em `infra/keepalive-cloudflare/worker.js`): 3 chamadas a cada 6 horas, independente do GitHub (o agendador do GitHub é desligado após 60 dias sem atividade no repositório).
3. **Plano Pro do Supabase**: única garantia total (projetos pagos nunca pausam). Se pausar mesmo assim: restaurar no painel do Supabase (Restore project) e esperar ~3 min.
Conferir: `select contagem, ultimo from public.heartbeat;` — `ultimo` deve ser de poucas horas atrás.
