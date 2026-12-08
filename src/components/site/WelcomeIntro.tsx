import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { LOGO } from "@/lib/site";
import { Button } from "@/components/ui/button";

export const WELCOME_INTRO_KEY = "hasSeenPrivateOfficeIntro";
const ease = [0.22, 1, 0.36, 1] as const;
const HOLD_MS = 3800;
const EXIT_MS = 700;
const sequence = ["PLAN.", "CREATE.", "BUILD."];

export function WelcomeIntro({ onClose, replay = false }: { onClose?: () => void; replay?: boolean }) {
  const [active, setActive] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    try {
      if (!replay && sessionStorage.getItem(WELCOME_INTRO_KEY)) {
        onClose?.();
        return;
      }
      sessionStorage.setItem(WELCOME_INTRO_KEY, "1");
    } catch {
      // Storage can be unavailable in privacy mode; still allow dismissal.
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onClose?.();
      return;
    }
    setActive(true);
  }, [onClose, replay]);

  function dismiss() {
    setActive(false);
    onClose?.();
  }

  useEffect(() => {
    if (!active) return;
    const bodyOverflow = document.body.style.overflow;
    const htmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const exit = window.setTimeout(() => setExiting(true), HOLD_MS);
    const finish = window.setTimeout(() => { setActive(false); onClose?.(); }, HOLD_MS + EXIT_MS);
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setActive(false); onClose?.(); }
    };
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reduce = () => { if (preference.matches) { setActive(false); onClose?.(); } };
    preference.addEventListener("change", reduce);
    window.addEventListener("keydown", dismiss);
    return () => {
      window.clearTimeout(exit);
      window.clearTimeout(finish);
      document.body.style.overflow = bodyOverflow;
      document.documentElement.style.overflow = htmlOverflow;
      window.removeEventListener("keydown", dismiss);
      preference.removeEventListener("change", reduce);
    };
  }, [active, onClose]);

  if (!active) return null;

  return (
    <motion.div
      role="dialog"
      aria-label="Welcome to Private Office"
      aria-modal="true"
      className="welcome-intro fixed inset-0 z-[100] isolate flex cursor-pointer items-center justify-center overflow-hidden"
      onClick={dismiss}
      initial={false}
      animate={{ clipPath: exiting ? "inset(0 0 100% 0)" : "inset(0 0 0% 0)" }}
      transition={{ duration: EXIT_MS / 1000, ease }}
    >
      <motion.div
        aria-hidden
        className="welcome-cinema-light pointer-events-none absolute inset-0"
        initial={{ opacity: 0, scale: 0.72 }}
        animate={{ opacity: 1, scale: 1.08 }}
        transition={{ duration: 2.8, ease }}
      />
      <motion.div
        aria-hidden
        className="welcome-cinema-beam pointer-events-none absolute"
        initial={{ x: "-70%", rotate: 18, opacity: 0 }}
        animate={{ x: "80%", rotate: 18, opacity: [0, 0.55, 0] }}
        transition={{ duration: 3.1, ease: "easeInOut" }}
      />
      <div aria-hidden className="welcome-frame pointer-events-none absolute" />

      <motion.div
        className="welcome-topbar"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.5, ease }}
      >
        <div className="welcome-brand">
          <img src={LOGO} alt="" />
          <span>J4DENTV</span>
        </div>
        <span>PRIVATE ACCESS</span>
      </motion.div>

      <div aria-hidden className="welcome-sequence">
        {sequence.map((word, index) => (
          <motion.span
            key={word}
            className="welcome-sequence-word"
            initial={{ opacity: 0, y: 36, filter: "blur(12px)" }}
            animate={{ opacity: [0, 1, 1, 0], y: [36, 0, 0, -24], filter: ["blur(12px)", "blur(0px)", "blur(0px)", "blur(8px)"] }}
            transition={{ delay: 0.1 + index * 0.48, duration: 0.82, times: [0, 0.24, 0.65, 1], ease }}
          >
            {word}
          </motion.span>
        ))}
      </div>

      <motion.div
        className="welcome-stage"
        initial={{ opacity: 0 }}
        animate={exiting ? { opacity: 0, y: -24 } : { opacity: 1, y: 0 }}
        transition={{ delay: exiting ? 0 : 1.55, duration: exiting ? 0.3 : 0.65, ease }}
      >
        <motion.div
          className="welcome-mark"
          initial={{ clipPath: "inset(0 100% 0 0)" }}
          animate={{ clipPath: "inset(0 0% 0 0)" }}
          transition={{ delay: 1.65, duration: 0.7, ease }}
        >
          <motion.img
            src={LOGO}
            alt="4TV"
            initial={{ opacity: 0, scale: 0.82 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 1.8, duration: 0.6, ease }}
          />
        </motion.div>

        <div className="welcome-copy">
          <motion.p
            className="welcome-kicker"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.85, duration: 0.5, ease }}
          >
            WELCOME TO
          </motion.p>
          <div className="welcome-title-mask">
            <motion.h1
              className="welcome-title"
              initial={{ y: "110%" }}
              animate={{ y: 0 }}
              transition={{ delay: 1.95, duration: 0.75, ease }}
            >
              Private Office
            </motion.h1>
          </div>
          <motion.div
            aria-hidden
            className="welcome-rule"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 2.25, duration: 0.55, ease }}
          />
        </div>
      </motion.div>

      <motion.div
        className="welcome-footer"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.1, duration: 0.45 }}
      >
        <div className="welcome-status"><span aria-hidden />4TV / PRIVATE OFFICE</div>
        <div aria-hidden className="welcome-progress">
          <motion.div className="welcome-progress-fill" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: HOLD_MS / 1000, ease: "linear" }} />
        </div>
        <Button
          autoFocus
          variant="ghost"
          onClick={(event) => { event.stopPropagation(); dismiss(); }}
          className="welcome-skip"
        >
          Skip intro
        </Button>
      </motion.div>
    </motion.div>
  );
}
