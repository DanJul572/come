import { buildWaLink, formatPhone, type DashboardSummary } from "@come/shared";
import { Hourglass, MessageCircle } from "lucide-react";
import Link from "next/link";
import { buttonClassName } from "@/shared/ui/button";
import { changedAgoText } from "../lib/summary-text";
import { InvitationTitle, MetaLine, SummaryList, SummaryRow, SummarySection } from "./SummarySection";

const REMINDER =
  "Halo, terima kasih sudah memesan undangan digital. Undangan Anda belum diterbitkan. Silakan lengkapi isinya di halaman kelola lalu tekan Terbitkan. Jika ada kendala, balas pesan ini.";

/**
 * docs/features/16-pemesanan-online.md rule 23: bought online, paid more than 7 days ago,
 * still not published. WhatsApp opens a reminder to the customer. Hidden when there is none.
 */
export function PaidNotPublishedList({
  items: list,
  today,
}: {
  items: DashboardSummary["paidNotPublished"];
  today: string;
}) {
  if (list.total === 0) return null;

  return (
    <SummarySection title={`Sudah bayar, belum terbit (${list.total})`} icon={Hourglass} iconClassName="text-sky-600">
      <SummaryList>
        {list.items.map((item) => (
          <SummaryRow
            key={item.id}
            actions={
              <>
                {item.customerPhone ? (
                  <a
                    href={buildWaLink(item.customerPhone, REMINDER)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClassName({ variant: "outline" })}
                    aria-label={`Kirim WhatsApp ke ${item.customerName ?? "customer"}`}
                  >
                    <MessageCircle />
                    WhatsApp
                  </a>
                ) : null}
                <Link href={`/admin/undangan/${item.id}`} className={buttonClassName({ variant: "outline" })}>
                  Buka
                </Link>
              </>
            }
          >
            <InvitationTitle title={item.title} />
            <MetaLine
              parts={[
                item.customerName,
                item.customerPhone ? formatPhone(item.customerPhone) : null,
                `dibayar ${changedAgoText(today, item.paidAt)}`,
              ]}
            />
          </SummaryRow>
        ))}
      </SummaryList>
    </SummarySection>
  );
}
