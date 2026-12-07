# Hello Kitty · Cozy Christmas

**Demo ao vivo:** https://hello-kitty-cozy-christmas.vercel.app

**Repositório:** https://github.com/LucasPTL/hello-kitty-cozy-christmas

Uma pequena ilustração natalina animada, desenhada com **caracteres ASCII imprimíveis**,
cores por célula e luz. Hello Kitty espera sentada com um buquê, entre uma lareira acesa e uma
árvore de Natal, em um loop contínuo de **11 segundos**.

A peça usa uma grade de **160 × 54** células com proporção de célula 0,6 (16:9), renderizada
em Canvas 2D. Não há imagens, sprites, emojis ou formas Unicode no desenho. Todos os objetos,
contornos, texturas de pontos, olhos, nariz, bigodes e o laço são glifos ASCII. O rosto recebe
uma luz creme recortada na silhueta da cabeça — a mesma lógica de iluminação da lareira — e a
textura de matriz de pontos por cima é ASCII. A página não carrega nenhum arquivo de imagem.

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
js/kitty.js    Hello Kitty, laço, vestido, braços, buquê, folhas, fita e visco
js/tree.js     árvore em camadas, enfeites, guirlanda, estrela, saia e presentes
js/main.js     relógio de 11 s, fogo, brasas, luzes, neve, poeira, pausa, UI e métricas
```

- **Rosto em matriz de pontos:** contorno de pérolas, textura de pontinhos em marfim, olhos
  pequenos com brilho, nariz mínimo, bigodes curtos e bochechas rosadas. O laço rosa fica sobre
  a orelha direita, deixando só a orelha esquerda aparente — a silhueta clássica da personagem.
- **Camadas pré-assadas:** fundo, árvore, presentes, corpo, buquê, patas, cabeça (aberta e
  piscando), visco, interior da lareira e lenha são renderizados uma vez por tamanho de tela.
  O quadro só redesenha o que se move.
- **Cache de glifos:** cada combinação de caractere, cor, brilho e peso é desenhada uma vez em
  um pequeno sprite e depois apenas copiada. O "peso" permite traços mais densos no laço e
  nos enfeites sem sair do ASCII.
- **Loop determinístico:** todas as oscilações são harmônicos inteiros do ângulo do loop;
  partículas (neve, brasas, poeira) usam ciclos inteiros. Por isso o primeiro e o último
  quadro são visualmente equivalentes (medido: 5 pixels diferentes em 636.870).
- **Movimento:** chamas em línguas separadas e brasas subindo; luzes da árvore piscando; estrela
  pulsando; neve atrás da árvore; poeira no ar; Kitty piscando, respirando, balançando a cabeça
  e o laço; o buquê e o visco oscilam em fases próprias; a árvore tem uma oscilação de 1 px.
- **Luz:** camadas estáticas + dois halos quentes da lareira + uma lavagem direcional de luz +
  véu pré-assado com vinheta e grão gerado em código. O rosto tem uma luz creme recortada,
  seguida pela textura e pelas feições em ASCII.

## Direção de arte

- **Assunto:** Hello Kitty redonda e serena, de olhos pequenos e laço rosa, com um buquê.
- **Sensação:** calor silencioso, uma página de livro infantil que prende a respiração.
- **Movimento:** respiração, piscadas e pequenas oscilações; fogo, brasas, neve, luzes.
- **Superfície:** campo de glifos composto à mão + geradores procedurais, cor por célula,
  textura de matriz de pontos e luz recortada.
- **Paleta:** vazio marrom quase preto, marfim quente, laranja de brasa, rosa/ouro, verde‑abeto
  e azul de janela. A luz da lareira aquece o lado esquerdo; a árvore ilumina o direito.

## QA realizado

- Chrome/Chromium via Playwright, headless, canvas de 1065 × 598: **60 fps** medidos por
  timestamps de `requestAnimationFrame` no painel de debug.
- Desktop 1440 × 900 e 1280 × 800; mobile 390 × 844; tela cheia 1440 × 900.
- Pausa: 0 pixels de diferença após 2 s, sem avanço de fase; retomada continua do ponto.
- `prefers-reduced-motion`: inicia em repouso, quadro estável, botão **Reproduzir** funcional.
- Loop: 5 pixels diferentes entre as extremidades (ruído de arredondamento), sem salto visível.
- Console limpo: sem erros ou avisos de execução.
- A cena não usa arquivos de imagem, SVG, emojis ou caracteres Unicode no desenho; a luz do
  rosto é um gradiente recortado de iluminação, e todo o resto visível é ASCII.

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
- O rosto usa uma luz creme recortada para o pelo; contorno, textura de pontos, olhos, nariz,
  bigodes e laço são ASCII. É uma escolha de iluminação, não um asset de imagem.
- É uma peça de fã, feita como estudo de ASCII e luz; Hello Kitty é uma marca da Sanrio.
