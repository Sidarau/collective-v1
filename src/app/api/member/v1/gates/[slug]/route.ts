import { memberRead, gateView } from "@/lib/member-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return memberRead(() => gateView(slug));
}
