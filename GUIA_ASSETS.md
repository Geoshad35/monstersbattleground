# Guia do projeto Tríade — criaturas, evolução, golpes e imagens

Este guia é para quem edita o projeto no **Visual Studio / VS Code**. Cada seção diz **qual arquivo abrir**, **o que procurar (Ctrl+F)**, **o que colar** e **onde salvar as imagens**.

> **Regra de ouro:** depois de salvar qualquer arquivo ou imagem, atualize a página com **Ctrl+F5**. Se algo não aparecer, aperte **F12 → Console** e veja se há uma linha vermelha (nome de arquivo errado ou vírgula faltando). O jogo também avisa no Console quando um registro de arte aponta para uma criatura ou forma que não existe.

---

## 0) Como o projeto está organizado

```
projeto/
├─ index.html      tela e estilos (CSS)
├─ game.js         regras do jogo (só mexa se for lógica nova; peça por aqui)
├─ data.js         DADOS: criaturas, formas, golpes, itens, cores, balanceamento   ← você edita
├─ sprites.js      REGISTRO das imagens externas (arte por forma, botões, animações) ← você edita
├─ assets.js       imagens embutidas (não editar à mão: é enorme)
├─ audio/tema.mp3  música da tela inicial e da seleção
├─ sprites/        miniaturas no mapa, uma por forma          (PNG)
├─ heroes/         arte da carta e retrato, um par por forma  (JPG/PNG)
├─ skills/         imagem dos botões de golpe                  (PNG)
├─ items/          imagem dos itens da loja                    (PNG)
└─ fx/             animações dos golpes                        (APNG ou GIF)
```

**Regras de nome (valem para tudo):** minúsculas, sem acento, sem espaço, `_` no lugar de espaço.

**Nome dos arquivos de criatura:** `<key>_<número da forma>` — exemplo para a key `flamix`:
`sprites/flamix_1.png`, `heroes/flamix_1_card.jpg`, `heroes/flamix_1_icon.jpg`, depois `flamix_2…`, `flamix_3…`.

O arquivo `triade.html` (versão de um arquivo só) embute tudo o que estiver **registrado em `sprites.js`** (existindo o arquivo na pasta, ele entra). No `index.html` as pastas são lidas direto.

---

## 1) Nova criatura (dados base, atributos e formas)

**Arquivo:** `data.js` → procure `NOVAS CRIATURAS` (fim da lista `HERO_DATA`). Coloque uma **vírgula** depois da chave da última criatura e cole:

```js
  {key:"flamix",name:"Flamix",style:"melee",cls:"attacker",stats:[900,115,28,95,30,64],
   evo:[{name:"Flamera",at:16,stats:[1100,140,40,120,45,75]},
        {name:"Flamerion",at:36}],
   passive:["Nome da passiva","Descrição da passiva."],
   skills:null}
```

| Campo | O que é |
|---|---|
| `key` | id curto: minúsculo, sem acento nem espaço. **Nunca mude depois** (os arquivos de imagem e o `BTN_COLORS` usam a key). Se omitir, vale o nome em minúsculas |
| `name` | nome da **forma 1** |
| `style` | `"melee"` (ataca no mesmo ponto) ou `"ranged"` (alcance de 1 ponto de adjacência) |
| `cls` | classe: `"attacker"` Atacante (vermelho) · `"suporter"` Suporte (verde-água) · `"agile"` Ágil (amarelo) · `"tanker"` Tanque (azul) · `"dynamic"` Dinâmico (**roxo**) |
| `stats` | **[HP, Atk, Def, Sp.Atk, Sp.Def, Speed]** da forma 1, nesta ordem. No nível 1 vale 20% do valor e cresce +12% por nível |
| `evo` | **formas seguintes** (veja abaixo). Omita = a criatura só tem 1 forma |
| `passive` | `["Nome","Descrição"]` (só texto por enquanto; a lógica é feita comigo) |
| `skills` | `null` ou os golpes com escolha (seção 6) |

> A **posição** na lista é o id interno. **Sempre adicione no FINAL**, nunca no meio.
> Os campos antigos `desc` e `story` não existem mais (não aparecem no jogo); se sobrarem em alguma criatura, são ignorados.

