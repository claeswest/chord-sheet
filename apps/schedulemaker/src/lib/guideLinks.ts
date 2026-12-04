// The five search pages by address and name, and nothing else about them.
//
// In a file of its own because the start page links to them, and the start
// page is drawn in the browser: importing lib/guides.tsx there would send all
// five pages' text to every visitor in order to print five links. The pages
// themselves take their address and name from here (lib/guides.tsx checks
// that each has an entry), so the two cannot drift apart.

export const GUIDE_LINKS = [
  { slug: "skolschema-att-skriva-ut", linkText: "Skolschema att skriva ut" },
  { slug: "forkortningar-pa-skolschemat", linkText: "Förkortningar på skolschemat" },
  { slug: "veckoschema-for-barn", linkText: "Veckoschema för barn" },
  { slug: "skolschema-med-symboler", linkText: "Schema med bilder för de minsta" },
  { slug: "hogstadiet-schema", linkText: "Schema för högstadiet" },
  { slug: "sa-laser-du-skolschemat", linkText: "Så läser du skolschemat" },
  { slug: "skriva-ut-skolschema", linkText: "Skriv ut skolschemat" },
  { slug: "dela-klassens-schema", linkText: "Dela klassens schema" },
  { slug: "fargkoda-skolschemat", linkText: "Färgkoda skolschemat" },
  { slug: "skolschema-i-mobilen", linkText: "Skolschemat i mobilen" },
] as const;

export type GuideSlug = (typeof GUIDE_LINKS)[number]["slug"];
