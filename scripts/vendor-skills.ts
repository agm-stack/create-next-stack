/**
 * Copies the third-party agent skills listed in `src/modules/skills.ts` into
 * `templates/<module>/.claude/skills/<name>/`, at their pinned commits.
 *
 *   node scripts/vendor-skills.ts [name ...]
 *
 * Markdown files are copied, plus the paths a skill lists in `include` and the
 * repository license when the skill folder has none of its own. Each skill
 * folder is replaced as a whole, so files removed upstream disappear here too.
 * Review the diff before committing:
 * this is third-party content that ships in every generated project.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

import { VENDORED_SKILLS } from "../src/modules/skills.ts";

const root = resolve(import.meta.dirname, "..");
const only = process.argv.slice(2);
const unknown = only.filter((name) => !VENDORED_SKILLS.some((skill) => skill.name === name));

if (unknown.length > 0) {
  throw new Error(`Unknown skill(s): ${unknown.join(", ")}.`);
}

const LICENSE_FILE = /^(LICENSE|LICENCE|NOTICE)(\.(md|txt))?$/i;

function git(cwd: string, ...args: string[]): Buffer {
  return execFileSync("git", args, { cwd, maxBuffer: 64 * 1024 * 1024 });
}

for (const skill of VENDORED_SKILLS.filter((s) => only.length === 0 || only.includes(s.name))) {
  const checkout = mkdtempSync(join(tmpdir(), "vendor-skill-"));

  try {
    git(checkout, "init", "--quiet");
    git(checkout, "fetch", "--quiet", "--depth", "1", "--filter=blob:none", `https://github.com/${skill.repo}.git`, skill.ref);

    const prefix = `${skill.path}/`;
    const listed = git(checkout, "ls-tree", "-r", "--name-only", skill.ref, "--", skill.path)
      .toString("utf8")
      .split("\n")
      .filter(Boolean);

    const files = listed
      .map((path) => path.slice(prefix.length))
      .filter((path) =>
        path.endsWith(".md") || LICENSE_FILE.test(basename(path)) || (skill.include ?? []).some((included) => path.startsWith(included)))
      .filter((path) => !(skill.exclude ?? []).some((excluded) => path.startsWith(excluded)));

    if (!files.includes("SKILL.md")) {
      throw new Error(`${skill.repo}@${skill.ref}: ${skill.path}/SKILL.md not found.`);
    }

    const target = join(root, "templates", skill.module, ".claude", "skills", skill.name);
    rmSync(target, { recursive: true, force: true });

    for (const path of files) {
      const destination = join(target, path);
      mkdirSync(dirname(destination), { recursive: true });
      writeFileSync(destination, git(checkout, "show", `${skill.ref}:${prefix}${path}`));
    }

    for (const path of skill.licenses ?? []) {
      writeFileSync(join(target, basename(path)), git(checkout, "show", `${skill.ref}:${path}`));
    }

    console.log(`${skill.name}: ${files.length + (skill.licenses?.length ?? 0)} files from ${skill.repo}@${skill.ref.slice(0, 7)}`);
  } finally {
    rmSync(checkout, { recursive: true, force: true });
  }
}
