import {
  FORBIDDEN_MESSAGE,
  failure,
  getProjectDigest,
  type DigestOutcome,
} from "@/app/digest-service";

// POST /api/digest/[projectId]: the project digest (#48). It is a route of
// its own, at a path no other route contains, so that only this function
// carries the Agent SDK's native binary (see next.config.ts). Only POST is
// exported, so Next.js answers any other method with 405, and a POST
// handler is never cached.

// A server action checks that a request comes from the app's own origin. A
// route handler does not, so it is done here: otherwise another site could
// make a signed-in member's browser spend their digests. The host is the
// one Next.js uses for server actions: the forwarded host when a proxy (such
// as Vercel's) sets one, otherwise the Host header.
function fromThisApp(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site !== null && site !== "same-origin") return false;

  const origin = request.headers.get("origin");
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function respond({ state, httpStatus }: DigestOutcome): Response {
  return Response.json(state, {
    status: httpStatus,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ projectId: string }> },
): Promise<Response> {
  if (!fromThisApp(request)) return respond(failure(FORBIDDEN_MESSAGE, 403));
  const { projectId } = await context.params;
  return respond(await getProjectDigest(projectId));
}
