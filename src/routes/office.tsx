import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { ArrowLeft, Eye as EyeIcon, EyeOff, Loader2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { EASE } from "@/components/site/motion";
import { LOGO } from "@/lib/site";
import { enterOffice } from "@/lib/office/auth.functions";
import { supabase } from "@/integrations/supabase/client";
import { INTRO_PENDING } from "@/lib/office/workspace";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/office")({
  validateSearch: (s: Record<string, unknown>): { expired?: boolean | undefined } => ({ expired: s["expired"] ? true : undefined }),
  head: () => ({
    meta: [
      { title: "The Private Office — J4denTV" },
      { name: "description", content: "Private access to J4denTV's workspace." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "The Private Office — J4denTV" },
      { property: "og:description", content: "Private access." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Login,
});

function Login() {
  const { expired } = Route.useSearch();
  const reduce = useReducedMotion();
  const navigate = useNavigate();
  const enter = useServerFn(enterOffice);
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(expired ? "Your session expired. Please enter again." : null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!pw || busy) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await enter({ data: { password: pw } });
      if (!r.ok) { setErr(r.error.includes("Too many") ? r.error : "ACCESS DENIED"); return; }
      const { error } = await supabase.auth.setSession({ access_token: r.access_token, refresh_token: r.refresh_token });
      if (error) { setErr(error.message); return; }
      setPw("");
      sessionStorage.setItem(INTRO_PENDING, "1");
      navigate({ to: "/hq", replace: true });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't reach the office. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const reveal=(delay:number)=>({initial:reduce?false:{opacity:0,y:8},animate:{opacity:1,y:0},transition:{duration:.45,delay:reduce?0:delay,ease:EASE}});
  return (
    <main className="office office-entrance grid min-h-dvh place-items-center px-6 py-12">
      <div className="w-full max-w-[420px]">
        <motion.img {...reveal(0)} src={LOGO} alt="4TV" className="mx-auto mb-8 h-14 w-auto" />
        <motion.div {...reveal(.1)} className="text-center">
          <p className="office-meta text-muted-foreground">RESTRICTED ACCESS</p>
          <h1 className="office-login-title mt-5">PRIVATE ACCESS.</h1>
          <p className="office-meta mt-5 text-subtle">J4DENTV / THE PRIVATE OFFICE</p>
        </motion.div>
        <motion.form {...reveal(.22)} onSubmit={submit} className="mt-9 space-y-4 rounded-md border border-line bg-navigation p-6">
          <label className="block">
            <span className="office-meta text-muted-foreground">PASSWORD</span>
            <div className="relative mt-3">
              <input aria-label="Password" type={show ? "text" : "password"} autoComplete="current-password" autoFocus value={pw}
                onChange={e=>setPw(e.target.value)} className="oi h-14 pr-12 text-lg" aria-invalid={!!err}/>
              <Button variant="ghost" size="icon" type="button" onClick={()=>setShow(s=>!s)} aria-label={show?"Hide password":"Show password"} className="absolute right-2 top-2 h-10 w-10 text-muted-foreground">{show?<EyeOff/>:<EyeIcon/>}</Button>
            </div>
          </label>
          {err&&<motion.p initial={reduce?false:{opacity:0}} animate={{opacity:1}} role="alert" className="office-meta text-foreground">{err}</motion.p>}
          <Button type="submit" variant="outline" disabled={busy||!pw} className="h-12 w-full font-display text-xl font-semibold hover:bg-primary hover:text-primary-foreground">{busy?<><Loader2 className="animate-spin"/>VERIFYING ACCESS...</>:"ENTER OFFICE"}</Button>
        </motion.form>
        <motion.div {...reveal(.3)} className="mt-7 text-center"><Link to="/" className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3 w-3"/>Return to Public Website</Link></motion.div>
      </div>
    </main>
  );
}
