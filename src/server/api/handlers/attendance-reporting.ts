import {
  getQueryParam,
  handleRequest,
  jsonResponse,
  type AuthenticatedHandler,
} from "@/server/api/handle-request";
import {
  buildAttendanceExcelXml,
  buildAttendancePdf,
} from "@/server/attendance/attendance-exports";
import * as reportingService from "@/server/attendance/reporting-service";

function historyFilters(request: Request) {
  const classId = getQueryParam(request, "classId");
  const subjectId = getQueryParam(request, "subjectId");
  const studentId = getQueryParam(request, "studentId");
  return {
    search: getQueryParam(request, "search"),
    classId: classId && classId !== "all" ? classId : undefined,
    subjectId: subjectId && subjectId !== "all" ? subjectId : undefined,
    studentId: studentId && studentId !== "all" ? studentId : undefined,
    dateFrom: getQueryParam(request, "dateFrom"),
    dateTo: getQueryParam(request, "dateTo"),
  };
}

export const getAttendanceHistory: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const history = await reportingService.getHistory(
      context.user,
      historyFilters(request),
    );
    return jsonResponse(history);
  });

export const getAttendanceReport: AuthenticatedHandler = (
  _request,
  context,
  params,
) =>
  handleRequest(async () => {
    const report = await reportingService.getSessionReport(
      context.user,
      params.sessionId ?? "",
    );
    return jsonResponse(report);
  });

export const getStudentAttendance: AuthenticatedHandler = (_request, context) =>
  handleRequest(async () => {
    const response = await reportingService.getStudentAttendance(context.user);
    return jsonResponse(response);
  });

export const getAttendanceAnalytics: AuthenticatedHandler = (
  _request,
  context,
) =>
  handleRequest(async () => {
    const response = await reportingService.getAnalytics(context.user);
    return jsonResponse(response);
  });

export const exportAttendancePdf: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const sessionId = getQueryParam(request, "sessionId");
    let title: string;
    let lines: string[];

    if (sessionId) {
      const report = await reportingService.getSessionReport(
        context.user,
        sessionId,
      );
      title = `AttendAI Session Report - ${report.summary.class_name}`;
      lines = reportingService.reportExportLines(
        report.summary,
        report.records,
      );
    } else {
      const history = await reportingService.getHistory(
        context.user,
        historyFilters(request),
      );
      title = "AttendAI Attendance History";
      lines = reportingService.historyExportLines(history.items, history.stats);
    }

    const payload = buildAttendancePdf(title, lines);
    return new Response(Buffer.from(payload), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="attendance-report.pdf"',
      },
    });
  });

export const exportAttendanceExcel: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const sessionId = getQueryParam(request, "sessionId");
    let title: string;
    let rows: import("@/types/attendance-reporting").AttendanceReportRecordResponse[];

    if (sessionId) {
      const report = await reportingService.getSessionReport(
        context.user,
        sessionId,
      );
      title = `AttendAI Session Report - ${report.summary.class_name}`;
      rows = report.records;
    } else {
      const history = await reportingService.getHistory(
        context.user,
        historyFilters(request),
      );
      title = "AttendAI Attendance History";
      rows = history.items;
    }

    const payload = buildAttendanceExcelXml(title, rows);
    return new Response(Buffer.from(payload), {
      headers: {
        "Content-Type": "application/vnd.ms-excel",
        "Content-Disposition": 'attachment; filename="attendance-report.xls"',
      },
    });
  });
