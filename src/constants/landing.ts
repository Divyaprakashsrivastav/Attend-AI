import {
  BarChart3,
  Bluetooth,
  Brain,
  ClipboardList,
  Eye,
  FileText,
  ScanFace,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

export const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "Solutions", href: "#how-it-works" },
  { label: "Pricing", href: "#pricing" },
  { label: "About", href: "#testimonials" },
] as const;

export const TRUSTED_BY = ["Schools", "Colleges", "Universities"] as const;

export interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
  gradient: string;
}

export const FEATURES: Feature[] = [
  {
    icon: Bluetooth,
    title: "Bluetooth Verification",
    description:
      "Proximity-based presence detection ensures students are physically in the classroom before marking attendance.",
    gradient: "from-blue-500/20 to-cyan-500/20",
  },
  {
    icon: ScanFace,
    title: "Face Recognition",
    description:
      "On-device facial matching with sub-second verification and privacy-first encrypted biometric templates.",
    gradient: "from-violet-500/20 to-purple-500/20",
  },
  {
    icon: Eye,
    title: "Liveness Detection",
    description:
      "Advanced anti-spoofing detects photos, masks, and deepfakes to eliminate proxy attendance attempts.",
    gradient: "from-emerald-500/20 to-teal-500/20",
  },
  {
    icon: Brain,
    title: "Assignment Similarity Detection",
    description:
      "AI-powered plagiarism and similarity analysis flags copied submissions across student cohorts.",
    gradient: "from-orange-500/20 to-amber-500/20",
  },
  {
    icon: BarChart3,
    title: "Analytics Dashboard",
    description:
      "Real-time insights into attendance patterns, at-risk students, and institutional compliance metrics.",
    gradient: "from-pink-500/20 to-rose-500/20",
  },
  {
    icon: FileText,
    title: "Instant Reports",
    description:
      "Generate exportable attendance reports, audit logs, and compliance documents in one click.",
    gradient: "from-indigo-500/20 to-blue-500/20",
  },
];

export const TIMELINE_STEPS = [
  {
    step: 1,
    title: "Teacher Starts Session",
    description:
      "One tap to begin a verified attendance session for any class.",
    icon: ClipboardList,
  },
  {
    step: 2,
    title: "Bluetooth Broadcast",
    description:
      "Secure BLE beacon activates proximity verification across the classroom.",
    icon: Bluetooth,
  },
  {
    step: 3,
    title: "Student Verification",
    description:
      "Students confirm presence via the mobile app with encrypted device pairing.",
    icon: ShieldCheck,
  },
  {
    step: 4,
    title: "AI Face Check",
    description:
      "Liveness detection and facial recognition validate identity in real time.",
    icon: ScanFace,
  },
  {
    step: 5,
    title: "Attendance Recorded",
    description:
      "Immutable attendance log synced to the dashboard with full audit trail.",
    icon: FileText,
  },
] as const;

export const STATS = [
  { value: 500, suffix: "+", label: "Institutions" },
  { value: 50, suffix: "K+", label: "Students" },
  { value: 99.8, suffix: "%", label: "Accuracy", decimals: 1 },
  { value: 1, suffix: "M+", label: "Attendance Records" },
] as const;

export const TESTIMONIALS = [
  {
    quote:
      "AttendAI reduced proxy attendance by 94% in the first semester. The Bluetooth verification is a game-changer for large lecture halls.",
    author: "Dr. Sarah Mitchell",
    role: "Dean of Engineering",
    institution: "Stanford University",
    avatar: "SM",
  },
  {
    quote:
      "We evaluated six vendors. AttendAI's liveness detection and analytics dashboard set them apart. Implementation took less than two weeks.",
    author: "James Okonkwo",
    role: "IT Director",
    institution: "MIT",
    avatar: "JO",
  },
  {
    quote:
      "Our faculty loves the one-tap session start. Students appreciate the transparency. Compliance reporting that used to take days now takes minutes.",
    author: "Prof. Elena Vasquez",
    role: "Head of Computer Science",
    institution: "UC Berkeley",
    avatar: "EV",
  },
] as const;

export const PRICING_PLANS = [
  {
    name: "Starter",
    price: 49,
    description: "For small schools getting started with smart attendance.",
    features: [
      "Up to 500 students",
      "Bluetooth verification",
      "Basic analytics",
      "Email support",
      "Monthly reports",
    ],
    cta: "Start free trial",
    popular: false,
  },
  {
    name: "Professional",
    price: 149,
    description: "For colleges needing advanced AI verification.",
    features: [
      "Up to 5,000 students",
      "Face + liveness detection",
      "Advanced analytics",
      "Priority support",
      "API access",
      "Custom integrations",
    ],
    cta: "Get started",
    popular: true,
  },
  {
    name: "Enterprise",
    price: null,
    description: "For universities with complex compliance needs.",
    features: [
      "Unlimited students",
      "Full AI suite",
      "Dedicated success manager",
      "SLA guarantee",
      "On-premise option",
      "Custom ML models",
    ],
    cta: "Contact sales",
    popular: false,
  },
] as const;

export const FAQ_ITEMS = [
  {
    question: "How does Bluetooth proximity verification work?",
    answer:
      "When a teacher starts a session, AttendAI broadcasts a secure BLE signal. Student devices must be within the configured proximity radius and paired with the session to register presence. This prevents remote check-ins and buddy punching.",
  },
  {
    question: "Is facial data stored on our servers?",
    answer:
      "Biometric templates are encrypted end-to-end and can be processed on-device. We never store raw facial images. Enterprise customers can choose on-premise deployment for full data sovereignty.",
  },
  {
    question: "How accurate is the liveness detection?",
    answer:
      "Our liveness detection achieves 99.8% accuracy across diverse skin tones, lighting conditions, and device types. It detects printed photos, screen replays, masks, and known deepfake patterns.",
  },
  {
    question: "Can AttendAI integrate with our existing LMS?",
    answer:
      "Yes. We offer native integrations with Canvas, Moodle, Blackboard, and Google Classroom. Our REST API and webhooks support custom integrations with any student information system.",
  },
  {
    question: "What is the implementation timeline?",
    answer:
      "Most institutions are fully operational within 2–4 weeks. This includes device enrollment, faculty training, and pilot rollout. Our customer success team guides you through every step.",
  },
  {
    question: "Do you offer a free trial?",
    answer:
      "Yes. All plans include a 14-day free trial with full access to features. No credit card required to start. Contact us for extended pilot programs for large institutions.",
  },
] as const;

export const FOOTER_LINKS = {
  product: [
    { label: "Features", href: "#features" },
    { label: "Pricing", href: "#pricing" },
    { label: "Dashboard", href: "#dashboard" },
    { label: "Changelog", href: "#" },
  ],
  company: [
    { label: "About", href: "#testimonials" },
    { label: "Blog", href: "#" },
    { label: "Careers", href: "#" },
    { label: "Contact", href: "#" },
  ],
  legal: [
    { label: "Privacy", href: "#" },
    { label: "Terms", href: "#" },
    { label: "Security", href: "#" },
    { label: "GDPR", href: "#" },
  ],
} as const;

export const SOCIAL_LINKS = [
  { label: "Twitter", href: "https://twitter.com" },
  { label: "GitHub", href: "https://github.com" },
  { label: "LinkedIn", href: "https://linkedin.com" },
] as const;
