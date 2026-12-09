import { memberRead, calendarView } from "@/lib/member-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  return memberRead(calendarView);
}
