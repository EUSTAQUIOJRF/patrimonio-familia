# Marca Nuvyo

Arquivos oficiais (vetor, sem depender de fonte):
- `nuvyo-logomarca.svg`: logomarca (N com fita + nome **NUVYO**), fundo transparente. Cor das letras `#001545`.
- `nuvyo-logomarca.png`: a mesma logomarca em imagem (2399 px de largura), fundo transparente.
- `nuvyo-logomarca-clara.svg` / `.png`: versão para **fundo escuro** (letras brancas, fita mais clara).
- `nuvyo-icon.svg`: ícone do app completo (1024×1024, tela cheia; as lojas arredondam os cantos).
- `nuvyo-simbolo.svg`: só o símbolo (barras + curva), fundo transparente.

Lojas:
- `lojas/google-play-destaque-1024x500.png`: imagem de destaque do Google Play (1024×500, sem transparência).

Ícones do app (em `mobile/assets/`, gerados a partir de `nuvyo-icon.svg`):
`icon.png` (iPhone, sem transparência), `adaptive-icon.png` + `adaptive-background.png` (Android, camadas),
`adaptive-monochrome.png` (Android 13, ícone temático), `splash-icon.png` (tela de abertura), `favicon.png`.
O símbolo dentro do app (tela de entrada) é `mobile/src/components/MarcaNuvyo.tsx`, gerado do mesmo desenho.

Origem: o ícone veio de uma imagem (`fonte/icone-original.jpg`) e a logomarca de `fonte/nuvio-logomarca-original.png`
(com o "I" trocado por "Y"). Ambos foram convertidos em vetor pelos scripts de `fonte/` (rodam com Python:
pillow, numpy, opencv, potracer, cairocffi e rsvg-convert). Se vier uma arte final vetorial feita por designer, ela substitui estes arquivos.
