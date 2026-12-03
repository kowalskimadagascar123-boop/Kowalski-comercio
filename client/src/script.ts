import type { Company } from "./api";

// Sequência de qualificação (mensagens preparadas; o administrador revisa e envia)
export function buildMessage(c: Company, seller: string): string {
  const sign = seller ? `\n— ${seller}` : "";
  if (c.qual_step === 0) return `Olá, tudo bem? Falo com a equipe da ${c.name}?\nVocês já possuem um site para o estabelecimento?${sign}`;
  if (c.qual_step === 1) return `Trabalho com criação de sites e gostaria de saber se vocês teriam interesse em conhecer meu serviço.${sign}`;
  if (c.qual_step === 2) return `Legal! Quanto vocês teriam disponível para investir na criação de um site?${sign}`;
  return "";
}

export const waLink = (c: Company, text: string) => {
  const digits = (c.phone_intl ?? "").replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : "";
};
