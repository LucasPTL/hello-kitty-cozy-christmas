# Hello Kitty · Cozy Christmas

**Demo ao vivo:** https://hello-kitty-cozy-christmas.vercel.app

**Repositório:** https://github.com/LucasPTL/hello-kitty-cozy-christmas

Uma pequena ilustração natalina animada em **caracteres ASCII**, com uma pele de
**terminal/CRT**: verde-fósforo, ciano, magenta e âmbar. Hello Kitty espera sentada com um
buquê ao lado, entre a lareira e a árvore, em um loop contínuo de **11 segundos**.

A peça usa uma grade de **160 × 54** células com proporção de célula 0,6 (16:9), renderizada
em Canvas 2D. Não há arquivos de imagem, sprites, emojis ou formas Unicode externas. A sala,
a personagem, o vestido, o laço e o buquê são glifos ASCII; luz, halo e scanlines são
pós-processamento. A página não carrega nenhum arquivo de imagem.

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
js/kitty.js    Hello Kitty em ASCII: cabeça pontilhada, laço, vestido, patas e buquê lateral
js/tree.js     árvore em camadas, enfeites, guirlanda, estrela, saia e presentes
js/main.js     relógio de 11 s, fogo, brasas, luzes, neve binária, poeira, pausa, UI e métricas
styles-cyber.css  pele de terminal/CRT: grade, scanlines, tipografia mono e acentos neon
```

- **Personagem em ASCII:** silhueta compacta com preenchimento de matriz de pontos (`@`), olhos
  fechados e sorriso, bochechas rosadas, bigodes, orelhas e um laço magenta sólido sobre a orelha
  direita. O vestido é um A-line vermelho com gola/barra creme; o buquê fica **ao lado** do corpo,
  com flores rosas/vermelhas, folhas verdes, papel creme e duas patas claramente desenhadas — uma
  segurando o buquê, a outra descansando no vestido.
- **Camadas pré-assadas:** fundo, árvore, presentes, corpo, buquê, patas, cabeça (aberta e
  piscando), visco, interior da lareira e lenha são renderizados uma vez por tamanho de tela.
  O quadro só redesenha o que se move.
- **Cache de glifos:** cada combinação de caractere, cor, brilho e peso é desenhada uma vez em
  um pequeno sprite e depois apenas copiada. O "peso" permite traços mais densos no laço e nos
  enfeites sem sair do ASCII.
- **Loop determinístico:** todas as oscilações são harmônicos inteiros do ângulo do loop;
  partículas (neve binária, brasas, poeira) usam ciclos inteiros. Por isso o primeiro e o último
  quadro são visualmente equivalentes (medido: 5 pixels diferentes em 636.870).
- **Movimento:** chamas em línguas separadas e brasas subindo; luzes da árvore piscando; estrela
  pulsando; neve binária atrás da árvore; poeira no ar; Kitty respirando e balançando a cabeça
  com o laço; o buquê e as patas oscilam juntos; o visco tem fase própria.
- **Luz:** camadas estáticas + dois halos da lareira + uma lavagem direcional de luz + véu
  pré-assado com vinheta e grão gerado em código. Atrás da cabeça há um halo ciano de projeção;
  scanlines de CRT cobrem o palco.

## Direção de arte

- **Assunto:** Hello Kitty como um ícone ASCII compacto, com laço magenta e um buquê ao lado,
  dentro de uma sala de estar transformada em terminal de inverno.
- **Sensação:** um hacker solitário acendendo a lareira às 3 da manhã; calor dentro do CRT.
- **Movimento:** respiração, laço balançando, fogo, brasas, neve binária, luzes e poeira.
- **Superfície:** campo de glifos composto à mão + geradores procedurais; personagem em matriz de
  pontos; scanlines e halo de projeção.
- **Paleta:** vazio quase preto azul-esverdeado, verde-fósforo/ciano, magenta/rosa e âmbar de
  brasa. O fogo aquece a esquerda; a árvore ilumina a direita.

## QA realizado

- Chrome/Chromium via Playwright, headless, canvas de 1065 × 598: **60 fps** medidos por
  timestamps de `requestAnimationFrame` no painel de debug.
- Desktop 1440 × 900 e 1280 × 800; mobile 390 × 844; tela cheia 1440 × 900.
- Mobile 390 × 844 (DPR 2, headless/software): **60 fps**; desktop: **60 fps**. Sem erros de
  console.
- Pausa: 0 pixels de diferença após 2 s, sem avanço de fase; retomada continua do ponto.
- `prefers-reduced-motion`: inicia em repouso, quadro estável, botão **Reproduzir** funcional.
- Loop: 5 pixels diferentes entre as extremidades (ruído de arredondamento), sem salto visível.
- Console limpo: sem erros ou avisos de execução.
- A página não usa arquivos de imagem, SVG externo, emojis ou caracteres Unicode no desenho; a
  sala e a personagem são ASCII. O halo ciano atrás da cabeça e as scanlines são luz/pós, não
  substituem o desenho da personagem.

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
- A personagem é um ícone ASCII compacto, deliberadamente simples. Ela não tenta ser um retrato
  vetorial: olhos, boca, laço e buquê são glifos na grade de 160 × 54. Em zoom extremo, a matriz
  de pontos fica visível — é a textura da peça.
- É uma peça de fã, feita como estudo de ASCII, terminal e luz; Hello Kitty é uma marca da Sanrio.
