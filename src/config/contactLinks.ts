/** Official WhatsApp click-to-chat links, replacing the retired whatsa.me
 * shortener. The supported format (WhatsApp FAQ 5913398998672934) is
 * `https://wa.me/<country-code + number>?text=<percent-encoded message>`: the
 * number carries no punctuation or spaces, and the text must be encoded so
 * accents and line breaks survive the redirect to the app. */

export const WHATSAPP_NUMBER = "5521983022926";
export const INSTAGRAM_URL = "https://www.instagram.com/anadoces_rj/";

/** Every WhatsApp entry point must use this helper: a hand-built query string
 * silently corrupts the preset message. */
export function whatsappLink(text: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

/** Preset messages are deliberately emoji-free: `wa.me` rewrites emoji in the
 * `text` parameter to U+FFFD before redirecting to the app, so a decorated
 * greeting would arrive as replacement characters. Accents, line breaks and
 * `*bold*` marks survive. */
export const WHATSAPP_ORDER_HELLO = "Olá, Ana! Gostaria de fazer um pedido:";
export const WHATSAPP_EMPTY_ORDER =
  "_Olá, Ana_! Gostaria de fazer um pedido:\n*Produtos do pedido*:\n";
export const WHATSAPP_MAINTENANCE_HELLO =
  "Olá, Ana! Vi que o cardápio está em manutenção e gostaria de mais informações.";
export const WHATSAPP_PASTE_HINT =
  'Olá, Ana! *(Substitua copiando sua mensagem aqui com "_Colar_"*)';
