"use client";

import { motion } from "framer-motion";
import {
  AlertCircle,
  BarChart3,
  Bell,
  Calendar,
  ChevronRight,
  Home,
  LayoutDashboard,
  Settings,
  Users,
} from "lucide-react";

import { SectionContainer } from "@/components/common/section-container";
import { SectionHeader } from "@/components/common/section-header";
import { cn } from "@/lib/utils";

const SIDEBAR_ITEMS = [
  { icon: Home, label: "Overview", active: false },
  { icon: LayoutDashboard, label: "Dashboard", active: true },
  { icon: Users, label: "Students", active: false },
  { icon: Calendar, label: "Sessions", active: false },
  { icon: BarChart3, label: "Analytics", active: false },
  { icon: Settings, label: "Settings", active: false },
];

const ATTENDANCE_ROWS = [
  { name: "Alex Chen", status: "Present", time: "9:02 AM", verified: true },
  { name: "Maria Garcia", status: "Present", time: "9:01 AM", verified: true },
  { name: "James Wilson", status: "Flagged", time: "9:05 AM", verified: false },
  { name: "Sarah Kim", status: "Present", time: "9:00 AM", verified: true },
  { name: "David Park", status: "Present", time: "9:03 AM", verified: true },
];

const CHART_BARS = [35, 55, 40, 70, 50, 85, 65, 90, 75, 95, 80, 88];

function AreaChart() {
  const points = CHART_BARS.map((v, i) => {
    const x = (i / (CHART_BARS.length - 1)) * 100;
    const y = 100 - v;
    return `${x},${y}`;
  }).join(" ");

  return (
    <svg
      viewBox="0 0 100 100"
      className="h-full w-full"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgb(139,92,246)" stopOpacity="0.3" />
          <stop offset="100%" stopColor="rgb(139,92,246)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,100 ${points} 100,100`} fill="url(#areaGrad)" />
      <polyline
        points={points}
        fill="none"
        stroke="rgb(139,92,246)"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function DashboardPreview() {
  return (
    <SectionContainer id="dashboard" className="overflow-hidden">
      <SectionHeader
        badge="Dashboard"
        title="Command center for"
        highlight="every classroom"
        description="Monitor attendance, detect anomalies, and generate reports — all in real time."
      />

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="relative"
      >
        <div className="absolute -inset-4 rounded-3xl bg-gradient-to-r from-violet-500/10 via-transparent to-cyan-500/10 blur-2xl" />

        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0c0c0e] shadow-2xl">
          <div className="flex">
            {/* Sidebar */}
            <aside className="hidden w-52 shrink-0 border-r border-white/10 bg-white/[0.02] p-4 md:block">
              <div className="mb-6 flex items-center gap-2 px-2">
                <div className="size-7 rounded-lg bg-gradient-to-br from-violet-500 to-cyan-500" />
                <span className="text-sm font-semibold">AttendAI</span>
              </div>
              <nav className="space-y-1">
                {SIDEBAR_ITEMS.map((item) => (
                  <div
                    key={item.label}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm",
                      item.active
                        ? "bg-white/10 font-medium text-foreground"
                        : "text-muted-foreground",
                    )}
                  >
                    <item.icon className="size-4" />
                    {item.label}
                  </div>
                ))}
              </nav>
            </aside>

            {/* Main */}
            <div className="flex-1 p-4 md:p-6">
              {/* Top bar */}
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold">Dashboard</h3>
                  <p className="text-xs text-muted-foreground">
                    CS 101 — Computer Science Fundamentals
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="relative flex size-8 items-center justify-center rounded-lg border border-white/10 bg-white/5"
                  >
                    <Bell className="size-3.5" />
                    <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-amber-400" />
                  </button>
                </div>
              </div>

              {/* Stat cards */}
              <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                  { label: "Present", value: "47", change: "+3" },
                  { label: "Absent", value: "5", change: "-1" },
                  { label: "Attendance", value: "90.4%", change: "+2.1%" },
                  { label: "Proxy Alerts", value: "2", change: "0" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-white/10 bg-white/[0.03] p-3"
                  >
                    <p className="text-[10px] text-muted-foreground">
                      {stat.label}
                    </p>
                    <p className="text-xl font-bold">{stat.value}</p>
                    <p className="text-[10px] text-emerald-400">
                      {stat.change}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid gap-4 lg:grid-cols-5">
                {/* Chart */}
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 lg:col-span-3">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-medium">Weekly Attendance</p>
                    <span className="text-[10px] text-muted-foreground">
                      Last 7 days
                    </span>
                  </div>
                  <div className="h-32">
                    <AreaChart />
                  </div>
                </div>

                {/* Notifications */}
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 lg:col-span-2">
                  <p className="mb-3 text-xs font-medium">Notifications</p>
                  <div className="space-y-2">
                    {[
                      {
                        text: "Proxy attempt flagged — James W.",
                        time: "2m ago",
                        type: "alert",
                      },
                      {
                        text: "Session started — CS 101",
                        time: "15m ago",
                        type: "info",
                      },
                      {
                        text: "Report generated successfully",
                        time: "1h ago",
                        type: "success",
                      },
                    ].map((n) => (
                      <div
                        key={n.text}
                        className="flex items-start gap-2 rounded-lg bg-white/[0.03] p-2"
                      >
                        <AlertCircle
                          className={cn(
                            "mt-0.5 size-3 shrink-0",
                            n.type === "alert"
                              ? "text-amber-400"
                              : "text-muted-foreground",
                          )}
                        />
                        <div>
                          <p className="text-[11px] leading-tight">{n.text}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {n.time}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Table */}
              <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                  <p className="text-xs font-medium">Live Attendance</p>
                  <button
                    type="button"
                    className="flex items-center gap-1 text-[10px] text-muted-foreground"
                  >
                    View all <ChevronRight className="size-3" />
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/5 text-muted-foreground">
                        <th className="px-4 py-2 font-medium">Student</th>
                        <th className="px-4 py-2 font-medium">Status</th>
                        <th className="px-4 py-2 font-medium">Time</th>
                        <th className="hidden px-4 py-2 font-medium sm:table-cell">
                          Verified
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {ATTENDANCE_ROWS.map((row) => (
                        <tr
                          key={row.name}
                          className="border-b border-white/5 last:border-0"
                        >
                          <td className="px-4 py-2.5 font-medium">
                            {row.name}
                          </td>
                          <td className="px-4 py-2.5">
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[10px] font-medium",
                                row.status === "Present"
                                  ? "bg-emerald-500/10 text-emerald-400"
                                  : "bg-amber-500/10 text-amber-400",
                              )}
                            >
                              {row.status}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-muted-foreground">
                            {row.time}
                          </td>
                          <td className="hidden px-4 py-2.5 sm:table-cell">
                            <span
                              className={cn(
                                "text-[10px]",
                                row.verified
                                  ? "text-emerald-400"
                                  : "text-amber-400",
                              )}
                            >
                              {row.verified ? "Yes" : "Review"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </SectionContainer>
  );
}
