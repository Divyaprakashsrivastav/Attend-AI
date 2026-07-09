"use client";

import { motion } from "framer-motion";
import {
  BarChart3,
  Bell,
  Calendar,
  ChevronDown,
  Copy,
  Home,
  Inbox,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  User,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import { toast } from "sonner";

import { Logo } from "@/components/common/logo";
import { GlassCard } from "@/components/common/glass-card";
import {
  DSGrid,
  DSPreview,
  DSSection,
} from "@/components/design-system/ds-section";
import { AppNavbar, AppNavbarLink } from "@/components/layout/app-navbar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { id: "intro", label: "Introduction" },
  { id: "buttons", label: "Buttons" },
  { id: "cards", label: "Cards" },
  { id: "glass-cards", label: "Glass Cards" },
  { id: "inputs", label: "Inputs" },
  { id: "badges-avatars", label: "Badges & Avatars" },
  { id: "tables", label: "Tables" },
  { id: "charts", label: "Charts" },
  { id: "dropdowns", label: "Dropdowns" },
  { id: "command", label: "Command Palette" },
  { id: "dialogs", label: "Dialogs & Sheets" },
  { id: "toasts", label: "Toasts" },
  { id: "tabs", label: "Tabs" },
  { id: "progress", label: "Progress" },
  { id: "skeletons", label: "Skeletons" },
  { id: "empty-states", label: "Empty States" },
  { id: "sidebar", label: "Sidebar" },
  { id: "navbar", label: "Navbar" },
] as const;

const CHART_DATA = [
  { month: "Jan", attendance: 88, target: 90 },
  { month: "Feb", attendance: 92, target: 90 },
  { month: "Mar", attendance: 85, target: 90 },
  { month: "Apr", attendance: 94, target: 90 },
  { month: "May", attendance: 91, target: 90 },
  { month: "Jun", attendance: 96, target: 90 },
];

const BAR_DATA = [
  { class: "CS 101", present: 47 },
  { class: "CS 201", present: 38 },
  { class: "CS 301", present: 29 },
  { class: "CS 401", present: 22 },
];

const chartConfig = {
  attendance: { label: "Attendance %", color: "var(--chart-1)" },
  target: { label: "Target", color: "var(--chart-2)" },
  present: { label: "Present", color: "var(--chart-3)" },
} satisfies ChartConfig;

const TABLE_ROWS = [
  { name: "Alex Chen", status: "Present", time: "9:02 AM" },
  { name: "Maria Garcia", status: "Present", time: "9:01 AM" },
  { name: "James Wilson", status: "Flagged", time: "9:05 AM" },
  { name: "Sarah Kim", status: "Present", time: "9:00 AM" },
];

