# Garden Skills installation — Avinya Diagnostics

Source: https://github.com/ConardLi/garden-skills (MIT). Audited on 2 January 2027 from a shallow clone; README and `SKILL.md` frontmatter were read before copying.

## Installed

| Skill | Destination | Notes |
| --- | --- | --- |
| `web-design-engineer` | `.opencode/skills/garden-web-design-engineer/` | Renamed frontmatter `name` to `garden-web-design-engineer` so discovery is unambiguous. Contains Markdown references only; no executable scripts. Treated as a local installed tool (the directory is ignored by this repository's `.gitignore`), not committed as project source. |

No existing project skill, agent definition, or instruction file was overwritten.

## Not installed

`motion-showreel`, `web-video-presentation`, `sound-studio`, `figure-studio`, `gpt-image-2`, `kb-retriever`, and `beautiful-article` address video/audio/diagram generation, paid or external image APIs, local knowledge retrieval, and article formatting. They do not match this healthcare website's requirements and were not installed.

## Verification

- Shallow clone completed from the official repository; `SKILL.md` SHA-256 matched the destination copy before the frontmatter rename.
- Frontmatter description and no-script audit checked; no installs ran arbitrary third-party scripts.
- No paid services were configured or charged.
