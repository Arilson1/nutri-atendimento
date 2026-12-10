import type { CartaoDados } from "./types";

/** Endereço público do cartão (é este link que vai na tag NFC e no QR code). */
export const linkCartao = (endereco: string) => `${window.location.origin}/#/c/${endereco}`;

/** "Suzane de Carvalho" → "suzane-de-carvalho" */
export function sugerirEndereco(nome: string) {
  return nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
}
export const enderecoValido = (e: string) => /^[a-z0-9](-?[a-z0-9])*$/.test(e) && e.length >= 3 && e.length <= 40;

const digitos = (t: string) => t.replace(/\D/g, "");
/** Número com DDI 55 quando a pessoa digitou só DDD + número. */
export function telefoneInternacional(t: string) {
  const n = digitos(t);
  if (!n) return "";
  return n.length <= 11 ? `55${n}` : n;
}

export function linkInstagram(t: string) {
  const v = t.trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  return `https://instagram.com/${v.replace(/^@/, "").replace(/^(www\.)?instagram\.com\//i, "")}`;
}
export const arrobaInstagram = (t: string) => {
  const l = linkInstagram(t);
  const m = /instagram\.com\/([^/?#]+)/i.exec(l);
  return m ? `@${m[1]}` : t;
};
export const linkSite = (t: string) => (!t.trim() ? "" : /^https?:\/\//i.test(t.trim()) ? t.trim() : `https://${t.trim()}`);
export const linkMapa = (t: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.trim())}`;

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");

async function fotoBase64(url: string): Promise<{ tipo: string; dados: string } | null> {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    const b = await r.blob();
    const tipo = b.type === "image/png" ? "PNG" : b.type === "image/jpeg" ? "JPEG" : null;
    if (!tipo || b.size > 400_000) return null;
    const dados = await new Promise<string>((ok, erro) => {
      const fr = new FileReader();
      fr.onload = () => ok(String(fr.result).split(",")[1] ?? "");
      fr.onerror = erro;
      fr.readAsDataURL(b);
    });
    return { tipo, dados };
  } catch {
    return null;
  }
}

/** Arquivo .vcf para o botão "Salvar contato" (abre a agenda de contatos do celular). */
export async function gerarVCard(c: CartaoDados, link: string) {
  const l = ["BEGIN:VCARD", "VERSION:3.0", `N:${esc(c.nome)};;;;`, `FN:${esc(c.nome)}`];
  if (c.titulo) l.push(`TITLE:${esc(c.titulo)}`);
  const wa = telefoneInternacional(c.whatsapp), tel = telefoneInternacional(c.telefone);
  if (wa) l.push(`TEL;TYPE=CELL:+${wa}`);
  if (tel && tel !== wa) l.push(`TEL;TYPE=WORK,VOICE:+${tel}`);
  if (c.email) l.push(`EMAIL;TYPE=INTERNET:${esc(c.email.trim())}`);
  if (c.endereco_consultorio) l.push(`ADR;TYPE=WORK:;;${esc(c.endereco_consultorio)};;;;`);
  if (c.site) l.push(`URL:${linkSite(c.site)}`);
  if (c.instagram) l.push(`X-SOCIALPROFILE;TYPE=instagram:${linkInstagram(c.instagram)}`);
  l.push(`URL;TYPE=Cartão:${link}`);
  const nota = [c.crn, c.bio].filter(Boolean).join("\n");
  if (nota) l.push(`NOTE:${esc(nota)}`);
  if (c.foto_url) {
    const f = await fotoBase64(c.foto_url);
    if (f) l.push(`PHOTO;ENCODING=b;TYPE=${f.tipo}:${f.dados}`);
  }
  l.push("END:VCARD");
  return l.join("\r\n");
}

export async function baixarVCard(c: CartaoDados, link: string) {
  const txt = await gerarVCard(c, link);
  const url = URL.createObjectURL(new Blob([txt], { type: "text/vcard;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${sugerirEndereco(c.nome) || "contato"}.vcf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Web NFC: só existe no Chrome do Android. */
export const temNFC = () => typeof window !== "undefined" && "NDEFReader" in window;

interface NDEFReaderLike { write(m: { records: { recordType: string; data: string }[] }, o?: { signal?: AbortSignal }): Promise<void> }

export async function gravarNFC(link: string, signal: AbortSignal) {
  const Leitor = (window as unknown as { NDEFReader: new () => NDEFReaderLike }).NDEFReader;
  await new Leitor().write({ records: [{ recordType: "url", data: link }] }, { signal });
}
