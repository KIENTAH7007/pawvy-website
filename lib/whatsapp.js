// Single place for the shop's WhatsApp contact (Janice's number), used by the floating
// chat button and by the cart's overseas-order message.
export const WHATSAPP_NUMBER = '6596894853'; // Janice's WhatsApp
export const whatsappLink = (message) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
