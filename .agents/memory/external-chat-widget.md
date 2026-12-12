---
name: Support chat routing
description: Keep in-app customer support while removing an embedded third-party live-chat widget.
---

Do not restore the embedded third-party live-chat widget or its client API. Keep the app's own floating customer-support button and service page: the floating button opens `/service`, and the first service-page action opens the administrator-configured support link and uses its configured label. Keep the customer-support modal and its configured links.

**Why:** the user explicitly distinguished the third-party discussion widget from the app's customer-support widget and asked to retain support through the administrator-configured Titan destination.

**How to apply:** when changing chat or support UI, remove third-party widget loading and API calls, preserve the app's support entry points, and route support through the saved administrator URL.