### Formas e evolução
- Sem `evo` → 1 forma · 1 item em `evo` → 2 formas · 2 itens → 3 formas (máximo 3).
- Cada item de `evo` tem `name` (nome da forma), `at` (**nível em que evolui para essa forma**) e `stats` (opcional: se omitir, a forma ganha +15% em cada atributo sobre a anterior).
- Exemplo acima: Flamix → **Flamera no nível 16** → **Flamerion no nível 36**.
- ⚠️ O nível máximo da partida é `XP.maxLevel` (hoje **15**, em `data.js`). Se uma evolução usa `at` maior que isso, ela nunca acontece: aumente `XP.maxLevel`.
- Ao evoluir, trocam sozinhos: a miniatura no mapa, a arte da carta de baixo, o retrato, o nome e os atributos. Aparece o aviso “evoluiu!”.
- Atributos mostrados no jogo (ícones cinza, nome ao passar o mouse): HP, Atk, Def, Sp.Atk, Sp.Def, Speed.
  - **Speed** = chance (%) do oponente **errar** o golpe (miss) e ordem de ação. **Atk/Def** valem para golpes físicos e **Sp.Atk/Sp.Def** para golpes especiais (seção 6).

**Cores dos botões de golpe da criatura** — `data.js`, procure `BTN_COLORS`, uma linha por `key`:
```js
  flamix:{a:'#e8905a',u:'#d9667a'},   // a = golpes 1 e 2 · u = ultimate
```
Se esquecer, usa uma cor padrão.

Sem imagem registrada, a criatura aparece com um quadrado cinza com a inicial. As imagens vêm na seção 2.

### Itens de teste (apague quando terminar)
- No começo do `data.js` há `const SKILL_DEMO=true;`. Com `true`, toda criatura **sem golpes** recebe 2 opções de teste por slot (“Golpe Teste 1A/1B…”), só para testar a escolha de golpes. Quando suas criaturas tiverem golpes, mude para `false`.
- Gurdoc (3 formas, níveis 4 e 8) e Zur (2 formas, nível 6) são **exemplos** de evolução: apague ou troque.
- Botão **“Nível +1”** no cabeçalho da partida (teste): sobe 1 nível da criatura selecionada, para testar evolução e escolha de golpes.

---

## 2) Arte da criatura, forma por forma

**Arquivo:** `sprites.js` → bloco `ART`. Uma entrada por criatura (a chave é a `key`); dentro, **uma linha por forma**, na ordem 1, 2, 3:

```js
  flamix:[
    {sprite:'sprites/flamix_1.png',face:'r',card:'heroes/flamix_1_card.jpg',icon:'heroes/flamix_1_icon.jpg'},
    {sprite:'sprites/flamix_2.png',face:'r',card:'heroes/flamix_2_card.jpg',icon:'heroes/flamix_2_icon.jpg'},
    {sprite:'sprites/flamix_3.png',face:'r',card:'heroes/flamix_3_card.jpg',icon:'heroes/flamix_3_icon.jpg'}
  ],
```
(vírgula entre as formas; sem vírgula depois da última; vírgula depois do `]` se houver outra criatura abaixo)

| Campo | Arquivo | Formato |
|---|---|---|
| `sprite` | **miniatura no mapa** (`sprites/`) | **PNG de fundo transparente**; personagem inteiro, **pés encostados na borda de baixo**, centralizado; qualquer tamanho (o jogo ajusta) |
| `face` | — | para onde o desenho **original** olha: `'l'` esquerda, `'r'` direita, `'f'` frente. O jogo espelha sozinho (time de baixo olha para a direita, o de cima para a esquerda) |
| `card` | **arte da carta da partida e do tooltip** (`heroes/`) | **440 × 240 px** JPG/PNG. Na carta da partida aparece a metade esquerda e a parte de cima: deixe o rosto/corpo ali |
| `icon` | **retrato** (`heroes/`) | **300 × 225 px** (4:3) JPG/PNG, rosto centralizado. Aparece na seleção e nos círculos do painel de batalha |

- **Seleção x partida:** na tela de seleção (cartas, vagas embaixo e tooltip) aparece sempre a **forma FINAL** da criatura (ex.: Blastoise): nome, `card` e `icon` da última forma. Ao começar a partida, a carta, o retrato e a miniatura são os da **forma 1** (Squirtle) e evoluem com o nível. O tooltip continua mostrando a linha evolutiva completa.
- **Todos os campos são opcionais.** Se a forma 2 não tiver `card`, usa o da forma 1; e assim por diante.
- O **tooltip de evolução** (ao passar o mouse na carta) mostra a miniatura de cada forma (se não tiver `sprite`, usa o `icon`), o nome em azul, a classe embaixo e o nível entre as setas.
- Para **trocar** uma imagem, sobrescreva o arquivo (mesmo nome) e Ctrl+F5.

Checklist para uma criatura de 3 formas: 3 miniaturas + 3 cartas + 3 retratos = **9 arquivos**, e 3 linhas no `ART`.

---

## 3) Novo item para a loja

**Arquivo:** `data.js` → procure `NOVOS ITENS` (fim da lista `ITEMS`). Vírgula depois do último item e cole:

```js
{id:'iron_ring',name:'Iron Ring',price:90,ab:'IR',col:'#7a8794',use:false,desc:'Aumenta a defesa em +5.'}
```

