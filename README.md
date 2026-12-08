# remotion-story-skill

An agent skill for building story videos in Remotion as **2.5D theater-stage
dioramas**: rigged characters, baked physics, guarded IK, camera, stage lighting,
dialogue-driven timing — all deterministic.

```
remotion-25d-studio/
├── SKILL.md            ← entry point (short; links to references)
├── references/         ← rules + how-to, loaded on demand
├── scripts/            ← install-engine, preflight, stills, audio-durations, verify-physics
└── assets/
    ├── engine/         ← skill-owned mechanics (physics, camera, light, props, timeline)
    └── templates/      ← Root + Scene skeletons (no art)
```

The skill ships **no characters or backgrounds** by design: the agent designs
them from each brief using `references/character-design.md` and
`references/diorama-depth.md`, and saves them into the project's `src/library/`.

## Install

Copy (or symlink) the `remotion-25d-studio/` folder into your agent's skills dir:

| Agent | Location |
| --- | --- |
| Claude Code | `.claude/skills/remotion-25d-studio/` (project) or `~/.claude/skills/` (global) |
| OpenCode | `.opencode/skills/remotion-25d-studio/` |
| Claude.ai | zip the `remotion-25d-studio/` folder and upload it as a skill |

## Use

In a Remotion project: ask the agent for a video. It loads the skill, then runs
`scripts/install-engine.sh <project> --templates` and follows `references/workflow.md`.

Manual checks: `bash remotion-25d-studio/scripts/preflight.sh <project>`.
