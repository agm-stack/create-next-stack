import type { ModuleId } from "./types.ts";

/**
 * Third-party agent skills copied into templates by `scripts/vendor-skills.ts`.
 * Each one is pinned to a commit, so generation stays offline and reproducible;
 * bump `ref` and rerun the script to update. The generator writes these files
 * verbatim, without directives or placeholders, so upstream text is never
 * rewritten.
 */
export type VendoredSkill = {
  /** Folder name under `.claude/skills/`. */
  name: string,
  /** Module whose template folder holds the skill. */
  module: ModuleId,
  /** GitHub `owner/repo`. */
  repo: string,
  /** Pinned commit SHA. */
  ref: string,
  /** Skill folder inside the repository. */
  path: string,
  /**
   * Non-Markdown paths inside the skill folder to copy as well, matched as
   * prefixes. Markdown files are always copied.
   */
  include?: string[],
  /** Paths inside the skill folder to leave out, matched as prefixes. */
  exclude?: string[],
  /** Repository files copied next to SKILL.md when the folder has no license. */
  licenses?: string[],
  /** SPDX license identifier, for the README and the docs. */
  license: string
};

export const VENDORED_SKILLS: readonly VendoredSkill[] = [
  {
    name: "frontend-design",
    module: "base",
    repo: "anthropics/skills",
    ref: "e4bb5d960d87126ff3b3a8af1a104b7db67560ba",
    path: "skills/frontend-design",
    license: "Apache-2.0",
  },
  {
    // Instructions and references only. The scripts/ folder downloads and runs
    // a binary on first use and adds about 2 MB; the skill documents a
    // fallback for when its launcher is missing.
    name: "impeccable",
    module: "base",
    repo: "pbakaus/impeccable",
    ref: "b49177d32788f2dc585c42831d845dacf1ebed2c",
    path: ".claude/skills/impeccable",
    exclude: ["scripts/"],
    licenses: ["LICENSE", "NOTICE.md"],
    license: "Apache-2.0",
  },
  {
    // The design-system workflow copies assets/showcase into the project and
    // runs scripts/showcase-coverage.mjs. Generated projects keep .claude/ out
    // of lint and typecheck, so these stay as upstream wrote them.
    name: "shadcn",
    module: "base",
    repo: "shadcn-ui/ui",
    ref: "055aa6b7837b1808456a24beb4c97a677864aa82",
    path: "skills/shadcn",
    include: ["assets/showcase/", "scripts/"],
    licenses: ["LICENSE.md"],
    license: "MIT",
  },
  {
    name: "vercel-react-best-practices",
    module: "base",
    repo: "vercel-labs/agent-skills",
    ref: "5a37a6329fbad3666c3207392a6a7c0110e92efb",
    path: "skills/react-best-practices",
    exclude: ["README.md", "rules/_template.md"],
    license: "MIT",
  },
  {
    name: "supabase-postgres-best-practices",
    module: "supabase",
    repo: "supabase/agent-skills",
    ref: "c9be0e931b7930f7d02126d04774d904c381e7d7",
    path: "skills/supabase-postgres-best-practices",
    exclude: ["references/_contributing.md", "references/_template.md"],
    licenses: ["LICENSE"],
    license: "MIT",
  },
];

/** True for a template path inside a vendored skill folder. */
export function isVendoredSkillFile(templatePath: string): boolean {
  return VENDORED_SKILLS.some((skill) => templatePath.startsWith(`.claude/skills/${skill.name}/`));
}
