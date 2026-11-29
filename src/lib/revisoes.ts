/** Identificação de revisão por linha: código preenchido é autoridade; descrição só é fallback no vazio. */
const normalizar = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toUpperCase().replace(/\s+/g, " ");
export const codigoRevisao = (v: string) => normalizar(v).replace(/[.\s]/g, "");
const MOTO = new Set(["0000111", "0000119", "000011B", "0000119B"]);
const CARRO = new Set(["0000105", "00001050", "0000610", "0000616", "0000618", "0000624"]);
const DESC_MOTO = new Set(["BMW SERVICE", "CONTROLE DE RODAGEM", "MUDANCA DE OLEO NO MOTOR"]);
const DESC_CARRO = new Set(["REVISAO", "REVISAO DE VEICULOS", "OLEO DE MOTOR SAV"]);

export function linhaRevisao(tipo: string, cod: string, desc = "", moto = /^N/.test(tipo.trim().toUpperCase())): boolean {
  const t = tipo.trim().toUpperCase();
  if (moto ? !["N7", "N5", "NF", "NG"].includes(t) : !["C7", "M7"].includes(t)) return false;
  const c = codigoRevisao(cod);
  return c ? (moto ? MOTO : CARRO).has(c) : (moto ? DESC_MOTO : DESC_CARRO).has(normalizar(desc));
}

export type LinhaPassagem = { os: string; tipo: string; cod: string; desc?: string; dia?: string };