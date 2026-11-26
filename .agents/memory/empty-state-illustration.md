---
name: Empty-state illustration
description: Use the user-supplied illustration for genuine empty results while preserving loading, error, and payment-progress states.
---

Use the latest user-supplied transparent boat illustration for genuine no-data and no-results states across customer pages, Admin, Banker, the standard deposit flow, and RobotPay’s empty-operator list. Preserve each state’s existing message and helper text.

Center the image, size it slightly larger than before, and use reduced opacity consistently wherever the shared illustration appears.

**Why:** The user supplied a new empty-state illustration on 2026-11-26 and asked to show it on every page with no content, replacing the previously selected artwork. Earlier requests also established consistent centered sizing and reduced opacity.

**How to apply:** Use the shared empty-state component whenever a data/result list is empty. Do not show it during loading, API errors, disabled states, or payment progress; do not change RobotPay colors or layout.