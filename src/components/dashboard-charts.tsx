"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type ChartItem = { label: string; count: number };

const barColor = "#257de0";
const tickStyle = { fill: "var(--muted-foreground)", fontSize: 12 };
const tooltipStyle = {
  background: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: 8,
  fontSize: 13,
};

function DataTable({
  items,
  labelName,
  countName,
}: {
  items: ChartItem[];
  labelName: string;
  countName: string;
}) {
  return (
    <details className="mt-4 text-sm">
      <summary className="text-muted-foreground flex min-h-11 cursor-pointer items-center">
        Show as table
      </summary>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{labelName}</TableHead>
              <TableHead className="text-right">{countName}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.label}>
                <TableCell>{item.label}</TableCell>
                <TableCell className="text-right tabular-nums">{item.count}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </details>
  );
}

export function WeeklyChart({ items }: { items: ChartItem[] }) {
  return (
    <div>
      <div className="h-64 w-full">
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 600, height: 256 }}
        >
          <BarChart
            data={items}
            margin={{ top: 8, right: 8, bottom: 0, left: -16 }}
            barCategoryGap={2}
          >
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="label"
              tick={tickStyle}
              tickLine={false}
              axisLine={{ stroke: "var(--border)" }}
              interval="preserveStartEnd"
              minTickGap={16}
            />
            <YAxis allowDecimals={false} tick={tickStyle} tickLine={false} axisLine={false} />
            <Tooltip
              cursor={{ fill: "var(--muted)" }}
              contentStyle={tooltipStyle}
              formatter={(value) => [value, "Responses"]}
              labelFormatter={(label) => `Week of ${label}`}
            />
            <Bar dataKey="count" fill={barColor} maxBarSize={24} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable items={items} labelName="Week of" countName="Responses" />
    </div>
  );
}

export function CategoryChart({ items }: { items: ChartItem[] }) {
  return (
    <div>
      <div className="w-full" style={{ height: items.length * 40 + 24 }}>
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 600, height: 240 }}
        >
          <BarChart
            data={items}
            layout="vertical"
            margin={{ top: 0, right: 16, bottom: 0, left: 0 }}
          >
            <CartesianGrid horizontal={false} stroke="var(--border)" />
            <XAxis
              type="number"
              allowDecimals={false}
              tick={tickStyle}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={130}
              tick={tickStyle}
              tickLine={false}
              axisLine={{ stroke: "var(--border)" }}
            />
            <Tooltip
              cursor={{ fill: "var(--muted)" }}
              contentStyle={tooltipStyle}
              formatter={(value) => [value, "Resources"]}
            />
            <Bar dataKey="count" fill={barColor} barSize={24} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable items={items} labelName="Category" countName="Resources" />
    </div>
  );
}
