---
name: Imported asset recovery
description: Recover omitted UI assets when an imported project still contains a prior build.
---

When source image imports are missing after a repository import, check existing built output for an exact hashed copy before replacing or redesigning the visual.

**Why:** An imported repository can omit original attachment files while a previous build still contains the same image data; restoring that copy preserves the intended appearance.

**How to apply:** Match missing source imports to built assets by filename and extension, restore only exact matches, and report any remaining assets rather than inventing replacements.
