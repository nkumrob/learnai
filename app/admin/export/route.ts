import { isAdmin } from "@/lib/server/admin-auth";
import { EXPORTS, getList, toCsv, type ExportKind } from "@/lib/server/admin-stats";

export async function GET(req: Request) {
  if (!(await isAdmin())) {
    return new Response("Not found", { status: 404 });
  }
  const kind = new URL(req.url).searchParams.get("kind") ?? "";
  if (!(kind in EXPORTS)) {
    return new Response("Unknown export", { status: 400 });
  }
  const csv = toCsv(await getList(kind as ExportKind));
  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="learnai-${kind}-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
