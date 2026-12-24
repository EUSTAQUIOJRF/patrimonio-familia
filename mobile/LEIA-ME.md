# Nuvio — app do celular (Expo)

*Seu patrimônio em evolução.*

App nativo (iPhone e Android) feito com Expo / React Native. Usa o **mesmo Supabase** e as **mesmas funções
da Netlify** do site, e reaproveita a lógica da pasta `../src/lib` e `../src/contexts` (cálculos, metas,
ativos, login). Só as telas são específicas do app.

## O que já existe no app

- Login, verificação em duas etapas (código do autenticador) e recuperação de senha.
- Aba **Patrimônio** completa: Família/pessoas, mês, dólar de hoje/da época, total, por banco, evolução (gráfico).
- **Ajustes**: moeda principal, esconder valores, dólar, sair, procurar atualização.
- Sessão guardada no cofre do aparelho (Keychain/Keystore).

Telas que ainda estão só no site e chegam ao app nas próximas etapas: Lançar, Ativos, Rendimentos,
Favoritos, Metas, Comparar.

## Rodar no seu computador (Mac)

```bash
cd ~/Documents/patrimonio-familia/mobile
cp .env.example .env.local        # preencha com os mesmos valores da Netlify
npm install
npx expo start                    # abra o app "Expo Go" no celular e leia o QR code
```

`.env.local` não vai para o git.

## Passo a passo: Expo + GitHub (uma vez só)

1. Crie a conta em <https://expo.dev> (grátis).
2. No terminal: `npm install -g eas-cli`, depois `eas login`.
3. Dentro de `mobile/`: `eas init` (cria o projeto e grava o `projectId` no `app.json`).
4. Ainda em `mobile/`: `eas update:configure` (liga as atualizações pelo ar no `app.json`).
5. Faça commit do `app.json` alterado e `git push`.
6. No site do Expo: abra o projeto → **Environment variables** → crie, para os ambientes *production* e
   *preview*: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_API_URL`
   (use os mesmos valores do site; são chaves públicas).
7. No site do Expo: projeto → **GitHub** → conecte o repositório `EUSTAQUIOJRF/patrimonio-familia` e informe
   **Base directory = `mobile`**.
8. A partir daí, todo push na branch `main` que mexa em `mobile/`, `src/lib/` ou `src/contexts/` publica uma
   atualização pelo ar (arquivo `mobile/.eas/workflows/publicar-atualizacao.yml`).

## Atualizações pelo ar × versão nova nas lojas

- **Pelo ar (EAS Update):** telas, textos, cálculos, correções. Chega ao celular na próxima abertura do app,
  sem passar pela loja.
- **Versão nova na loja:** nova biblioteca nativa, permissão, ícone/splash, mudança de nome. Aumente `version`
  no `app.json` e gere um build novo (`eas build`). O app só recebe atualizações pelo ar de builds com a
  mesma `version` (`runtimeVersion` = `appVersion`).

## Primeiros builds

```bash
cd mobile
eas build --profile preview --platform all      # versão de teste, instala por link
eas build --profile production --platform all   # versão para as lojas
eas submit --platform all                       # envia para App Store Connect e Google Play
```

**Antes do primeiro build de produção**, decida o identificador do app. Está como `com.itmalia.nuvio`
(iPhone: `ios.bundleIdentifier`; Android: `android.package`, ambos no `app.json`). Depois de publicado, **não
dá para trocar**. Mude agora se quiser outro.

## Contas das lojas

| Loja | Conta | Custo |
| --- | --- | --- |
| Apple App Store / TestFlight | Apple Developer Program | cerca de US$ 99 por ano |
| Google Play | Google Play Console | cerca de US$ 25, uma vez |

### Uso familiar sem exposição pública

Como o app é só da família, o caminho mais simples é **não** abrir a loja ao público:
**TestFlight** (iPhone) e **Teste interno** (Google Play) instalam para as pessoas que você convidar, sem
página pública e, no teste interno do Google, sem revisão. Se um dia quiser a página pública, a revisão da
Apple e do Google pede uma conta de demonstração, política de privacidade e capturas de tela — e a conta de
demonstração **não** pode dar acesso aos seus dados reais (hoje qualquer usuário logado vê tudo). Isso fica
para uma etapa própria.

## Como funciona o código compartilhado

`metro.config.js` faz o app ler `../src`. Dois arquivos mudam por plataforma e são trocados na hora de
empacotar: `src/lib/supabase.ts` e `src/lib/plataforma.ts` (web) viram `mobile/src/plataforma/supabase.ts` e
`mobile/src/plataforma/plataforma.ts` (app). Telas e componentes visuais do app ficam em `mobile/app` e
`mobile/src/components`.

Conferência local: `npx tsc --noEmit` e `npx expo export --platform android`.

## Marca (Nuvio)

O símbolo (barras ascendentes com curva, azul-marinho, turquesa e verde) está em `../design/nuvio-icon.svg`
(ícone completo) e `../design/nuvio-simbolo.svg` (só o símbolo, para o ícone adaptativo do Android e a tela
de abertura). Os PNGs de `assets/` saem desses arquivos (`rsvg-convert -w 1024 -h 1024 arquivo.svg -o arquivo.png`).
Se você tiver o arquivo original em alta resolução, basta substituir `assets/icon.png` (1024×1024, sem
transparência).
