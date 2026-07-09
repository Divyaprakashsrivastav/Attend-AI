"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import type { SignalDataPoint } from "@/types/bluetooth-monitoring";

const chartConfig = {
  avgSignal: { label: "Avg signal", color: "var(--chart-2)" },
  peakSignal: { label: "Peak signal", color: "var(--chart-1)" },
  devices: { label: "Devices", color: "var(--chart-4)" },
} satisfies ChartConfig;

interface SignalStrengthChartProps {
  data: SignalDataPoint[];
  className?: string;
}

export function SignalStrengthChart({
  data,
  className,
}: SignalStrengthChartProps) {
  return (
    <ChartContainer
      config={chartConfig}
      className={cn("dashboard-chart h-[280px] w-full", className)}
    >
      <AreaChart
        data={data}
        margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
      >
        <defs>
          <linearGradient id="avgSignalGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.45} />
            <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="peakSignalGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.25} />
            <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="time"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          interval="preserveStartEnd"
          minTickGap={40}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          domain={[0, 100]}
          tickFormatter={(v) => `${v}%`}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              formatter={(value, name) => [
                name === "devices" ? value : `${value}%`,
                chartConfig[name as keyof typeof chartConfig]?.label ?? name,
              ]}
            />
          }
        />
        <Area
          type="monotone"
          dataKey="peakSignal"
          stroke="var(--chart-1)"
          strokeWidth={1.5}
          fill="url(#peakSignalGrad)"
          dot={false}
        />
        <Area
          type="monotone"
          dataKey="avgSignal"
          stroke="var(--chart-2)"
          strokeWidth={2}
          fill="url(#avgSignalGrad)"
          dot={false}
        />
      </AreaChart>
    </ChartContainer>
  );
}
