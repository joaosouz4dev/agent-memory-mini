// Camada de memoria de longo prazo: gravar fato, recuperar por relevancia
// e montar um resumo enxuto para injetar no prompt.
//
// Regra de ouro: content e um FATO ("usa plano empresarial"), nao um TRECHO
// de conversa. Fato curto e denso casa melhor com a pergunta e custa menos token.

import { isExpired } from './store.js';

const DAY_MS = 86400000;

// Cria um registro de memoria com a estrutura minima de producao:
// escopo por usuario, tipo, conteudo, embedding e validade.
export function makeMemory({ userId, kind, content, embedding, ttlDays, now = Date.now() }) {
  return {
    userId, // escopo: memoria e SEMPRE por usuario, nunca global
    kind, // 'perfil' | 'preferencia' | 'episodio' | 'decisao'
    content, // o fato em uma frase, nao a mensagem literal
    embedding, // vetor do content, para recuperar por relevancia
    createdAt: now,
    // Fato duravel (preferencia) pode nao ter validade; episodio expira.
    expiresAt: ttlDays ? now + ttlDays * DAY_MS : null,
  };
}

export function createAgentMemory({ embed, store }) {
  return {
    // Grava um fato duravel sobre o usuario.
    async remember({ userId, kind, content, ttlDays }) {
      const embedding = await embed(content);
      return store.put(makeMemory({ userId, kind, content, embedding, ttlDays }));
    },

    // Recupera SO o que e relevante para o turno atual e monta um resumo
    // enxuto (o fato, nao o paragrafo). Escopo por usuario + top-k.
    async recall({ userId, turn, k = 5, now = Date.now() }) {
      const query = await embed(turn);
      const hits = store.nearest({ userId, query, k, now });
      const summary = hits
        .filter((h) => !isExpired(h, now))
        .map((h) => `- ${h.content}`)
        .join('\n');
      return { hits, summary };
    },

    // Esquecimento: por fato (kind) ou toda a memoria do usuario.
    forget({ userId, kind }) {
      return store.forget({ userId, kind });
    },
  };
}