| Campo | O que é |
|---|---|
| `id` | identificador único (minúsculo, sem espaço); também o nome do arquivo da imagem |
| `name`, `price`, `desc` | nome, preço em gold e descrição |
| `ab`, `col` | 2 letras e cor usadas enquanto não há imagem |
| `use` | `false` = passivo (vale na mochila) · `true` = item de uso (botão “usar”, consome) |
| `cat` | (opcional) `'initial'` (padrão) ou `'power'` (aba *Power Itens*) |

**Imagem:** `items/iron_ring.png` — **PNG transparente, 64 × 64 px**. Registre em `sprites.js`, bloco `ITEM_IMAGES`:
```js
const ITEM_IMAGES={
  iron_ring:'items/iron_ring.png',
};
```
**Efeito do item:** a entrada só cria o item na loja; o efeito precisa de código (passivos na função `bon(k)`, itens de uso em `execUse(k,i)`). Me mande a descrição do efeito. O item “Branch” soma +2 em **todos os seis** atributos.

---

## 4) Imagem do botão de um golpe

**Pasta:** `skills/` · **Arquivo:** `skills/<id do golpe>.png` (o `id` é o campo `id:` do golpe em `data.js`).

- **PNG transparente, 128 × 128 px**, desenho inteiro e centralizado (no botão aparece pequeno: traços grossos, formas simples).
- **Registro:** `sprites.js` → `SKILL_IMAGES`:
```js
const SKILL_IMAGES={
  bola_fogo:'skills/bola_fogo.png',
  chicote_vinha:'skills/chicote_vinha.png',
};
```
- Aparece no botão da seleção, no botão do painel de batalha, no tooltip da carta e **na tela de escolha de golpe**. Sem imagem o botão mostra o nome.
- O **ataque básico** de todos usa sempre o ícone de alvo.
- A **cor de fundo** do botão vem de `BTN_COLORS` (seção 1).
- Dois golpes **nunca** devem ter o mesmo `id` (inclusive as duas opções de um slot).

---

## 5) Animação de golpe (efeito)

**Pasta:** `fx/` · **Arquivo:** `fx/<id>.png` (APNG) ou `fx/<id>.gif`

| Item | Formato |
|---|---|
| Tipo | **APNG** (`.png` animado) ou **GIF**, fundo **transparente** |
| Tamanho | quadrado, **180–256 px** |
| Quadros | 6 a 20, cerca de 80–120 ms cada |
| Efeito no alvo | desenhe **centralizado** (tamanho padrão no mapa: 165) |
| Projétil | desenhe **apontando para a direita**, impacto a **80% da largura**, na altura do meio (tamanho padrão: 250) |

**Registro:** `sprites.js` → bloco `FX_FILES`:
```js
const FX_FILES={
  bola_fogo:{file:'fx/bola_fogo.png',ms:800,aim:true},                  // projétil
  chama_alvo:{file:'fx/chama_alvo.png',ms:800},                         // efeito no alvo
  aura:{file:'fx/aura.png',ms:1000,self:true,size:200},                 // efeito em si mesmo
};
```
`ms` = duração total · `aim` = projétil · `self` = em si mesmo · `size` = tamanho (opcional).
**Ligação com o golpe:** no golpe, `fx:'bola_fogo'` (mesmo id).

(Os arquivos antigos `fx/arrow_rain.png` e `fx/power_shot.png` continuam na pasta mas **não estão registrados**: eram dos golpes antigos.)

---

## 6) Golpes com ESCOLHA (skill 1, skill 2 e ultimate)

Cada criatura tem 4 slots: **Atk Basic** (todos têm igual, nível 1) e **s1, s2, ult**. Cada slot de s1/s2/ult tem **2 opções**; ao chegar no nível de liberação (`SKILL_UNLOCK`: **s1 = nível 2, s2 = nível 3, ult = nível 5**) o jogador **escolhe 1 das 2** para o resto da partida (uma tela de escolha para a partida até ele decidir; o tempo do turno fica parado). A IA escolhe sozinha, ao acaso. Se o slot tiver **só 1 opção**, ela é automática; se não tiver nenhuma, fica “Em breve”.

Em `data.js`, no `skills` da criatura:

```js
  skills:{
    s1:[
      {id:'bola_fogo',name:'Bola de Fogo',cd:1,mana:12,target:'enemy',power:1.4,dmg:'special',fx:'bola_fogo',
       desc:'Descrição que aparece no tooltip.'},
      {id:'garra_ardente',name:'Garra Ardente',cd:1,mana:12,target:'enemy',power:1.6,
       status:{burn:{turns:2,pct:5}},desc:'...'}
    ],
    s2:[ {opção A}, {opção B} ],
    ult:[ {opção A}, {opção B} ]
  }
```
Na **seleção** (tooltip da carta) cada slot mostra as 2 opções empilhadas; **na partida** só aparece o golpe escolhido.

