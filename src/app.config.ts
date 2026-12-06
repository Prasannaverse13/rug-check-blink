export const APP = {
  name: "Rug Check Blink",
  short: "Check a token before you buy it",
  mark: "RB",
  track: "Consumer Apps",
  headline: ["Check the token.", "Then share the check."],
  tagline:
    "Scan any Solana token with CoinGecko onchain data, get a plain safety score, and turn it into a Blink that anyone can open from X, a chat or a wallet. Buying is blocked when the token looks dangerous.",
  features: [
    { title: "Plain safety score", text: "Mint and freeze authority, liquidity, holder concentration, GT Score and honeypot flags, scored out of 100." },
    { title: "One link, anywhere", text: "Every scan becomes a Solana Action. Paste the link in X or a chat and wallets show the card with buy buttons." },
    { title: "Safe by default", text: "The buy button refuses when the token is dangerous. The server re checks live data before it builds a transaction." },
  ],
  nav: [
    { href: "/dashboard", label: "Scan" },
    { href: "/dashboard/history", label: "History" },
    { href: "/dashboard/blinks", label: "Blinks" },
  ],
};
