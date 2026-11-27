import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { casaLocal, palavrasDoLocal, type LocalCandidato } from "./localAproximado";

const CAMPOS_BUSCA = ["nomeCompleto", "email", "protocolo", "cargo"];
const CONECTIVOS = new Set(["de", "da", "do", "das", "dos", "e"]);

const COM_ACENTO = "áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ";
const SEM_ACENTO = normalizar(COM_ACENTO);

function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

// translate() em vez de unaccent: não depende de extensão instalada no banco
function contem(coluna: string, termo: string): Prisma.Sql {
  const padrao = `%${normalizar(termo).replace(/[\\%_]/g, "\\$&")}%`;
  return Prisma.sql`lower(translate(${Prisma.raw(`"${coluna}"`)}, ${COM_ACENTO}, ${SEM_ACENTO})) LIKE ${padrao}`;
}

function filtrosBusca(busca: string): { exato: Prisma.Sql; aproximado: Prisma.Sql | null } | null {
  const palavras = normalizar(busca).split(/\s+/).filter(Boolean);
  const relevantes = palavras.filter((p) => !CONECTIVOS.has(p));
  const porPalavra = (relevantes.length ? relevantes : palavras).map(
    (palavra) => Prisma.sql`(${Prisma.join(CAMPOS_BUSCA.map((c) => contem(c, palavra)), " OR ")})`
  );
  if (!porPalavra.length) return null;

  return {
    // todas as palavras, em qualquer ordem: "maria santos" acha "Maria Silva Santos"
    exato: Prisma.join(porPalavra, " AND "),
    // basta uma palavra; usado só quando o exato não acha ninguém (ex.: nome digitado errado)
    aproximado: porPalavra.length > 1 ? Prisma.sql`(${Prisma.join(porPalavra, " OR ")})` : null,
  };
}

// Local é sempre aproximado (lib/localAproximado.ts): compara com cada local distinto do banco.
// null quando o termo não tem palavras úteis (ex.: só "de")
async function idsPorLocal(local: string): Promise<string[] | null> {
  const termo = palavrasDoLocal(local);
  if (!termo.length) return null;
  const locais = await prisma.$queryRaw<(LocalCandidato & { ids: string[] })[]>`
    SELECT array_agg("id") AS "ids", "cidade", "bairro", "estado"
    FROM "Candidatura" WHERE "anonimizado" = false
    GROUP BY "cidade", "bairro", "estado"
  `;
  return locais.filter((l) => casaLocal(termo, l)).flatMap((l) => l.ids);
}

async function idsPorFiltro(filtro: Prisma.Sql): Promise<string[]> {
  const linhas = await prisma.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "Candidatura" WHERE "anonimizado" = false AND ${filtro}
  `;
  return linhas.map((l) => l.id);
}

// null quando Busca e Local estão vazios (nenhum filtro de texto a aplicar)
export async function idsPorBusca(
  busca: string,
  local: string
): Promise<{ ids: string[]; aproximada: boolean } | null> {
  const filtros = filtrosBusca(busca);
  const doLocal = await idsPorLocal(local);
  if (!filtros && !doLocal) return null;
  if (!filtros) return { ids: doLocal!, aproximada: false };

  const noLocal = doLocal ? new Set(doLocal) : null;
  const filtrar = (ids: string[]) => (noLocal ? ids.filter((id) => noLocal.has(id)) : ids);
  const ids = filtrar(await idsPorFiltro(filtros.exato));
  if (ids.length > 0 || !filtros.aproximado) return { ids, aproximada: false };
  const aproximados = filtrar(await idsPorFiltro(filtros.aproximado));
  return { ids: aproximados, aproximada: aproximados.length > 0 };
}
