// Display mapping only. The server still returns ok, caution or danger and a 0 to 100 score (higher is safer).
export type Verdict = "ok" | "caution" | "danger";
export type Look = { key: "safe" | "caution" | "risky" | "danger"; word: string; bg: string; fg: string };

/** SAFE, CAUTION, RISKY, DANGER. RISKY is the lower half of the server's caution band. */
export function look(verdict: Verdict, score: number): Look {
  if (verdict === "danger") return { key: "danger", word: "DANGER", bg: "#c23e29", fg: "#ffffff" };
  if (verdict === "caution") return score < 62 ? { key: "risky", word: "RISKY", bg: "#ff6a00", fg: "#050505" } : { key: "caution", word: "CAUTION", bg: "#fbff00", fg: "#050505" };
  return { key: "safe", word: "SAFE", bg: "#000000", fg: "#ffffff" };
}
