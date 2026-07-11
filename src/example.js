// Exemplo executavel: node src/example.js
// Usa um embedding fake deterministico (bag-of-words) para nao depender de API.
// Em producao, troque `fakeEmbed` por um modelo de embedding real.

import { createMemoryStore } from './store.js';
import { createAgentMemory } from './memory.js';

// Embedding fake: mapeia palavras para dimensoes fixas. Deterministico e sem custo.
const VOCAB = [
  'plano',
  'empresarial',
  'basico',
  'idioma',
  'portugues',
  'ingles',
  'contato',
  'email',
  'whatsapp',
  'pedido',
  'entrega',
  'suporte',
];

function fakeEmbed(text) {
  const vec = new Array(VOCAB.length).fill(0);
  const words = text.toLowerCase().split(/[^a-zA-Zaeiou]+/);
  for (const w of words) {
    const i = VOCAB.indexOf(w);
    if (i >= 0) vec[i] += 1;
  }
  return Promise.resolve(vec);
}

async function main() {
  const store = createMemoryStore();
  const memory = createAgentMemory({ embed: fakeEmbed, store });

  const ana = 'user:ana';
  const bruno = 'user:bruno';

  // Gravar fatos duraveis (fato, nao transcript).
  await memory.remember({ userId: ana, kind: 'plano', content: 'usa o plano empresarial' });
  await memory.remember({ userId: ana, kind: 'idioma', content: 'prefere portugues no contato' });
  await memory.remember({ userId: bruno, kind: 'plano', content: 'usa o plano basico' });

  // Recuperar por relevancia, escopado ao usuario.
  const r1 = await memory.recall({ userId: ana, turn: 'qual e o meu plano de assinatura?' });
  console.log('[Ana] resumo recuperado:\n' + r1.summary);
  console.log('[Ana] top score:', r1.hits[0]?.score.toFixed(3), '(' + r1.hits[0]?.content + ')');

  // Escopo: a memoria de Bruno nunca aparece para Ana.
  const anaVeBruno = r1.hits.some((h) => h.content.includes('basico'));
  console.log('[escopo] Ana enxerga memoria de Bruno?', anaVeBruno, '(esperado: false)');

  // Atualizar por fato: Ana muda de plano; o fato antigo e substituido, nao acumulado.
  await memory.remember({ userId: ana, kind: 'plano', content: 'migrou para o plano basico' });
  console.log('[atualizar] fatos de Ana apos troca de plano:', store.size(ana), '(esperado: 2)');
  const r2 = await memory.recall({ userId: ana, turn: 'qual e o meu plano?' });
  console.log('[atualizar] plano atual recuperado:', r2.hits[0]?.content);

  // Esquecer: direito ao esquecimento remove tudo do usuario.
  const removed = memory.forget({ userId: ana });
  console.log('[esquecer] fatos removidos de Ana:', removed, '| restante:', store.size(ana));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
