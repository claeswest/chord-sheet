"use client";

// Keeps the screen on while a recipe is open, so nobody has to wake a phone
// with flour on their hands. The browser lets go by itself when the tab is
// hidden, so it is asked again on the way back. Where it isn't supported, or
// the battery is low and the answer is no, the page works as before.

import { useEffect } from "react";

export default function KeepAwake() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let gone = false;

    async function hold() {
      if (document.visibilityState !== "visible" || !("wakeLock" in navigator)) return;
      if (lock && !lock.released) return;
      try {
        const got = await navigator.wakeLock.request("screen");
        if (gone) void got.release();
        else lock = got;
      } catch {
        // Refused. Nothing to tell anyone.
      }
    }

    void hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release();
    };
  }, []);

  return null;
}
