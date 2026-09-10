# Local interaction pass — September 10, 2026

## Implemented

- Post drafts retain text, activity, post type, and photos. Chat drafts retain text, photos, and reply context. Thread replies and Circle creation retain drafts independently. Edit-post drafts no longer replace unrelated new-post drafts.
- Draft save failures leave the current content intact, display a retry action, and explain storage exhaustion. Failures use an error icon and color instead of success styling.
- Message, reply, post, and Circle submission controls prevent repeated taps while saving. Message/reply actions accept stable submission identifiers to make identical retries idempotent.
- In-app notification preferences now control local delivery. Circle mute suppresses its message notices. Opening notifications no longer marks the whole list read; individual opening and explicit “Mark all as read” are separate actions.
- Shared posts carry validated references; inaccessible/deleted shares have an unavailable state. Reply targets must belong to the current visible conversation. Recognized username mentions open the corresponding visible profile.
- Reading earlier messages no longer forces scrolling on incoming messages; a New messages action returns to the latest messages.
- Photo inputs validate supported types, permit selecting the same file again, and preserve attachments in drafts.
- Dark-mode navigation and feed actions have brighter foregrounds based on screenshot review.

## Browser validation completed

Headless Chrome against the local Vite app, in isolated browser contexts with demo data. The tests exercised actual controls and navigation; separate demo identities were selected through Preferences for request/approval checks.

Four combinations passed: desktop 1440×1000 light/dark and mobile viewport 390×844 light/dark.

Covered: plan join → chat → Circle membership → Circle chat; chat photo draft restoration; post text/activity draft restoration → publish → save → Saved collection; message request → recipient acceptance → direct message; invitation preview → publication; Circle draft restoration → creation; plan location → selected map; notification preference persistence; storage failure → visible retained draft → retry → restored draft; restricted Circle and deleted-post screens; all five tabs. No uncaught runtime errors or page-level horizontal overflow occurred. Screenshots were reviewed, including the dark mobile Board.

Additional mobile checks passed: profile onboarding; full-plan waitlist; request-to-join → host approval → chat access; thread reply; internal post sharing; local report visibility in Preferences; profile blocking and unblocking. No uncaught runtime errors occurred.

26 model regression tests passed. Web type checking and production build passed.

## Limits

This validates the local prototype, not real multi-device services. The browser tests use mobile viewport emulation, not physical iOS/Android devices. Push delivery, real-time server reconnection, authenticated account separation, database permissions, and operational moderation remain unconnected and are identified as such in the product. This is a representative interaction pass, not an exhaustive accessibility certification or a guarantee that every possible state is covered.
