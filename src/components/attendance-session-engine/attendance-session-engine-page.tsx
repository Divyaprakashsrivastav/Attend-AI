"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  BarChart3,
  Clock,
  Download,
  History,
  Maximize2,
  Pause,
  Play,
  Radio,
  Search,
  ShieldAlert,
  ShieldCheck,
  Square,
  TriangleAlert,
  Users,
} from "lucide-react";
import QRCode from "qrcode";

import { AttendanceProgressRing } from "@/components/attendance-session/attendance-progress-ring";
import { StartSessionModal } from "@/components/attendance-session-engine/start-session-modal";
import { isLoopbackJoinUrl } from "@/lib/attendance-session/session-lookup-error";
import { TeacherBleAdvertiserPanel } from "@/components/bluetooth-monitoring/teacher-ble-advertiser-panel";
import { AnimatedCounter } from "@/components/common/animated-counter";
import { DashboardBackground } from "@/components/dashboard/dashboard-background";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLiveAttendanceSession } from "@/hooks/use-live-attendance-session";
import { bluetoothAttendanceApi } from "@/lib/api/bluetooth-attendance";
import { formatDuration } from "@/lib/attendance-session/utils";
import { resolveServiceUuid } from "@/lib/bluetooth/web-bluetooth-scan";
import { cn } from "@/lib/utils";
import type {
  RiskStatus,
  SessionDetail,
  SessionHistoryItem,
  SessionRecord,
} from "@/types/attendance-session-live";

function formatSessionStatus(status: string) {
  if (status === "ACTIVE") return "LIVE";
  return status;
}

function formatMethod(method: string) {
  return method
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/^\w/, (c) => c.toUpperCase());
}

function getRiskTone(status: RiskStatus | null) {
  switch (status) {
    case "CRITICAL":
      return {
        badge: "border-rose-500/30 bg-rose-500/10 text-rose-300",
        bar: "bg-rose-400",
      };
    case "HIGH":
      return {
        badge: "border-amber-500/30 bg-amber-500/10 text-amber-300",
        bar: "bg-amber-400",
      };
    case "MEDIUM":
      return {
        badge: "border-cyan-500/30 bg-cyan-500/10 text-cyan-300",
        bar: "bg-cyan-400",
      };
    default:
      return {
        badge: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
        bar: "bg-emerald-400",
      };
  }
}

function statusForScore(score: number): RiskStatus {
  if (score >= 75) return "CRITICAL";
  if (score >= 50) return "HIGH";
  if (score >= 25) return "MEDIUM";
  return "LOW";
}

function buildRiskInsights(records: SessionRecord[]) {
  const verified = records.filter(
    (
      record,
    ): record is SessionRecord & {
      risk_score: number;
      risk_confidence: number;
    } => record.risk_score !== null && record.risk_confidence !== null,
  );

  const averageRiskScore = verified.length
    ? Math.round(
        verified.reduce((sum, record) => sum + record.risk_score, 0) /
          verified.length,
      )
    : 0;
  const counts = verified.reduce(
    (acc, record) => {
      const status = record.risk_status ?? statusForScore(record.risk_score);
      acc[status] += 1;
      return acc;
    },
    { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 } as Record<RiskStatus, number>,
  );

  return {
    averageRiskScore,
    averageRiskStatus: statusForScore(averageRiskScore),
    verified,
    counts,
    flaggedCount: counts.HIGH + counts.CRITICAL,
    topRisk:
      [...verified].sort((a, b) => b.risk_score - a.risk_score)[0] ?? null,
  };
}

