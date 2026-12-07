# Carta à Primeira · Simulador do Código

Web app (PWA) de treino para o exame de código da carta de condução em Portugal, feita a partir do ebook **“Carta à Primeira”**. Funciona no Chrome do computador e do telemóvel, pode ser instalada como app e trabalha sem internet depois da primeira visita.

## Funcionalidades

| Modo | O que faz |
|---|---|
| **Exame** | 30 perguntas ao acaso, 30 minutos, aprovação com no máximo 3 erros. Podes mudar respostas e saltar entre perguntas. No fim vês o resultado, a nota por tema e a correção (certas e erradas, com explicação). Um exame a meio é guardado e o tempo continua a contar. |
| **Treino por tema** | 11 temas (capítulos 4 a 13 do livro + bónus de mota). Feedback imediato, explicação curta e o capítulo do ebook. Inclui treino misto de 20 perguntas. |
| **Revisão de erros** | Guarda todas as perguntas falhadas (no exame ou no treino). Repete-as por rondas até acertares; cada uma sai da lista quando a acertas. |
| **Progresso** | Percentagem de acerto por tema (com o objetivo de 90%), perguntas vistas e histórico de exames. Fica tudo no `localStorage` do dispositivo. |

Atalhos no computador: `1`–`4` ou `A`–`D` para responder, `Enter` para avançar, `←` `→` para navegar no exame.

## Estrutura

```
index.html              página única da app
css/style.css           estilo (cores do ebook: azul #1E4FD8 e amarelo #FFC72C)
js/app.js               lógica: exame, treino, revisão, progresso
js/sinais.js            sinais e esquemas desenhados em SVG (sem imagens externas)
data/perguntas.json     banco de perguntas  ← é este que editas
sw.js                   service worker (modo offline)
manifest.webmanifest    dados para instalar como app
icons/                  ícones da app
tools/validar.js        verifica o banco de perguntas
```

## Banco de perguntas (`data/perguntas.json`)

251 perguntas (236 entram no Modo Exame; as 15 de mota ficam só no treino). Cada pergunta:

```json
{
  "id": "sin-047",
  "tema": "sinais",
  "capitulo": 4,
  "sinal": "stop",
  "pergunta": "Perante este sinal, devo:",
  "opcoes": ["Parar sempre junto à linha.", "Parar só se vier alguém.", "Abrandar e passar."],
  "correta": 0,
  "explicacao": "O STOP obriga a parar sempre, mesmo sem trânsito."
}
```

- `id`: único. Usa o prefixo do tema e o número seguinte.
- `tema`: um dos `id` da lista `temas` no topo do ficheiro.
- `capitulo`: número do capítulo do ebook.
- `opcoes`: 3 ou 4 respostas.
- `correta`: posição da resposta certa, **a contar do 0** (0 = primeira). A app baralha as opções sempre, por isso podes pôr a certa em primeiro lugar.
- `sinal` (opcional): imagem a mostrar. Ids disponíveis em `js/sinais.js` (por exemplo `stop`, `cedencia`, `sentido-proibido`, `velocidade-maxima-50`, `cruz-abc`).
- Para criar um tema novo, acrescenta-o à lista `temas`. Com `"noExame": true` o tema fica só no treino.

Depois de editar, confirma que está tudo bem (precisa do Node.js):

```bash
node tools/validar.js
```

## Testar no computador

O ficheiro tem de ser servido por HTTP (abrir o `index.html` com duplo clique não carrega as perguntas):

```bash
python3 -m http.server 8000
```

Depois abre `http://localhost:8000`.

## Publicar grátis

**GitHub Pages:** no repositório, *Settings → Pages → Build and deployment*, escolhe *Deploy from a branch*, o branch e a pasta `/ (root)`. O link fica `https://<utilizador>.github.io/<repositorio>/`.

**Netlify:** arrasta a pasta do projeto para app.netlify.com/drop, ou liga o repositório (o `netlify.toml` já está configurado, sem build).

Os caminhos são relativos, por isso funciona em subpastas. Para instalar: abre o link e toca em **Instalar** na página inicial. Se o navegador deixar, abre logo a janela de instalação; se não, a app mostra os passos para Android (Chrome, menu ⋮), iPhone (Safari, Partilhar → Adicionar ao ecrã principal) ou computador. Se o link for aberto dentro do Instagram, Facebook ou WhatsApp, a app pede para abrir primeiro no navegador. O cartão desaparece quando a app já está instalada.

### Atualizar a app depois de publicada

Sempre que mudares perguntas ou ficheiros, aumenta a versão no topo do `sw.js` (`cp-v1` → `cp-v2`). As perguntas são sempre pedidas primeiro à rede, mas mudar a versão garante que todos os telemóveis recebem a versão nova.

## Notas

- As perguntas foram escritas ao estilo do exame com base no ebook. Não são as perguntas oficiais do IMT.
- Regras, coimas e valores seguem o ebook (edição de dezembro de 2026). Confirma sempre em imt-ip.pt e gov.pt.
- O progresso fica só no navegador de cada dispositivo. Limpar os dados do site apaga-o.
