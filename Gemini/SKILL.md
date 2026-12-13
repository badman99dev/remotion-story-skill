---
name: remotion-video-studio
description: >-
  Mandatory gatekeeper skill for Remotion video, animation, character, or
  story creation. Contains NO implementation rules on purpose—forces Gemini to
  clone https://github.com/badman99dev/remotion-story-skill, read its SKILL.md
  and workflow, and follow every rule inside that repository without guessing.
---

# Remotion Video Studio — Mandatory Gatekeeper (Gemini)

> **STOP & READ THIS FIRST:**
> This file intentionally contains **NO** video, camera, lighting, character, audio, or planning rules. Do **NOT** rely on your general knowledge or guess anything. All actual rules, workflows, templates, and scripts live inside the GitHub repository below.

## Mandatory Order (Execute Before Any Plan or Code)

Whenever the user asks you to plan, design, animate, fix, or build any Remotion video, story, explainer, Shorts, character, or scene:

1. **Clone the Repository First (Non-Negotiable):**
   ```bash
   git clone https://github.com/badman99dev/remotion-story-skill.git
   ```
   *(If `remotion-story-skill` is already cloned, run `git pull origin main` inside it so you have the latest rules.)*

2. **Read the Core Files Before Responding or Coding:**
   - `remotion-story-skill/SKILL.md`
   - `remotion-story-skill/remotion-video-studio/SKILL.md`
   - `remotion-story-skill/remotion-video-studio/references/workflow.md`

3. **Obey the Repository Strictly:**
   - Follow the exact Planning Gate, confirmation questions, spec files, `todo.md` tracking, and reference documents specified inside `remotion-story-skill/`.
   - **Never guess, shortcut, or invent rules**—always read the exact `references/*.md` file in the cloned repo before building or animating anything.

4. **Optional Remotion Studio Skill:**
   - If you run into general Remotion CLI or environment issues outside this repo, you may *optionally* consult/download an official Remotion Studio skill—**never** as a substitute for `remotion-story-skill`.
