"use client";

import { AttendanceLiveBanner } from "@/components/attendance-session-engine/attendance-live-banner";
import { StudentBluetoothEligibility } from "@/components/dashboard/student/student-bluetooth-eligibility";
import { useStudentLiveAttendance } from "@/hooks/use-student-live-attendance";

export function StudentLiveAttendancePortal() {
  const liveAttendance = useStudentLiveAttendance();

  if (liveAttendance.isLoading) {
    return (
      <div className="sticky top-4 z-20 h-28 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl animate-pulse" />
    );
  }

  if (!liveAttendance.activeSession) {
    return null;
  }

  return (
    <div className="space-y-4">
      <AttendanceLiveBanner
        session={liveAttendance.activeSession}
        isJoining={liveAttendance.isJoining}
        onJoin={liveAttendance.joinSession}
      />
      <StudentBluetoothEligibility session={liveAttendance.activeSession} />
    </div>
  );
}
