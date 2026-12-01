export const DEFAULT_VOTING_URL = 'https://sww-voting-app.vercel.app/';

export function formatWhatsAppMessage(params: {
  name?: string | null;
  memberId: string;
  code: string;
  url?: string;
}): string {
  const url = params.url?.trim() || DEFAULT_VOTING_URL;
  const displayName = params.name?.trim() || params.memberId;

  return [
    `Dear ${displayName},`,
    `Here are your details for the SWW Committee voting:`,
    `Member ID: ${params.memberId}`,
    `Unique Code: ${params.code}`,
    `URL: ${url}`,
    `Please use your Member ID and Unique Code to cast your vote. Do not share your code with anyone. Your vote is important to us. Thank you!`,
    `                      Rayan Khan Hamim,`,
    `                       IT Head, SWW`,
  ].join('\n');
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
