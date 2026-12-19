import type { Snapshot } from "@/lib/survey";

export function SurveyIntro({ snapshot }: { snapshot: Snapshot }) {
  return (
    <header className="mb-10 flex flex-col gap-4">
      <h1 className="text-3xl font-semibold tracking-tight break-words">{snapshot.title}</h1>
      {snapshot.introText && (
        <p className="text-muted-foreground leading-relaxed whitespace-pre-line">
          {snapshot.introText}
        </p>
      )}
      {snapshot.deadlineText && <p className="font-medium">{snapshot.deadlineText}</p>}
      {snapshot.contactName && (
        <p className="text-muted-foreground text-sm">
          Questions? Contact {snapshot.contactName}
          {snapshot.contactEmail && (
            <>
              {" at "}
              <a href={`mailto:${snapshot.contactEmail}`} className="underline underline-offset-4">
                {snapshot.contactEmail}
              </a>
            </>
          )}
        </p>
      )}
      <p className="text-muted-foreground text-sm">
        Fields marked with <span className="text-destructive">*</span> are required.
      </p>
    </header>
  );
}
