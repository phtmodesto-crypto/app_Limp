// Comparação aproximada do filtro Local (cidade + bairro + estado).
// Sem dependências: roda no servidor para cada local distinto do banco.

const CONECTIVOS = new Set(["de", "da", "do", "das", "dos", "e"]);

export interface LocalCandidato {
  cidade: string;
  bairro: string | null;
  estado: string;
}

// "Feu-Rosa / ES" → ["feu", "rosa", "es"]
export function palavrasDoLocal(texto: string): string[] {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((p) => p && !CONECTIVOS.has(p));
}

function distancia(a: string, b: string): number {
  let anterior = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const atual = [i];
    for (let j = 1; j <= b.length; j++) {
      atual[j] = Math.min(
        anterior[j] + 1,
        atual[j - 1] + 1,
        anterior[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    anterior = atual;
  }
  return anterior[b.length];
}

// Letras diferentes aceitas: palavras curtas precisam estar certas ("feu" não vira "céu")
function tolerancia(palavra: string): number {
  if (palavra.length >= 8) return 2;
  if (palavra.length >= 4) return 1;
  return 0;
}

function casaPalavra(digitada: string, doLocal: string): boolean {
  if (digitada === doLocal) return true;
  if (digitada.length <= 2) return false; // UF e siglas: só iguais
  if (doLocal.startsWith(digitada)) return true;
  const t = tolerancia(digitada);
  return t > 0 && Math.abs(digitada.length - doLocal.length) <= t && distancia(digitada, doLocal) <= t;
}

// Todas as palavras digitadas precisam casar com alguma palavra do local, em qualquer ordem
export function casaLocal(termo: string[], local: LocalCandidato): boolean {
  const palavras = palavrasDoLocal(`${local.bairro ?? ""} ${local.cidade} ${local.estado}`);
  // "Feu Rosa" também vale como "feurosa"
  const alvos = [...palavras, ...palavras.slice(1).map((p, i) => palavras[i] + p)];
  const casa = (digitada: string) => alvos.some((alvo) => casaPalavra(digitada, alvo));

  const casadas = termo.map(casa);
  // "feu rosa" digitado separado contra "Feurosa" no cadastro. Aqui sem tolerância a erro:
  // senão "cariacica es" pareceria com "cariacica sp"
  for (let i = 0; i + 1 < termo.length; i++) {
    const junto = termo[i] + termo[i + 1];
    if ((!casadas[i] || !casadas[i + 1]) && alvos.some((alvo) => alvo.startsWith(junto))) {
      casadas[i] = casadas[i + 1] = true;
    }
  }
  return casadas.every(Boolean);
}
