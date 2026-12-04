import { Card } from "@/components/ui/Card";
import type { ReporterType } from "@/types/report";
import { ComplaintForm } from "./ComplaintForm";
import { SarprasContactCards } from "./SarprasContactCards";

export interface ContactPageProps {
  authorName: string;
  reporterType?: ReporterType;
}

/** Shared complaint form next to the Sarpras contact channels. Used by borrowers and admin gedung. */
export function ContactPage({ authorName, reporterType }: ContactPageProps) {
  return (
    <Card className="flex flex-col gap-10 p-6 md:p-10 lg:flex-row lg:justify-between">
      <ComplaintForm authorName={authorName} reporterType={reporterType} />
      <SarprasContactCards className="lg:max-w-[326px]" />
    </Card>
  );
}
