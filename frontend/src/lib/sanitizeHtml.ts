import DOMPurify from 'dompurify';

/**
 * Jawaban esai pelamar (Tiptap) berasal dari form PUBLIK dan dirender sebagai HTML di
 * dashboard admin — tanpa sanitasi, siapa pun bisa menyisipkan script yang mencuri
 * admin_token. Hanya tag format teks dasar yang lolos; atribut dibuang semua.
 */
export function sanitizeRichText(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'ul', 'ol', 'li', 'blockquote', 'code', 'pre', 'h1', 'h2', 'h3'],
    ALLOWED_ATTR: [],
  });
}
