// Store de memoria em memoria (in-process), escopado por usuario.
// A recuperacao e por relevancia (similaridade de cosseno), nunca por recencia.
// Toda busca e presa a um userId: a memoria NUNCA cruza a fronteira do usuario.

function cosine(a, b) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

export function isExpired(record, now = Date.now()) {
  return record.expiresAt != null && record.expiresAt <= now;
}

export function createMemoryStore() {
  // Map<userId, MemoryRecord[]>
  const byUser = new Map();

  function listFor(userId) {
    if (!byUser.has(userId)) byUser.set(userId, []);
    return byUser.get(userId);
  }

  return {
    // Grava um fato. Se ja existe um fato do mesmo kind, substitui (atualizar por
    // fato, nao por acumulo), evitando dois fatos rivais na base.
    put(record) {
      const list = listFor(record.userId);
      const idx = list.findIndex((r) => r.kind === record.kind);
      if (idx >= 0) list[idx] = record;
      else list.push(record);
      return record;
    },

    // Recupera os top-k fatos mais relevantes para o embedding da consulta,
    // sempre restrito ao userId e descartando o que expirou.
    nearest({ userId, query, k = 5, now = Date.now() }) {
      const list = listFor(userId).filter((r) => !isExpired(r, now));
      return list
        .map((r) => ({ ...r, score: cosine(query, r.embedding) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, k);
    },

    // Esquecimento: remove um fato por kind, ou toda a memoria do usuario
    // (direito ao esquecimento). Retorna quantos fatos foram removidos.
    forget({ userId, kind }) {
      const list = listFor(userId);
      const before = list.length;
      const kept = kind ? list.filter((r) => r.kind !== kind) : [];
      byUser.set(userId, kept);
      return before - kept.length;
    },

    // Util para inspecao/teste.
    size(userId) {
      return listFor(userId).length;
    },
  };
}
