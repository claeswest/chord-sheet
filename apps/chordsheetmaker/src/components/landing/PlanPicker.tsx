"use client";

import { useState } from "react";
import Link from "next/link";
import CtaLink from "@/components/ui/CtaLink";

export interface PaidTerm {
  key: "monthly" | "yearly";
  /** "$9" and what it is for. */
  price: string;
  per: string;
  /** What is charged, and when, in full. */
  charge: string;
  href: string;
  extra: string[];
}

/**
 * Two choices, not three: free, or Pro. How often Pro is paid for is a switch
 * on its own card, since that is the only thing the two paid plans differ in
 * for most people. It starts on yearly, and says the whole sum either way.
 */
export default function PlanPicker({ free, terms, saving }: {
  free: { rows: string[]; href: string; label: string };
  terms: PaidTerm[];
  saving: number;
}) {
  const [picked, setPicked] = useState<PaidTerm["key"]>("yearly");
  const term = terms.find((t) => t.key === picked) ?? terms[0];

  return (
    <div className="lp-plans">
      <div className="lp-plan">
        <h3>Free</h3>
        <p className="lp-price"><b>$0</b></p>
        <p className="lp-charge">For as long as you like. No card.</p>
        <ul>{free.rows.map((r) => <li key={r}>{r}</li>)}</ul>
        <CtaLink from="home-pricing-free" href={free.href} className="lp-button lp-button-line">{free.label}</CtaLink>
      </div>

      <div className="lp-plan lp-plan-pro">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3>Pro</h3>
          <div className="lp-term" role="group" aria-label="How often to pay">
            {terms.map((t) => (
              <button key={t.key} type="button" aria-pressed={t.key === picked} onClick={() => setPicked(t.key)}>
                {t.key === "yearly" ? <>Yearly <span>save {saving}%</span></> : "Monthly"}
              </button>
            ))}
          </div>
        </div>
        <p className="lp-price"><b>{term.price}</b> {term.per}</p>
        <p className="lp-charge" aria-live="polite">{term.charge}</p>
        <ul>
          {["Unlimited songs", "A PDF of any song, clean for the music stand", "Share links for every song", ...term.extra, "Everything in Free"].map((r) => <li key={r}>{r}</li>)}
        </ul>
        <Link href={term.href} className="lp-button">Try Pro free for 7 days</Link>
        <p className="lp-small">A card starts the trial. Cancel before it ends and you pay nothing.</p>
      </div>
    </div>
  );
}
