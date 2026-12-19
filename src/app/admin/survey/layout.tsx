import { Suspense } from "react";
import { SurveyTabLinks, SurveyTabs } from "@/components/survey-tabs";

export default function SurveyLayout({ children }: LayoutProps<"/admin/survey">) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<SurveyTabLinks pathname="" />}>
        <SurveyTabs />
      </Suspense>
      {children}
    </div>
  );
}
