# Hello Kitty · Cozy Christmas

**Demo ao vivo:** https://hello-kitty-cozy-christmas.vercel.app

**Repositório:** https://github.com/LucasPTL/hello-kitty-cozy-christmas

Uma pequena ilustração natalina animada. A sala, a lareira, a árvore e a neve são
**caracteres ASCII imprimíveis**, com cor por célula e luz. A Hello Kitty foi **desenhada em
canvas** — sem arquivos de imagem — para manter o rosto, o laço e o buquê legíveis e fofos.
Ela espera sentada entre a lareira e a árvore, em um loop contínuo de **11 segundos**.

A peça usa uma grade de **160 × 54** células com proporção de célula 0,6 (16:9), renderizada
em Canvas 2D. Não há arquivos de imagem, sprites, emojis ou formas Unicode externas. A sala e
os objetos são glifos ASCII; a personagem combina um contorno pontilhado e textura de matriz de
pontos na cabeça com traços vetoriais no rosto, no vestido e no buquê. A página não carrega
nenhum arquivo de imagem.

## Executar

Não há build nem dependências. Abra `index.html` no navegador (duplo clique) ou sirva a pasta:

```bash
python -m http.server 8000
# http://localhost:8000
```

Também funciona via `file://`. Para tela cheia, o navegador exige um gesto do usuário —
use o botão **Tela cheia** ou a tecla **F**.

## Controles

| Ação | Controle |
|---|---|
| Pausar / retomar | botão no rodapé ou **Espaço** |
| Tela cheia / sair | botão no rodapé, **F** ou **Esc** |
| Métricas reais (FPS, frame, grade, células) | tecla **D** |
| Iniciar pausado em uma fase específica | `?paused=1&phase=0.2` |
| Mostrar o painel de métricas | `?debug=1` |

A preferência `prefers-reduced-motion` inicia a página em repouso, com a composição completa
e iluminada; o botão **Reproduzir** libera o movimento quando a pessoa quiser. Pausar para o
relógio de verdade (o quadro não é apenas escondido) e retomar não dá saltos.

## Como funciona

```
js/colors.js   paleta, utilidades de cor e registro de cores
js/grid.js     grade de células, glifos, desenho procedural e hash determinístico
js/render.js   medição do palco, cache de sprites de glifos, camadas, véu e brilho
js/scene.js    sala, janela, lareira, tijolos, manto, meias, tapete e fundo
js/kitty.js    cabeça pontilhada e formas da personagem (rosto, laço, vestido, buquê)
js/tree.js     árvore em camadas, enfeites, guirlanda, estrela, saia e presentes
js/main.js     relógio de 11 s, fogo, brasas, luzes, neve, poeira, personagem, pausa, UI e métricas
```

- **Personagem desenhada:** a cabeça tem uma base de luz branca recortada, contorno pontilhado e
  textura de matriz de pontos; olhos, nariz, sorriso, bochechas, bigodes e laço são traços limpos
  desenhados em canvas — com contorno escuro e brilho — para o rosto funcionar de perto e de
  longe. O vestido, as mangas, as patas, as flores e a fita do buquê também são desenhados.
- **Camadas pré-assadas:** fundo, árvore, presentes, cabeça pontilhada, visco, interior da lareira
  e lenha são renderizados uma vez por tamanho de tela. O corpo e o rosto da personagem têm caches
  próprios (rosto aberto e piscando), desenhados uma vez e apenas deslocados no quadro.
- **Cache de glifos:** cada combinação de caractere, cor, brilho e peso é desenhada uma vez em
  um pequeno sprite e depois apenas copiada. O "peso" permite traços mais densos nos enfeites
  da árvore e nos objetos da sala.
- **Loop determinístico:** todas as oscilações são harmônicos inteiros do ângulo do loop;
  partículas (neve, brasas, poeira) usam ciclos inteiros. Por isso o primeiro e o último
  quadro são visualmente equivalentes (medido: 5 pixels diferentes em 636.870).
- **Movimento:** chamas em línguas separadas e brasas subindo; luzes da árvore piscando; estrela
  pulsando; neve atrás da árvore; poeira no ar; Kitty piscando, respirando e balançando a cabeça
  com o laço; o visco oscila em fase própria; a árvore tem uma oscilação de 1 px.
- **Luz:** camadas estáticas + dois halos quentes da lareira + uma lavagem direcional de luz +
  véu pré-assado com vinheta e grão gerado em código. O rosto tem uma base de luz branca
  recortada, seguida pelo contorno pontilhado e pelos traços.

## Direção de arte

- **Assunto:** Hello Kitty redonda e serena, de olhos pequenos e laço rosa, com um buquê.
- **Sensação:** calor silencioso, uma página de livro infantil que prende a respiração.
- **Movimento:** respiração, piscadas e pequenas oscilações; fogo, brasas, neve, luzes.
- **Superfície:** campo de glifos composto à mão + geradores procedurais na sala; personagem em
  traço limpo com contorno pontilhado e textura de matriz de pontos na cabeça.
- **Paleta:** vazio marrom quase preto, marfim quente, laranja de brasa, rosa/ouro, verde‑abeto
  e azul de janela. A luz da lareira aquece o lado esquerdo; a árvore ilumina o direito.

## QA realizado

- Chrome/Chromium via Playwright, headless, canvas de 1065 × 598: **60 fps** medidos por
  timestamps de `requestAnimationFrame` no painel de debug.
- Desktop 1440 × 900 e 1280 × 800; mobile 390 × 844; tela cheia 1440 × 900.
- Mobile 390 × 844 (DPR 2, headless/software): **~54 fps**; desktop: **60 fps**. Sem erros de
  console.
- Pausa: 0 pixels de diferença após 2 s, sem avanço de fase; retomada continua do ponto.
- `prefers-reduced-motion`: inicia em repouso, quadro estável, botão **Reproduzir** funcional.
- Loop: 5 pixels diferentes entre as extremidades (ruído de arredondamento), sem salto visível.
- Console limpo: sem erros ou avisos de execução.
- A página não usa arquivos de imagem, SVG externo, emojis ou caracteres Unicode no desenho: a
  sala e os objetos são ASCII; a personagem é desenhada em canvas, com contorno pontilhado e
  textura de matriz de pontos na cabeça.

O FPS é sempre medido, nunca inventado. Em headless o Chromium pode usar rasterização por
software; em um navegador com GPU o desempenho tende a ser igual ou melhor. O painel **D** mostra
os valores reais da sessão.

## Limitações conhecidas

- A fonte é monoespaçada do sistema (Cascadia Mono / Consolas / Courier New e fallbacks); não há
  download de fonte, então pequenas diferenças de desenho entre sistemas são esperadas.
- Em celular em retrato a cena inteira aparece, mas pequena; o aviso **Melhor visto em paisagem**
  e o botão de tela cheia existem para isso.
- A tela cheia limita a arte a 1120 px de largura para preservar a escala dos glifos; as bordas
  pretas fazem parte da apresentação.
- A personagem não é feita de glifos ASCII: a sala é. O rosto, o vestido e o buquê usam traço
  vetorial em canvas para garantir a leitura e o carinho da Hello Kitty; a cabeça mantém contorno
  pontilhado e textura de matriz de pontos. A versão anterior, 100% ASCII, está no histórico do
  git.
- É uma peça de fã, feita como estudo de ASCII e luz; Hello Kitty é uma marca da Sanrio.
