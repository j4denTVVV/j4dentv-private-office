import { createServerFn } from "@tanstack/react-start";

export type LiveStatus =
  | { state: "live"; title: string; game: string; startedAt: string; viewers: number | null; url: string }
  | { state: "offline"; next: { title: string; start: string; category: string | null } | null; url: string }
  | { state: "unavailable"; url: string };

const CHANNEL = "j4dentv";
const URL_ = "https://www.twitch.tv/j4denTV";

export const getLiveStatus = createServerFn({ method: "GET" }).handler(async (): Promise<LiveStatus> => {
  const lk = process.env["LOVABLE_API_KEY"], tk = process.env["TWITCH_API_KEY"];
  if (!lk || !tk) return { state: "unavailable", url: URL_ };
  const call = async (path: string) => {
    const r = await fetch(`https://connector-gateway.lovable.dev/twitch/${path}`, { headers: { Authorization: `Bearer ${lk}`, "X-Connection-Api-Key": tk } });
    if (!r.ok) { console.error(`Twitch ${path} [${r.status}]: ${await r.text()}`); return null; }
    return (await r.json()) as { data?: Record<string, unknown>[] | { segments?: Record<string, unknown>[] } };
  };
  try {
    const s = await call(`streams?user_login=${CHANNEL}`);
    if (!s || !Array.isArray(s.data)) return { state: "unavailable", url: URL_ };
    const live = s.data[0];
    if (live) return { state: "live", title: String(live["title"] ?? ""), game: String(live["game_name"] ?? ""), startedAt: String(live["started_at"] ?? ""), viewers: typeof live["viewer_count"] === "number" ? live["viewer_count"] : null, url: URL_ };
    let next = null;
    const u = await call(`users?login=${CHANNEL}`);
    const id = u && Array.isArray(u.data) ? u.data[0]?.["id"] : undefined;
    if (id) {
      const sch = await call(`schedule?broadcaster_id=${id}&first=1`);
      const seg = sch && !Array.isArray(sch.data) ? sch.data?.segments?.[0] : undefined;
      if (seg) next = { title: String(seg["title"] ?? ""), start: String(seg["start_time"] ?? ""), category: (seg["category"] as { name?: string } | null)?.name ?? null };
    }
    return { state: "offline", next, url: URL_ };
  } catch (e) {
    console.error("Twitch status failed", e);
    return { state: "unavailable", url: URL_ };
  }
});