| Campo | O que é |
|---|---|
| `id` | identificador único (nome do arquivo da imagem) |
| `name`, `desc` | nome e descrição (parágrafo do topo do tooltip) · `lore` opcional (itálico no fim) |
| `cd` | turnos de recarga. **1 = bloqueada no turno seguinte**, 2 = bloqueada nos 2 seguintes… |
| `mana` | custo em **SP** |
| `target` | `'enemy'` · `'ally'` · `'self'` · `'area'` · `'clone'` · `'jumpbomb'` · `'dash'` (os três últimos são mecânicas especiais: peça comigo) |
| `power` | multiplicador (`1.2` = 120% do Atk ou do Sp.Atk) |
| **`dmg`** | **tipo de dano**: omita = **físico** (usa Atk do atacante e Def do alvo) · `'special'` = **especial** (usa Sp.Atk e Sp.Def). O tooltip mostra “Físico” (vermelho) ou “Especial” (azul) |
| `range` | alcance em pontos (padrão: 0 melee, 1 ranged); em `'area'` é o raio |
| `status` | `{burn:{turns:2,pct:5}}` queimadura (% da vida por turno), vale a partir do próximo turno |
| `buff` / `selfBuff` | bônus no alvo / em si: `{def:{pct:10,turns:1}}`. Chaves aceitas: **`atk`, `spatk`, `def`, `spdef`, `spd`**. Valem a partir do próximo turno |
| `ricochet` | `{radius:1,power:.05}` dano nos alvos ao redor do primeiro |
| `fx` | id da animação (seção 5) |

Skills com cura, escolha de efeito, clone ou salto usam campos extras (`heal`, `choices`, `ttl`…): descreva o golpe e eu monto.

Para **testar**: deixe `SKILL_DEMO=true` (seção 1) ou use o botão **Nível +1**.

---

## 7) Classes

As classes ficam em `CLASSES` (`data.js`): Atacante (vermelho), Tanque (azul), Suporte (verde-água), Ágil (amarelo) e **Dinâmico (roxo `#9b59d6`)**. Na seleção, as 5 aparecem **lado a lado em uma única linha**, nesta ordem: Atacantes · Suportes · Ágeis · Tanques · Dinâmicos; as criaturas de cada classe empilham **dentro** da própria coluna. A coluna Dinâmicos fica vazia até existir uma criatura com `cls:"dynamic"`.

---

## 8) Música

`audio/tema.mp3` (para trocar, sobrescreva mantendo o nome). Toca na tela inicial e na seleção e **para quando a batalha começa**; botão de som no canto superior direito.

---

## 9) Resumo rápido

| Quero… | Onde | Arquivo / formato | Registrar em |
|---|---|---|---|
| Nova criatura | `data.js` | bloco no fim de `HERO_DATA` | — |
| Forma 2 / 3 | `data.js` | `evo:[{name,at,stats}]` | — |
| Cores dos botões | `data.js` | linha em `BTN_COLORS` (por `key`) | — |
| Miniatura (por forma) | `sprites/<key>_<n>.png` | PNG transparente, pés embaixo | `ART` → `sprite` + `face` |
| Carta (por forma) | `heroes/<key>_<n>_card.jpg` | 440×240 | `ART` → `card` |
| Retrato (por forma) | `heroes/<key>_<n>_icon.jpg` | 300×225 | `ART` → `icon` |
| Golpes com escolha | `data.js` | `skills:{s1:[A,B],s2:[A,B],ult:[A,B]}` | — |
| Imagem do golpe | `skills/<id>.png` | 128×128 PNG transparente | `SKILL_IMAGES` |
| Animação do golpe | `fx/<id>.png` | APNG/GIF 180–256 px | `FX_FILES` + `fx:'id'` |
| Item da loja | `data.js` | objeto no fim de `ITEMS` | — |
| Imagem do item | `items/<id>.png` | 64×64 PNG transparente | `ITEM_IMAGES` |
| Música | `audio/tema.mp3` | mp3 | — |

### Problemas comuns
- **Imagem não aparece:** nome diferente do registrado (maiúscula/minúscula conta), pasta errada, falta de Ctrl+F5, ou a `key` no `ART` não existe em `data.js` (veja o Console).
- **Página em branco depois de editar:** quase sempre falta vírgula entre duas criaturas/itens/formas ou uma chave/aspas sem fechar. O Console (F12) diz a linha.
- **Criatura olhando para o lado errado:** troque o `face` dela no `ART`.
- **A evolução não acontece:** o `at` é maior que `XP.maxLevel`, ou a forma não existe em `evo`.
- **Golpe não aparece na escolha:** o slot precisa ser um **array** `[ {…}, {…} ]` (com colchetes) e cada golpe com `id` diferente.
