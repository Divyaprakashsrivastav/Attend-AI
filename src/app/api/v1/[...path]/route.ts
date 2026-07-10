import { handleApiRequest } from "@/server/api/handle-request";

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

async function dispatch(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  const params = await context.params;
  return handleApiRequest(request, params);
}

export const GET = dispatch;
export const POST = dispatch;
export const PUT = dispatch;
export const PATCH = dispatch;
export const DELETE = dispatch;
