import Image from "next/image";
import { formatAnswer, type Answer, type SnapshotField } from "@/lib/survey";

type Props = {
  fields: SnapshotField[];
  answers: Record<string, Answer>;
  imagePath: string | null;
};

type Section = {
  title: string;
  fields: SnapshotField[];
};

function groupBySection(fields: SnapshotField[]) {
  const sections: Section[] = [];
  fields.forEach((field) => {
    if (field.type === "SECTION_HEADING") {
      sections.push({ title: field.label, fields: [] });
      return;
    }
    if (sections.length === 0) {
      sections.push({ title: "", fields: [] });
    }
    sections[sections.length - 1].fields.push(field);
  });
  return sections.filter((section) => section.fields.length > 0);
}

function AnswerValue({
  field,
  answer,
  imagePath,
}: {
  field: SnapshotField;
  answer?: Answer;
  imagePath: string | null;
}) {
  if (field.type === "IMAGE") {
    if (!imagePath) {
      return <span className="text-muted-foreground">No image uploaded</span>;
    }
    return (
      <Image
        src={`/api/uploads/${imagePath}`}
        alt="Uploaded image"
        width={240}
        height={180}
        unoptimized
        className="h-auto w-60 max-w-full rounded-lg border object-cover"
      />
    );
  }

  const values = formatAnswer(field, answer);
  if (values.length === 0) {
    return <span className="text-muted-foreground">Not answered</span>;
  }
  if (values.length === 1) {
    return <span className="whitespace-pre-line">{values[0]}</span>;
  }
  return (
    <ul className="list-disc space-y-1 pl-5">
      {values.map((value) => (
        <li key={value}>{value}</li>
      ))}
    </ul>
  );
}

export function ResponseAnswers({ fields, answers, imagePath }: Props) {
  return (
    <div className="flex flex-col gap-8">
      {groupBySection(fields).map((section, index) => (
        <section key={`${section.title}-${index}`} className="flex flex-col gap-4">
          {section.title && (
            <h2 className="border-b pb-2 text-lg font-semibold">{section.title}</h2>
          )}
          <dl className="grid gap-x-6 gap-y-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            {section.fields.map((field) => (
              <div key={field.key} className="contents">
                <dt className="text-muted-foreground text-sm font-medium">{field.label}</dt>
                <dd className="text-sm break-words">
                  <AnswerValue field={field} answer={answers[field.key]} imagePath={imagePath} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
