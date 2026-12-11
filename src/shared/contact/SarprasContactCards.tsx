import { MaskIcon } from "@/components/ui/MaskIcon";
import { CONTACT } from "@/config/contact";

// Info boxes inside the page card: `page` fill, no frame (DESIGN.md, Shapes).
const CHANNEL = "flex gap-3 rounded-xl bg-page p-3";
const CHANNEL_LINK = `${CHANNEL} items-center transition-colors hover:bg-primary-soft`;
const CHANNEL_LABEL = "text-xs text-muted";
const CHANNEL_VALUE = "text-sm font-medium text-ink";

function ChannelIcon({ src }: { src: string }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-primary">
      <MaskIcon src={src} size={20} />
    </span>
  );
}

export interface SarprasContactCardsProps {
  className?: string;
}

/** Direct Sarpras contact channels (WhatsApp, Email Support, Alamat Kantor). */
export function SarprasContactCards({ className = "" }: SarprasContactCardsProps) {
  return (
    <section aria-label="Kontak Sarpras" className={`flex w-full flex-col gap-2 ${className}`.trim()}>
      <a href={CONTACT.whatsapp.href} target="_blank" rel="noopener noreferrer" className={CHANNEL_LINK}>
        <ChannelIcon src="/icons/contact-chat.svg" />
        <span className="flex flex-col gap-0.5">
          <span className={CHANNEL_LABEL}>WhatsApp</span>
          <span className={`${CHANNEL_VALUE} tabular-nums`}>{CONTACT.whatsapp.display}</span>
        </span>
      </a>
      <a href={`mailto:${CONTACT.email}`} className={CHANNEL_LINK}>
        <ChannelIcon src="/icons/contact-mail.svg" />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className={CHANNEL_LABEL}>Email Support</span>
          <span className={`${CHANNEL_VALUE} break-all`}>{CONTACT.email}</span>
        </span>
      </a>
      <div className={`${CHANNEL} items-start`}>
        <ChannelIcon src="/icons/contact-location.svg" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className={CHANNEL_LABEL}>Alamat Kantor</span>
          <span className={CHANNEL_VALUE}>{CONTACT.office.name}</span>
          <address className="text-xs leading-[18px] text-muted not-italic">{CONTACT.office.address}</address>
        </div>
      </div>
    </section>
  );
}
