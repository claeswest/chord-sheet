"use client";

// Where you are when the schedule in the editor is one of your saved ones:
// "Mina scheman › its name", and the two things there are to do with it.
//
// It stands where the stepper stands for a schedule that is being made
// (Stepper.tsx). The owner's point (5 Dec 2026) was that the app is two
// things mixed: somebody making a schedule goes through three steps, and
// somebody signed in has a list — and from the list a schedule opened into
// the three steps all the same, with "Ladda upp" ticked off though nothing
// had been uploaded, and a "Börja om" that asked whether to remove a schedule
// it would not remove.
//
// So a saved schedule is not a job with a first and a last step. It is a
// thing that is kept and gone back to: to change a room, to print it again.
// Hence two tabs and no numbers, and the list it came from named as the way
// back. There is no "Börja om" beside it: nothing here needs throwing away,
// and a new schedule starts from "Nytt schema" in the bar above.

import Link from "next/link";

export default function SavedBar({
  name,
  mode,
  onMode,
  blocked,
  canOrder,
}: {
  name: string;
  mode: "edit" | "view";
  onMode: (mode: "edit" | "view") => void;
  /** Why the finished sheet can't be gone to yet, when it can't. The same rule the stepper follows. */
  blocked?: string;
  canOrder: boolean;
}) {
  // Two things side by side in the editor's row, not one box holding both:
  // on a phone the first takes a line to itself and the second shares its
  // line with "Sparat", which a box around the two would not let it do.
  return (
    <>
      <nav className="crumb no-print" aria-label="Var du är">
        <Link href="/scheman">Mina scheman</Link>
        <span className="crumb-sep" aria-hidden>
          ›
        </span>
        <span className="crumb-name" title={name}>
          {name}
        </span>
      </nav>
      <div className="modetabs no-print" role="group" aria-label="Vad du gör med schemat">
        <button type="button" aria-pressed={mode === "edit"} onClick={() => onMode("edit")}>
          Redigera
        </button>
        <button
          type="button"
          aria-pressed={mode === "view"}
          aria-disabled={blocked ? true : undefined}
          title={blocked}
          className={blocked ? "blocked" : undefined}
          onClick={() => !blocked && onMode("view")}
        >
          {canOrder ? "Skriv ut & beställ" : "Skriv ut"}
          {/* Said, not just hovered: there is no hover on a phone. */}
          {blocked && <span className="visually-hidden"> — {blocked}</span>}
        </button>
      </div>
    </>
  );
}
