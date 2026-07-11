# agent-memory-mini

Memória de longo prazo mínima para um agente de atendimento. Faz o agente lembrar do cliente entre sessões sem estourar a janela de contexto nem carregar dado obsoleto: grava fatos duráveis com escopo por usuário, recupera só o que é relevante para o turno via similaridade e injeta um resumo enxuto no prompt.

Companion de código do artigo [Memória de longo prazo para agentes de atendimento](https://joaovictorsouza.dev/blog/memoria-longo-prazo-agentes-atendimento).

## Ideia central

A janela de contexto não é memória. A janela é volátil, limitada e cara; a memória de longo prazo é persistente, ilimitada e barata de guardar. A memória é a fonte, a janela é a vitrine: você guarda muito e mostra pouco.

- **Fato, não transcript:** grava `usa o plano empresarial`, não a mensagem literal.
- **Escopo por usuário:** toda busca é presa ao `userId`. A memória nunca cruza a fronteira entre clientes.
- **Recuperação por relevância:** transforma o turno em embedding e traz os `top-k` fatos mais próximos, não os mais recentes.
- **Atualizar e esquecer:** substitui o fato quando ele muda e apaga a memória do usuário quando ele pede (direito ao esquecimento).

## Instalação

```bash
git clone https://github.com/joaosouz4dev/agent-memory-mini.git
cd agent-memory-mini
npm start
```

Não há dependências externas: o exemplo usa um embedding fake determinístico para rodar sem chave de API.

## Uso

```js
import { createMemoryStore, createAgentMemory } from './src/index.js';

const store = createMemoryStore();
const memory = createAgentMemory({ embed: meuEmbedder, store });

// Grava um fato duravel sobre o usuario.
await memory.remember({ userId: 'user:ana', kind: 'plano', content: 'usa o plano empresarial' });

// Recupera so o que e relevante para o turno, escopado ao usuario.
const { summary } = await memory.recall({ userId: 'user:ana', turn: 'qual e o meu plano?' });
// summary -> "- usa o plano empresarial"  (injeta isso no prompt)

// Direito ao esquecimento.
memory.forget({ userId: 'user:ana' });
```

Troque o `embed` por um modelo de embedding real e o `store` em memória por um índice vetorial com filtro por `userId` para levar a produção.

## Estrutura

- `src/store.js` - store escopado por usuário, busca por cosseno, TTL e esquecimento.
- `src/memory.js` - camada de gravar fato, recuperar por relevância e montar o resumo.
- `src/example.js` - demonstração executável (escopo, atualização e esquecimento).

## Licença

MIT. Veja [LICENSE](LICENSE).
