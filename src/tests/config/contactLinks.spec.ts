import {
  INSTAGRAM_URL,
  WHATSAPP_EMPTY_ORDER,
  WHATSAPP_MAINTENANCE_HELLO,
  WHATSAPP_NUMBER,
  WHATSAPP_ORDER_HELLO,
  WHATSAPP_PASTE_HINT,
  whatsappLink,
} from "src/config/contactLinks";

describe("links oficiais de conversa em um clique", () => {
  test("monta wa.me com a mensagem percent-encoded", () => {
    const message = "Olá, Ana! 🍰\n2 itens";
    expect(whatsappLink(message)).toBe(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`,
    );
  });

  test("o número vai sem pontuação, como o WhatsApp exige", () => {
    expect(WHATSAPP_NUMBER).toMatch(/^\d{12,13}$/);
  });

  test("nenhuma mensagem volta a depender do encurtador desativado", () => {
    for (const message of [
      WHATSAPP_ORDER_HELLO,
      WHATSAPP_MAINTENANCE_HELLO,
      WHATSAPP_PASTE_HINT,
      WHATSAPP_EMPTY_ORDER,
    ]) {
      const link = whatsappLink(message);
      expect(link.startsWith("https://wa.me/")).toBe(true);
      expect(link).not.toContain("whatsa.me");
      expect(link).toContain("?text=");
    }
  });

  test("o Instagram continua centralizado", () => {
    expect(INSTAGRAM_URL).toBe("https://www.instagram.com/anadoces_rj/");
  });

  test("as mensagens prontas não trazem emoji, que o wa.me troca por U+FFFD", () => {
    for (const message of [
      WHATSAPP_ORDER_HELLO,
      WHATSAPP_MAINTENANCE_HELLO,
      WHATSAPP_PASTE_HINT,
      WHATSAPP_EMPTY_ORDER,
    ]) expect(message).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});
