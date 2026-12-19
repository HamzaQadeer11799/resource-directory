import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CategoryChart, WeeklyChart, type ChartItem } from "@/components/dashboard-charts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const day = 24 * 60 * 60 * 1000;
const weekCount = 12;
const weekFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function daysAgo(days: number) {
  return new Date(Date.now() - days * day);
}

async function getWeeklyResponses() {
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const monday = today - ((now.getUTCDay() + 6) % 7) * day;
  const start = new Date(monday - (weekCount - 1) * 7 * day);

  const rows = await prisma.$queryRaw<{ week: Date; count: number }[]>`
    SELECT date_trunc('week', "createdAt") AS week, COUNT(*)::int AS count
    FROM "SurveyResponse"
    WHERE "createdAt" >= ${start}
    GROUP BY 1`;

  const counts = new Map(rows.map((row) => [row.week.getTime(), row.count]));
  const items: ChartItem[] = [];
  for (let i = 0; i < weekCount; i++) {
    const week = start.getTime() + i * 7 * day;
    items.push({ label: weekFormat.format(week), count: counts.get(week) ?? 0 });
  }
  return items;
}

async function getCategoryCounts() {
  const categories = await prisma.category.findMany({
    select: {
      name: true,
      _count: { select: { resources: { where: { isActive: true } } } },
    },
  });

  const items = categories
    .map((category) => ({ label: category.name, count: category._count.resources }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  if (items.length <= 8) {
    return items;
  }
  const rest = items.slice(7).reduce((sum, item) => sum + item.count, 0);
  return [...items.slice(0, 7), { label: "Other", count: rest }];
}

export default async function DashboardPage() {
  await requireAdmin();

  const [live, pending, recent, approved, rejected, weekly, categories] = await Promise.all([
    prisma.resource.count({ where: { isActive: true } }),
    prisma.surveyResponse.count({ where: { status: "PENDING" } }),
    prisma.surveyResponse.count({
      where: { createdAt: { gte: daysAgo(30) } },
    }),
    prisma.surveyResponse.count({ where: { status: "APPROVED" } }),
    prisma.surveyResponse.count({ where: { status: "REJECTED" } }),
    getWeeklyResponses(),
    getCategoryCounts(),
  ]);

  const reviewed = approved + rejected;
  let approvalRate = "-";
  if (reviewed > 0) {
    approvalRate = `${Math.round((approved / reviewed) * 100)}%`;
  }

  const stats = [
    { label: "Live resources", value: live, href: "/admin/resources?status=active" },
    { label: "Waiting for review", value: pending, href: "/admin/survey/responses?status=PENDING" },
    { label: "Responses, last 30 days", value: recent, href: "/admin/survey/responses" },
    { label: "Approval rate", value: approvalRate, note: `${approved} of ${reviewed} reviewed` },
  ];

  const hasResponses = weekly.some((item) => item.count > 0);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader>
              <CardDescription>{stat.label}</CardDescription>
              <CardTitle className="text-3xl tabular-nums">{stat.value}</CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground text-sm">
              {stat.href ? (
                <Link
                  href={stat.href}
                  className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
                >
                  View
                </Link>
              ) : (
                <p className="flex min-h-11 items-center">{stat.note}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Responses per week</CardTitle>
            <CardDescription>Last 12 weeks, all statuses</CardDescription>
          </CardHeader>
          <CardContent>
            {hasResponses ? (
              <WeeklyChart items={weekly} />
            ) : (
              <p className="text-muted-foreground py-10 text-center">No responses yet.</p>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Resources by category</CardTitle>
            <CardDescription>
              Live resources only. One resource can be in more than one category.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {categories.length > 0 ? (
              <CategoryChart items={categories} />
            ) : (
              <p className="text-muted-foreground py-10 text-center">No live resources yet.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