export function AttendanceSessionEnginePage() {
  const engine = useLiveAttendanceSession();
  const [startOpen, setStartOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedHistory, setSelectedHistory] = useState<SessionDetail | null>(
    null,
  );

  const session = engine.activeSession?.session;
  const isLive = session?.status === "ACTIVE";
  const isPaused = session?.status === "PAUSED";

  const filteredHistory = useMemo(() => {
    return engine.history.filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        item.session_code.toLowerCase().includes(q) ||
        item.class_name.toLowerCase().includes(q) ||
        item.subject_name.toLowerCase().includes(q)
      );
    });
  }, [engine.history, search, statusFilter]);

  const handleSearchHistory = async () => {
    await engine.loadHistory(search, statusFilter);
  };

  const openHistoryDetail = async (item: SessionHistoryItem) => {
    const detail = await engine.loadSessionDetail(item.id);
    setSelectedHistory(detail);
  };

  return (
    <div className="relative min-h-screen">
      <DashboardBackground />
      <div className="relative z-10 space-y-6 p-4 md:p-6">
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <div className="mb-2 flex items-center gap-2">
              <Radio className="size-5 text-violet-400" />
              <Badge
                variant="outline"
                className="border-violet-500/30 bg-violet-500/10 text-violet-300"
              >
                Attendance Session Engine
              </Badge>
            </div>
            <h1 className="dashboard-heading text-2xl md:text-3xl">
              Live attendance sessions
            </h1>
            <p className="dashboard-subheading mt-1">
              Start, monitor, and review class attendance in real time
            </p>
          </div>
          {!session || session.status === "CLOSED" ? (
            <Button
              className="bg-gradient-to-r from-emerald-500 to-cyan-500 text-white"
              onClick={() => setStartOpen(true)}
            >
              <Play className="mr-2 size-4" />
              Start session
            </Button>
          ) : null}
        </motion.div>

        <Tabs defaultValue="live" className="space-y-6">
          <TabsList className="bg-white/5">
            <TabsTrigger value="live">Live session</TabsTrigger>
            <TabsTrigger value="history">Session history</TabsTrigger>
          </TabsList>

          <TabsContent value="live" className="space-y-6">
            {!session || session.status === "CLOSED" ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-zinc-950/60 p-12 text-center backdrop-blur-xl">
                <Radio className="mx-auto mb-4 size-10 text-muted-foreground" />
                <h3 className="text-lg font-semibold">No active session</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Start a new session to begin tracking attendance.
                </p>
                <Button className="mt-6" onClick={() => setStartOpen(true)}>
                  Start session
                </Button>
              </div>
            ) : (
              <LiveSessionPanel
                detail={engine.activeSession!}
                isLive={isLive}
                isPaused={isPaused}
                onPause={() => void engine.pauseSession(session.id)}
                onResume={() => void engine.resumeSession(session.id)}
                onEnd={() => void engine.endSession(session.id)}
                isEnding={engine.isEnding}
              />
            )}
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-zinc-950/70 p-4 backdrop-blur-xl sm:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Search by code, class, or subject…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) =>
                    e.key === "Enter" && void handleSearchHistory()
                  }
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  {["ALL", "ACTIVE", "PAUSED", "CLOSED"].map((s) => (
                    <SelectItem key={s} value={s}>
                      {s === "ALL" ? "All statuses" : s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                onClick={() => void handleSearchHistory()}
              >
                Filter
              </Button>
            </div>

            <div className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/70 backdrop-blur-xl">
              {filteredHistory.length === 0 ? (
                <div className="p-10 text-center text-sm text-muted-foreground">
                  <History className="mx-auto mb-3 size-8 opacity-50" />
                  No sessions found
                </div>
              ) : (
                <div className="divide-y divide-white/5">
                  {filteredHistory.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => void openHistoryDetail(item)}
                      className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition hover:bg-white/[0.03]"
                    >
                      <div>
                        <p className="font-medium">{item.class_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.subject_name} · {item.session_code}
                        </p>
                      </div>
                      <div className="text-right text-sm">
                        <p className="font-semibold tabular-nums">
                          {item.attendance_percentage}%
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.present_count}/{item.expected_count} ·{" "}
                          {item.status}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <StartSessionModal
        open={startOpen}
        onOpenChange={setStartOpen}
        courses={engine.catalog?.courses ?? []}
        isLoading={engine.isCatalogLoading}
        onSubmit={engine.startSession}
      />

      {selectedHistory ? (
        <HistoryDetailOverlay
          detail={selectedHistory}
          onClose={() => setSelectedHistory(null)}
        />
      ) : null}
    </div>
  );
}

function LiveSessionPanel({
  detail,
  isLive,
  isPaused,
  onPause,
  onResume,
  onEnd,
  isEnding,
}: {
  detail: SessionDetail;
  isLive: boolean;
  isPaused: boolean;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
  isEnding: boolean;
}) {
  const { session, records, events } = detail;
  const usesBluetooth =
    session.verification_method === "BLUETOOTH" ||
    session.verification_method === "BLUETOOTH_FACE";
  const bluetoothQuery = useQuery({
    queryKey: ["attendance", "bluetooth", "live-session", session.id],
    queryFn: () => bluetoothAttendanceApi.getTeacherStatus(session.id),
    enabled: usesBluetooth,
    refetchInterval: usesBluetooth ? 3_000 : false,
  });
  const riskInsights = buildRiskInsights(records);
  const averageRiskTone = getRiskTone(riskInsights.averageRiskStatus);
  const qrCardRef = useRef<HTMLDivElement | null>(null);
  const [qrMarkup, setQrMarkup] = useState<string | null>(session.qr_svg);
  const joinedCount = records.length;

  useEffect(() => {
    let cancelled = false;

    async function renderQr() {
      if (!session.join_url) {
        setQrMarkup(session.qr_svg);
        return;
      }
      try {
        const svg = await QRCode.toString(session.join_url, {
          type: "svg",
          margin: 1,
          width: 240,
        });
        if (!cancelled) {
          setQrMarkup(svg);
        }
      } catch {
        if (!cancelled) {
          setQrMarkup(session.qr_svg);
        }
      }
    }

    void renderQr();
    return () => {
      cancelled = true;
    };
  }, [session.join_url, session.qr_svg]);

  const handleFullscreen = async () => {
    if (!qrCardRef.current) return;
    await qrCardRef.current.requestFullscreen?.();
  };

  const handleDownloadQr = () => {
    if (!qrMarkup) return;
    const blob = new Blob([qrMarkup], {
      type: "image/svg+xml;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${session.session_code}.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-zinc-950/80 p-5 backdrop-blur-xl lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold">{session.class_name}</h2>
            <Badge variant="outline">{session.class_code}</Badge>
            <Badge
              variant="outline"
              className={
                isLive
                  ? "border-emerald-500/40 text-emerald-400"
                  : "border-amber-500/40 text-amber-400"
              }
            >
              {formatSessionStatus(session.status)}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {session.subject_name} · {formatMethod(session.verification_method)}
          </p>
          <p className="mt-2 font-mono text-lg tracking-widest text-cyan-300">
            {session.session_code}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isLive && (
            <Button variant="outline" onClick={onPause}>
              <Pause className="mr-2 size-4" />
              Pause
            </Button>
          )}
          {isPaused && (
            <Button variant="outline" onClick={onResume}>
              <Play className="mr-2 size-4" />
              Resume
            </Button>
          )}
          <Button variant="destructive" onClick={onEnd} disabled={isEnding}>
            <Square className="mr-2 size-4" />
            End session
          </Button>
        </div>
      </div>

      {usesBluetooth ? (
        <TeacherBleAdvertiserPanel
          beaconName={
            bluetoothQuery.data?.beacon_name ??
            `AttendAI ${session.session_code}`
          }
          serviceUuid={resolveServiceUuid(bluetoothQuery.data?.service_uuid)}
          sessionUuid={bluetoothQuery.data?.session_uuid ?? ""}
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <StatCard
          icon={Clock}
          label="Time remaining"
          value={formatDuration(session.timer.remaining_seconds)}
        />
        <StatCard icon={Users} label="Students joined" value={joinedCount} />
        <StatCard icon={Users} label="Present" value={session.present_count} />
        <StatCard icon={Users} label="Pending" value={session.pending_count} />
        <StatCard icon={Users} label="Absent" value={session.absent_count} />
        <StatCard
          icon={BarChart3}
          label="Attendance"
          value={session.attendance_percentage}
          suffix="%"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        <div
          ref={qrCardRef}
          className="rounded-2xl border border-cyan-500/20 bg-zinc-950/80 p-5 backdrop-blur-xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                Session QR
              </p>
              <p className="mt-2 font-mono text-sm tracking-[0.28em] text-cyan-300">
                {session.session_code}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={() => void handleFullscreen()}
                aria-label="Open QR in fullscreen"
              >
                <Maximize2 />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={handleDownloadQr}
                disabled={!qrMarkup}
                aria-label="Download QR code"
              >
                <Download />
              </Button>
            </div>
          </div>
          <div className="mt-4 rounded-2xl bg-white p-4 text-black">
            {qrMarkup ? (
              <div
                className="mx-auto aspect-square w-full max-w-[220px]"
                dangerouslySetInnerHTML={{ __html: qrMarkup }}
              />
            ) : (
              <div className="flex aspect-square items-center justify-center rounded-xl border border-dashed border-zinc-300 text-sm text-zinc-500">
                QR unavailable
              </div>
            )}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            QR expires in {formatDuration(session.timer.remaining_seconds)}
          </p>
          <p className="mt-1 truncate text-xs text-cyan-300/80">
            {session.join_url ?? "Join link unavailable"}
          </p>
          {isLoopbackJoinUrl(session.join_url) ? (
            <p className="mt-2 text-xs text-amber-300/90">
              QR uses localhost — phones cannot reach it. Set
              NEXT_PUBLIC_APP_URL to your laptop LAN IP in .env.local and
              restart the dev server.
            </p>
          ) : null}
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-950/80 p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                AI proxy risk
              </p>
              <p className="mt-2 text-3xl font-bold tabular-nums">
                {riskInsights.averageRiskScore}
              </p>
            </div>
            <Badge
              variant="outline"
              className={cn("capitalize", averageRiskTone.badge)}
            >
              {riskInsights.averageRiskStatus}
            </Badge>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className={cn(
                "h-full rounded-full transition-all",
                averageRiskTone.bar,
              )}
              style={{ width: `${riskInsights.averageRiskScore}%` }}
            />
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Average score across {riskInsights.verified.length || 0} verified
            submissions.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-950/80 p-5 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-muted-foreground">
            <ShieldAlert className="size-4" />
            <span className="text-xs uppercase tracking-[0.2em]">
              Flagged submissions
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold tabular-nums">
            {riskInsights.flaggedCount}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {riskInsights.counts.CRITICAL} critical and{" "}
            {riskInsights.counts.HIGH} high risk joins detected.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-950/80 p-5 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-muted-foreground">
            <ShieldCheck className="size-4" />
            <span className="text-xs uppercase tracking-[0.2em]">
              Top signal
            </span>
          </div>
          <p className="mt-3 text-sm font-semibold">
            {riskInsights.topRisk?.risk_reason ?? "No elevated signals yet"}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            {riskInsights.topRisk
              ? `${riskInsights.topRisk.student_name} · confidence ${riskInsights.topRisk.risk_confidence}%`
              : "Risk explanations will appear here as students join the session."}
          </p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-zinc-950/80 p-6 backdrop-blur-xl xl:col-span-1">
          <AttendanceProgressRing
            percent={session.attendance_percentage}
            present={session.present_count}
            total={session.expected_count}
            isLive={isLive}
          />
          <div className="mt-4 space-y-1 text-center text-xs text-muted-foreground">
            <p>Teacher: {session.teacher_name}</p>
            <p>Elapsed: {formatDuration(session.timer.elapsed_seconds)}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-950/80 p-5 backdrop-blur-xl xl:col-span-2">
          <h3 className="mb-4 text-sm font-semibold">Live activity</h3>
          <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
            {events.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Waiting for activity…
              </p>
            ) : (
              events.map((event) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2"
                >
                  <p className="text-sm font-medium">{event.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {event.description}
                  </p>
                </motion.div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-zinc-950/80 p-5 backdrop-blur-xl">
          <h3 className="mb-4 text-sm font-semibold">Roster</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {records.map((record) => (
              <div
                key={record.id}
                className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2"
              >
                <div>
                  <p className="text-sm font-medium">{record.student_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {record.roll_number}
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className={
                    record.status === "PRESENT"
                      ? "border-emerald-500/30 text-emerald-400"
                      : record.status === "PENDING"
                        ? "border-amber-500/30 text-amber-400"
                        : record.status === "ABSENT"
                          ? "border-red-500/30 text-red-400"
                          : "border-white/10 text-muted-foreground"
                  }
                >
                  {record.status}
                </Badge>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-950/80 p-5 backdrop-blur-xl">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">AI risk cards</h3>
              <p className="text-xs text-muted-foreground">
                Device, network, and attendance-pattern signals for each
                submission.
              </p>
            </div>
            <Badge
              variant="outline"
              className="border-white/10 text-muted-foreground"
            >
              {riskInsights.verified.length} scored
            </Badge>
          </div>

          <div className="space-y-3">
            {riskInsights.verified.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center">
                <TriangleAlert className="mx-auto mb-3 size-6 text-muted-foreground" />
                <p className="text-sm font-medium">
                  Waiting for attendance signals
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Risk cards appear automatically after students submit
                  attendance.
                </p>
              </div>
            ) : (
              [...riskInsights.verified]
                .sort((a, b) => b.risk_score - a.risk_score)
                .map((record) => {
                  const tone = getRiskTone(record.risk_status);
                  return (
                    <div
                      key={record.id}
                      className="rounded-xl border border-white/5 bg-white/[0.02] p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold">
                            {record.student_name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {record.roll_number} · confidence{" "}
                            {record.risk_confidence}%
                          </p>
                        </div>
                        <Badge
                          variant="outline"
                          className={cn("font-semibold", tone.badge)}
                        >
                          {record.risk_status} · {record.risk_score}
                        </Badge>
                      </div>

                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            tone.bar,
                          )}
                          style={{ width: `${record.risk_score}%` }}
                        />
                      </div>

                      <p className="mt-3 text-sm">{record.risk_reason}</p>

                      {record.risk_examples.length > 0 ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {record.risk_examples.map((example) => (
                            <Badge
                              key={`${record.id}-${example}`}
                              variant="outline"
                              className="border-white/10 text-xs text-muted-foreground"
                            >
                              {example}
                            </Badge>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  );
                })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  suffix = "",
}: {
  icon: typeof Clock;
  label: string;
  value: number | string;
  suffix?: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-950/80 p-4 backdrop-blur-xl">
      <div className="mb-2 flex items-center gap-2 text-muted-foreground">
        <Icon className="size-4" />
        <span className="text-xs">{label}</span>
      </div>
      <p className="text-2xl font-bold tabular-nums">
        {typeof value === "number" ? (
          <AnimatedCounter value={value} suffix={suffix} />
        ) : (
          <>
            {value}
            {suffix}
          </>
        )}
      </p>
    </div>
  );
}

function HistoryDetailOverlay({
  detail,
  onClose,
}: {
  detail: SessionDetail;
  onClose: () => void;
}) {
  const { session, records } = detail;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-zinc-950 p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold">{session.class_name}</h3>
            <p className="text-sm text-muted-foreground">
              {session.session_code} · {session.status}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
        <p className="mb-4 text-sm">
          Attendance: {session.attendance_percentage}% ({session.present_count}/
          {session.expected_count})
        </p>
        <div className="space-y-2">
          {records.map((r) => (
            <div
              key={r.id}
              className="flex justify-between rounded-lg border border-white/5 px-3 py-2 text-sm"
            >
              <span>
                {r.student_name} ({r.roll_number})
              </span>
              <span>{r.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
