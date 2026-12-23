// A song title typed on the start page, on its way to the editor's search.
//
// Carried in the tab's own storage and not in the address. An address that ran
// a search when opened would spend AI money every time it was reloaded, shared
// or followed by a robot, and would leave what people look for in the logs.

const KEY = "csm_start_query";
const MAX = 200;

export function keepStartQuery(query: string): void {
  try {
    sessionStorage.setItem(KEY, query.trim().slice(0, MAX));
  } catch { /* the search dialog opens empty instead */ }
}

export function readStartQuery(): string {
  try {
    return sessionStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

/** Once it has been handed over, so a reload does not search again. */
export function dropStartQuery(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch { /* nothing was kept */ }
}
