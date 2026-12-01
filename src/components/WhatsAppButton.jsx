import { MessageCircle } from 'lucide-react'
import { STORE_NAME, WHATSAPP_DISPLAY, whatsappLink } from '../lib/config'

/** Floating button: opens a WhatsApp chat with the store number. */
export default function WhatsAppButton() {
  return (
    <a
      className="wa-float"
      href={whatsappLink(`Assalam o Alaikum ${STORE_NAME}, I have a question.`)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat with us on WhatsApp (${WHATSAPP_DISPLAY})`}
      title={`WhatsApp: ${WHATSAPP_DISPLAY}`}
    >
      <MessageCircle size={28} strokeWidth={2.2} />
      <span className="wa-float__label">Chat on WhatsApp</span>
    </a>
  )
}
