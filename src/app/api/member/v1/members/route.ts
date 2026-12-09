import { memberRead, membersView } from "@/lib/member-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  return memberRead(() => membersView());
}
