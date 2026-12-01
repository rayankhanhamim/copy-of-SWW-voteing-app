export const DEFAULT_VOTING_URL = 'https://sww-voting-app.vercel.app/';

export const DEFAULT_WHATSAPP_TEMPLATE = [
  'Dear [Name],',
  'Here are your details for the SWW Committee voting:',
  'Member ID: [Member ID]',
  'Unique Code: [Unique Code]',
  'URL: [URL]',
  'Please use your Member ID and Unique Code to cast your vote. Do not share your code with anyone. Your vote is important to us. Thank you!',
  '                      Rayan Khan Hamim,',
  '                       IT Head, SWW',
].join('\n');

export function formatWhatsAppMessage(params: {
  name?: string | null;
  memberId: string;
  code: string;
  url?: string | null;
  template?: string | null;
}): string {
  const url = params.url?.trim() || DEFAULT_VOTING_URL;
  const displayName = params.name?.trim() || params.memberId;
  const tpl = params.template?.trim() ? params.template : DEFAULT_WHATSAPP_TEMPLATE;

  return tpl
    .replace(/\[Name\]|\{name\}/gi, displayName)
    .replace(/\[Member\s*ID\]|\{memberId\}|\{member_id\}/gi, params.memberId)
    .replace(/\[Unique\s*Code\]|\{code\}|\{unique_code\}/gi, params.code)
    .replace(/\[URL\]|\{url\}/gi, url);
}

export function normalizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return '';
  // Auto-prepend Bangladesh country code (88) for local 11-digit numbers starting with 01
  if (digits.startsWith('01') && digits.length === 11) {
    return `88${digits}`;
  }
  return digits;
}

export function buildWaMeUrl(whatsapp: string, message: string): string {
  const phone = normalizeWhatsAppNumber(whatsapp);
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${phone}?text=${encoded}`;
}