export function DesignSystemShowcase() {
  const [activeNav, setActiveNav] = useState("intro");
  const [progress, setProgress] = useState(72);

  return (
    <div className="flex min-h-screen bg-background">
      {/* Storybook sidebar */}
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-white/10 bg-card/50 lg:flex">
        <div className="border-b border-white/10 p-4">
          <Link href="/" className="block">
            <Logo />
          </Link>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            Design System
          </p>
        </div>
        <nav className="flex-1 overflow-y-auto p-3">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={() => setActiveNav(item.id)}
              className={cn(
                "block rounded-md px-3 py-2 text-sm transition-colors",
                activeNav === item.id
                  ? "bg-accent font-medium text-accent-foreground"
                  : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
              )}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="border-t border-white/10 p-4">
          <p className="text-xs text-muted-foreground">v0.1.0 · Dark-first</p>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <div className="border-b border-white/10 bg-white/[0.02] px-6 py-8 md:px-10">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Badge variant="outline" className="mb-4">
              AttendAI UI
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
              Design System
            </h1>
            <p className="mt-2 max-w-2xl text-muted-foreground">
              Production-ready components built with shadcn/ui, Tailwind CSS v4,
              and Framer Motion. Dark-first. Inspired by Vercel, Linear, and
              Apple.
            </p>
          </motion.div>
        </div>

        <div className="space-y-20 px-6 py-12 md:px-10">
          {/* Introduction */}
          <DSSection
            id="intro"
            title="Introduction"
            description="Design tokens, principles, and component architecture."
          >
            <DSGrid cols={3}>
              {[
                {
                  title: "Dark-first",
                  desc: "Optimized for dark mode with OKLCH color tokens.",
                },
                {
                  title: "Composable",
                  desc: "Small primitives that compose into complex UIs.",
                },
                {
                  title: "Accessible",
                  desc: "Radix primitives with WCAG 2.1 AA compliance.",
                },
              ].map((item) => (
                <Card key={item.title}>
                  <CardHeader>
                    <CardTitle className="text-base">{item.title}</CardTitle>
                    <CardDescription>{item.desc}</CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </DSGrid>
          </DSSection>

          {/* Buttons */}
          <DSSection
            id="buttons"
            title="Buttons"
            description="Primary actions, secondary actions, and destructive variants."
          >
            <DSGrid>
              <DSPreview label="Variants">
                <div className="flex flex-wrap gap-3">
                  <Button>Primary</Button>
                  <Button variant="secondary">Secondary</Button>
                  <Button variant="outline">Outline</Button>
                  <Button variant="ghost">Ghost</Button>
                  <Button variant="destructive">Destructive</Button>
                  <Button variant="link">Link</Button>
                </div>
              </DSPreview>
              <DSPreview label="Sizes & states">
                <div className="flex flex-wrap items-center gap-3">
                  <Button size="sm">Small</Button>
                  <Button size="default">Default</Button>
                  <Button size="lg">Large</Button>
                  <Button disabled>Disabled</Button>
                  <Button className="bg-white text-black hover:bg-white/90">
                    CTA White
                  </Button>
                </div>
              </DSPreview>
            </DSGrid>
          </DSSection>

          {/* Cards */}
          <DSSection
            id="cards"
            title="Cards"
            description="Content containers with header, body, and footer slots."
          >
            <DSGrid cols={3}>
              <Card>
                <CardHeader>
                  <CardTitle>Attendance Rate</CardTitle>
                  <CardDescription>Last 30 days</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">94.2%</p>
                </CardContent>
                <CardFooter>
                  <p className="text-xs text-emerald-400">
                    +2.1% from last month
                  </p>
                </CardFooter>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Students Present</CardTitle>
                  <CardDescription>CS 101 — Morning</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">47 / 52</p>
                </CardContent>
              </Card>
              <Card className="border-violet-500/30 bg-violet-500/5">
                <CardHeader>
                  <CardTitle>Proxy Alerts</CardTitle>
                  <CardDescription>Requires review</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold text-amber-400">2</p>
                </CardContent>
              </Card>
            </DSGrid>
          </DSSection>

          {/* Glass Cards */}
          <DSSection
            id="glass-cards"
            title="Glass Cards"
            description="Glassmorphism surfaces with backdrop blur and subtle borders."
          >
            <DSGrid cols={3}>
              {["Attendance", "AI Confidence", "Live Session"].map(
                (title, i) => (
                  <motion.div
                    key={title}
                    whileHover={{ y: -4, scale: 1.02 }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                  >
                    <GlassCard className="p-6" hover>
                      <p className="text-xs text-muted-foreground">{title}</p>
                      <p className="mt-2 text-2xl font-bold">
                        {[94.2, 99.8, 47][i]}
                        {i < 2 ? "%" : ""}
                      </p>
                    </GlassCard>
                  </motion.div>
                ),
              )}
            </DSGrid>
          </DSSection>

          {/* Inputs */}
          <DSSection
            id="inputs"
            title="Inputs"
            description="Text fields with labels for forms and filters."
          >
            <DSGrid>
              <DSPreview label="Default">
                <div className="space-y-4 max-w-sm">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="you@university.edu"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="search">Search students</Label>
                    <div className="relative">
                      <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
                      <Input
                        id="search"
                        className="pl-9"
                        placeholder="Search..."
                      />
                    </div>
                  </div>
                </div>
              </DSPreview>
              <DSPreview label="States">
                <div className="space-y-4 max-w-sm">
                  <Input placeholder="Default input" />
                  <Input disabled placeholder="Disabled input" />
                </div>
              </DSPreview>
            </DSGrid>
          </DSSection>

          {/* Badges & Avatars */}
          <DSSection
            id="badges-avatars"
            title="Badges & Avatars"
            description="Status indicators and user identity."
          >
            <DSGrid>
              <DSPreview label="Badges">
                <div className="flex flex-wrap gap-2">
                  <Badge>Default</Badge>
                  <Badge variant="secondary">Secondary</Badge>
                  <Badge variant="outline">Outline</Badge>
                  <Badge variant="gradient">AI Powered</Badge>
                  <Badge className="bg-emerald-500/10 text-emerald-400">
                    Verified
                  </Badge>
                  <Badge className="bg-amber-500/10 text-amber-400">
                    Flagged
                  </Badge>
                </div>
              </DSPreview>
              <DSPreview label="Avatars">
                <div className="flex items-center gap-4">
                  <Avatar>
                    <AvatarImage src="" alt="User" />
                    <AvatarFallback>AC</AvatarFallback>
                  </Avatar>
                  <Avatar className="size-12">
                    <AvatarFallback className="bg-gradient-to-br from-violet-500 to-cyan-500 text-white">
                      SM
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex -space-x-2">
                    {["AC", "MG", "JW", "SK"].map((initials) => (
                      <Avatar
                        key={initials}
                        className="border-2 border-background"
                      >
                        <AvatarFallback className="text-xs">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                    ))}
                  </div>
                </div>
              </DSPreview>
            </DSGrid>
          </DSSection>

          {/* Tables */}
          <DSSection
            id="tables"
            title="Tables"
            description="Structured data display for attendance and records."
          >
            <DSPreview>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {TABLE_ROWS.map((row) => (
                    <TableRow key={row.name}>
                      <TableCell className="font-medium">{row.name}</TableCell>
                      <TableCell>
                        <Badge
                          className={cn(
                            row.status === "Present"
                              ? "bg-emerald-500/10 text-emerald-400"
                              : "bg-amber-500/10 text-amber-400",
                          )}
                        >
                          {row.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {row.time}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </DSPreview>
          </DSSection>

          {/* Charts */}
          <DSSection
            id="charts"
            title="Charts"
            description="Data visualization powered by Recharts."
          >
            <DSGrid>
              <DSPreview label="Area chart">
                <ChartContainer
                  config={chartConfig}
                  className="h-[200px] w-full"
                >
                  <AreaChart data={CHART_DATA}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Area
                      type="monotone"
                      dataKey="attendance"
                      stroke="var(--chart-1)"
                      fill="var(--chart-1)"
                      fillOpacity={0.2}
                    />
                  </AreaChart>
                </ChartContainer>
              </DSPreview>
              <DSPreview label="Bar chart">
                <ChartContainer
                  config={chartConfig}
                  className="h-[200px] w-full"
                >
                  <BarChart data={BAR_DATA}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="class" tickLine={false} axisLine={false} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar
                      dataKey="present"
                      fill="var(--chart-3)"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ChartContainer>
              </DSPreview>
            </DSGrid>
          </DSSection>

          {/* Dropdowns */}
          <DSSection
            id="dropdowns"
            title="Dropdowns"
            description="Contextual menus and action lists."
          >
            <DSPreview>
              <div className="flex flex-wrap gap-4">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline">
                      Actions <ChevronDown className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuLabel>Session</DropdownMenuLabel>
                    <DropdownMenuItem>
                      <Plus className="size-4" /> Start session
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Copy className="size-4" /> Export report
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-destructive">
                      <LogOut className="size-4" /> End session
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>View details</DropdownMenuItem>
                    <DropdownMenuItem>Edit student</DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive">
                      Remove
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </DSPreview>
          </DSSection>

          {/* Command Palette */}
          <DSSection
            id="command"
            title="Command Palette"
            description="Keyboard-driven search and navigation."
          >
            <DSPreview>
              <Command className="max-w-md rounded-lg border border-white/10">
                <CommandInput placeholder="Search commands..." />
                <CommandList>
                  <CommandEmpty>No results found.</CommandEmpty>
                  <CommandGroup heading="Navigation">
                    <CommandItem>
                      <Home className="size-4" /> Dashboard
                    </CommandItem>
                    <CommandItem>
                      <Users className="size-4" /> Students
                    </CommandItem>
                    <CommandItem>
                      <Calendar className="size-4" /> Sessions
                    </CommandItem>
                  </CommandGroup>
                  <CommandSeparator />
                  <CommandGroup heading="Actions">
                    <CommandItem>
                      <Plus className="size-4" /> Start attendance session
                    </CommandItem>
                    <CommandItem>
                      <BarChart3 className="size-4" /> View analytics
                    </CommandItem>
                  </CommandGroup>
                </CommandList>
              </Command>
            </DSPreview>
          </DSSection>

          {/* Dialogs & Sheets */}
          <DSSection
            id="dialogs"
            title="Dialogs & Sheets"
            description="Modal overlays for confirmations and side panels."
          >
            <DSGrid>
              <DSPreview label="Dialog">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline">Open dialog</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Start attendance session?</DialogTitle>
                      <DialogDescription>
                        This will begin BLE broadcasting for CS 101. Students
                        can check in for the next 15 minutes.
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <Button variant="outline">Cancel</Button>
                      <Button>Start session</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </DSPreview>
              <DSPreview label="Sheet">
                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline">Open sheet</Button>
                  </SheetTrigger>
                  <SheetContent>
                    <SheetHeader>
                      <SheetTitle>Student details</SheetTitle>
                      <SheetDescription>
                        View and edit student information.
                      </SheetDescription>
                    </SheetHeader>
                    <div className="mt-6 space-y-4">
                      <div className="space-y-2">
                        <Label>Name</Label>
                        <Input defaultValue="Alex Chen" />
                      </div>
                      <div className="space-y-2">
                        <Label>Student ID</Label>
                        <Input defaultValue="STU-2024-001" />
                      </div>
                    </div>
                  </SheetContent>
                </Sheet>
              </DSPreview>
            </DSGrid>
          </DSSection>

          {/* Toasts */}
          <DSSection
            id="toasts"
            title="Toasts"
            description="Non-blocking feedback notifications via Sonner."
          >
            <DSPreview>
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  onClick={() =>
                    toast.success("Attendance recorded successfully")
                  }
                >
                  Success
                </Button>
                <Button
                  variant="outline"
                  onClick={() => toast.error("Proxy attempt detected")}
                >
                  Error
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    toast.info("Session will auto-close in 5 minutes")
                  }
                >
                  Info
                </Button>
                <Button
                  variant="outline"
                  onClick={() => toast.warning("2 students not yet verified")}
                >
                  Warning
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    toast.promise(
                      new Promise((resolve) => setTimeout(resolve, 2000)),
                      {
                        loading: "Generating report...",
                        success: "Report ready to download",
                        error: "Failed to generate report",
                      },
                    )
                  }
                >
                  Promise
                </Button>
              </div>
            </DSPreview>
          </DSSection>

          {/* Tabs */}
          <DSSection
            id="tabs"
            title="Tabs"
            description="Segmented content navigation."
          >
            <DSPreview>
              <Tabs defaultValue="overview" className="w-full max-w-md">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="students">Students</TabsTrigger>
                  <TabsTrigger value="alerts">Alerts</TabsTrigger>
                </TabsList>
                <TabsContent value="overview" className="mt-4">
                  <Card>
                    <CardContent className="pt-6">
                      <p className="text-sm text-muted-foreground">
                        94.2% average attendance this week across 12 sessions.
                      </p>
                    </CardContent>
                  </Card>
                </TabsContent>
                <TabsContent value="students" className="mt-4">
                  <Card>
                    <CardContent className="pt-6">
                      <p className="text-sm text-muted-foreground">
                        142 students enrolled across 4 classes.
                      </p>
                    </CardContent>
                  </Card>
                </TabsContent>
                <TabsContent value="alerts" className="mt-4">
                  <Card>
                    <CardContent className="pt-6">
                      <p className="text-sm text-muted-foreground">
                        3 open proxy alerts require review.
                      </p>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </DSPreview>
          </DSSection>

          {/* Progress */}
          <DSSection
            id="progress"
            title="Progress Bars"
            description="Visual indicators for completion and loading states."
          >
            <DSGrid>
              <DSPreview label="Static">
                <div className="space-y-4 max-w-sm">
                  <Progress value={72} />
                  <Progress value={45} className="[&>div]:bg-emerald-500" />
                  <Progress value={90} className="[&>div]:bg-violet-500" />
                </div>
              </DSPreview>
              <DSPreview label="Interactive">
                <div className="space-y-4 max-w-sm">
                  <Progress value={progress} />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setProgress((p) => Math.max(0, p - 10))}
                    >
                      −10
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setProgress((p) => Math.min(100, p + 10))}
                    >
                      +10
                    </Button>
                  </div>
                </div>
              </DSPreview>
            </DSGrid>
          </DSSection>

          {/* Skeletons */}
          <DSSection
            id="skeletons"
            title="Loading Skeletons"
            description="Placeholder UI while content loads."
          >
            <DSGrid cols={3}>
              <DSPreview label="Card skeleton">
                <div className="space-y-3">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-24 w-full rounded-lg" />
                </div>
              </DSPreview>
              <DSPreview label="Table skeleton">
                <div className="space-y-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              </DSPreview>
              <DSPreview label="Avatar skeleton">
                <div className="flex items-center gap-3">
                  <Skeleton className="size-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
              </DSPreview>
            </DSGrid>
          </DSSection>

          {/* Empty States */}
          <DSSection
            id="empty-states"
            title="Empty States"
            description="Guidance when no data is available."
          >
            <DSGrid>
              <EmptyState
                icon={<Inbox className="size-6" />}
                title="No sessions yet"
                description="Start your first attendance session to see live data here."
                action={<Button size="sm">Start session</Button>}
              />
              <EmptyState
                icon={<Users className="size-6" />}
                title="No students found"
                description="Add students to this class or adjust your search filters."
                action={
                  <Button size="sm" variant="outline">
                    Add students
                  </Button>
                }
              />
            </DSGrid>
          </DSSection>

          {/* Sidebar */}
          <DSSection
            id="sidebar"
            title="Sidebar"
            description="Primary navigation for the application shell."
          >
            <DSPreview>
              <div className="h-80 overflow-hidden rounded-lg border border-white/10">
                <AppSidebar
                  logo={<Logo showWordmark />}
                  items={[
                    {
                      id: "home",
                      label: "Overview",
                      icon: <Home className="size-4" />,
                      active: true,
                    },
                    {
                      id: "dashboard",
                      label: "Dashboard",
                      icon: <LayoutDashboard className="size-4" />,
                    },
                    {
                      id: "students",
                      label: "Students",
                      icon: <Users className="size-4" />,
                      badge: "142",
                    },
                    {
                      id: "sessions",
                      label: "Sessions",
                      icon: <Calendar className="size-4" />,
                    },
                    {
                      id: "analytics",
                      label: "Analytics",
                      icon: <BarChart3 className="size-4" />,
                    },
                    {
                      id: "settings",
                      label: "Settings",
                      icon: <Settings className="size-4" />,
                    },
                  ]}
                  footer={
                    <div className="flex items-center gap-2">
                      <Avatar className="size-8">
                        <AvatarFallback>JS</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          Jane Smith
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          Teacher
                        </p>
                      </div>
                    </div>
                  }
                />
              </div>
            </DSPreview>
          </DSSection>

          {/* Navbar */}
          <DSSection
            id="navbar"
            title="Navbar"
            description="Top navigation bar for app shell and dashboards."
          >
            <DSPreview>
              <div className="overflow-hidden rounded-lg border border-white/10">
                <AppNavbar
                  logo={<Logo />}
                  actions={
                    <>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <Bell className="size-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Notifications</TooltipContent>
                      </Tooltip>
                      <Button variant="ghost" size="icon">
                        <User className="size-4" />
                      </Button>
                      <Button size="sm">Get Started</Button>
                    </>
                  }
                >
                  <AppNavbarLink href="#" active>
                    Dashboard
                  </AppNavbarLink>
                  <AppNavbarLink href="#">Students</AppNavbarLink>
                  <AppNavbarLink href="#">Sessions</AppNavbarLink>
                </AppNavbar>
              </div>
            </DSPreview>
          </DSSection>
        </div>
      </main>
    </div>
  );
}
