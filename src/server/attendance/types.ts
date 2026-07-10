import type { Prisma } from "@/generated/prisma";

export const sessionDetailInclude = {
  course: true,
  subject: true,
  teacher: { include: { user: true } },
  records: {
    include: { verification: true },
    orderBy: { createdAt: "asc" as const },
  },
  events: { orderBy: { createdAt: "desc" as const } },
  summary: true,
} satisfies Prisma.AttendanceSessionInclude;

export type SessionWithDetail = Prisma.AttendanceSessionGetPayload<{
  include: typeof sessionDetailInclude;
}>;
