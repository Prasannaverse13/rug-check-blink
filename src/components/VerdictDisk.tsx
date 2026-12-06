"use client";
import { motion, useReducedMotion } from "motion/react";
import { look, type Verdict } from "./verdict";

/** 144px disk. The verdict word runs around the edge (5s linear loop), the score sits in the middle. */
export function VerdictDisk({ verdict, score, size = 144, land = true }: { verdict: Verdict; score: number; size?: number; land?: boolean }) {
  const rm = useReducedMotion();
  const l = look(verdict, score);
  const id = `ring-${l.key}-${size}`;
  const text = Array.from({ length: 6 }, () => l.word).join(" · ") + " · ";
  const inner = (
    <div className="disk" style={{ width: size, height: size }} role="img" aria-label={`Verdict ${l.word}, score ${score} out of 100`}>
      <svg viewBox="0 0 144 144" aria-hidden>
        <circle cx="72" cy="72" r="72" fill={l.bg} />
        <defs><path id={id} d="M72,72 m-57,0 a57,57 0 1,1 114,0 a57,57 0 1,1 -114,0" /></defs>
        <g className="ring">
          <text fill={l.fg} fontFamily="var(--font-plex), monospace" fontSize="9.5" fontWeight="500" letterSpacing="0">
            <textPath href={`#${id}`} textLength="356" lengthAdjust="spacing">{text}</textPath>
          </text>
        </g>
      </svg>
      <div className="score" style={{ color: l.fg, fontSize: size * 0.375 }}>{score}</div>
    </div>
  );
  if (!land || rm) return inner;
  return (
    <motion.div style={{ width: size, height: size, flex: "none" }} initial={{ scale: 0.6 }} animate={{ scale: [0.6, 1.04, 1] }} transition={{ duration: 0.32, ease: "linear", times: [0, 0.7, 1] }}>
      {inner}
    </motion.div>
  );
}
