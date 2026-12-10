import { buildWaLink, toWibDate, type DashboardSummary } from "@come/shared";
import { Clock, MessageCircle } from "lucide-react";
import Link from "next/link";
import { buttonClassName } from "@/shared/ui/button";
import { endsInText, formatWeekdayDay, reminderText } from "../lib/summary-text";
import { EmptyText, InvitationTitle, MetaLine, SummaryList, SummaryRow, SummarySection } from "./SummarySection";

interface EndingSoonListProps {
  endingSoon: DashboardSummary["endingSoon"];
  today: string;
}

/** Rules 6–9: AKTIF invitations ending within 7 days, nearest first, with a WhatsApp reminder. */
export function EndingSoonList({ endingSoon, today }: EndingSoonListProps) {
  const { items, total } = endingSoon;
  const more = total - items.length;

  return (
    <SummarySection title="Akan berakhir dalam 7 hari" icon={Clock} iconClassName="text-amber-600">
      {items.length === 0 ? (
        <EmptyText>Tidak ada undangan yang berakhir dalam 7 hari.</EmptyText>
      ) : (
        <SummaryList>
          {items.map((item) => (
            <SummaryRow
              key={item.id}
              actions={
                <>
                  {item.customerPhone ? (
                    <a
                      href={buildWaLink(item.customerPhone, reminderText(item))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonClassName({ variant: "outline" })}
                      aria-label={`Ingatkan ${item.customerName ?? "customer"} lewat WhatsApp`}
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
              <MetaLine parts={[item.slug, item.customerName]} />
              <p className="text-sm">
                Berakhir {formatWeekdayDay(toWibDate(item.endsAt))} ·{" "}
                <span className="font-medium">{endsInText(today, item.endsAt)}</span>
              </p>
            </SummaryRow>
          ))}
        </SummaryList>
      )}
      {more > 0 ? <p className="pt-2 text-sm text-muted-foreground">dan {more} undangan lainnya</p> : null}
    </SummarySection>
  );
}
