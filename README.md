# remotion-story-skill

An agent skill for building story and explainer videos in Remotion as **2.5D
theater-stage dioramas or full 3D scenes**: rigged characters, baked physics,
guarded IK, camera, stage lighting, dialogue-driven timing — all deterministic.

```
remotion-video-studio/
├── SKILL.md            ← entry point (short; links to references)
├── references/         ← rules + how-to, loaded on demand
├── style/              ← ready-made video styles (3d-explanation: AGENT.md + demo/)
├── scripts/            ← install-engine, preflight, stills, audio-durations, verify-physics
└── assets/
    ├── engine/         ← skill-owned mechanics (physics, camera, light, props, timeline)
    └── templates/      ← Root + Scene skeletons (no art)
```

The skill ships **no characters or backgrounds** by design: the agent designs
them from each brief using `references/character-design.md` and
`references/diorama-depth.md`, and saves them into the project's `src/library/`. Premade SVG characters live in
[Remotion-story-assets](https://github.com/badman99dev/Remotion-story-assets);
the agent reads each zip's `AGENT.md` before using one.

## Install

Copy (or symlink) the `remotion-video-studio/` folder into your agent's skills dir:

| Agent | Location |
| --- | --- |
| Claude Code | `.claude/skills/remotion-video-studio/` (project) or `~/.claude/skills/` (global) |
| OpenCode | `.opencode/skills/remotion-video-studio/` |
| Claude.ai | zip the `remotion-video-studio/` folder and upload it as a skill |

## Use

In a Remotion project: ask the agent for a video. It loads the skill, then runs
`scripts/install-engine.sh <project> --templates` and follows `references/workflow.md`.

Manual checks: `bash remotion-video-studio/scripts/preflight.sh <project>`.
