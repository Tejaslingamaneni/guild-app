# Guild

Guild now has a responsive, mobile-first social web experience plus an updated native React Native shell. The existing Expo project, Supabase authentication gate, and legacy adapters are retained.

## Run

- `npm run dev`: responsive web app at the printed local URL.
- `npm run build`: static production web build in `dist`.
- `npm start`: existing Expo development flow for iOS/Android.
- `npm test`: shared social-domain tests using separate simulated profiles.
- `npm run typecheck:web`: web TypeScript check.
- `npx tsc --noEmit`: project TypeScript check.

## What is connected

`src/social/model.ts` is the normalized source for profiles, areas, activities, posts, replies, circles, memberships, plans, participants, conversations, messages, notifications, follows, blocks, reports, availability, preferences, and drafts. Both native and web import it. The same plan ID is referenced by its Board invitation, map pin, activity page, circle, and coordination chat.

Web supports onboarding, five primary tabs, public discovery, conversations and replies, reactions, local photo attachments, post editing/deletion, plan creation and context conversion, join/approval/waitlist/leave/cancellation/completion, circles, activity following, direct message requests, in-app notices, reporting, blocking, optional expiring availability and venue check-ins, area selection, and map filters. Plan joins are serialized with the Web Locks API when available; duplicate joins are idempotent. There is no server concurrency guarantee.

Native supports the five-tab structure and shared core journey, local posts and replies, plan creation, plan chats, circle membership/conversations, activities, native venue markers, profiles, and demo notices. Advanced controls link to the web experience and are labeled accordingly. Native and web stores are separate.

## Explicit prototype boundary

The new social experience is a **local demo**, not a production social service. Seeded profiles are fictional; images are illustrative. Web uses localStorage and native uses AsyncStorage. Web tabs synchronize saved changes, while keeping their selected demo identities separate. Neither web demo identities nor domain selectors are authentication or a security boundary. A person with developer tools can inspect all shipped seed data, including private demo records.

The existing Supabase auth and legacy schema remain intact; new social mutations do not write to Supabase. Live messaging, server authorization, real multi-account isolation, realtime reconnect handling, push notifications, voice, private-circle invitations, and production media storage/moderation are not deployed. No fake online counts, typing indicators, live presence, or attendance are shown. Browser location is optional, approximate area exploration does not check anyone in, and check-ins expire.

Tests cover the domain behavior across simulated identities. They do **not** verify Supabase RLS or real authenticated account isolation. Before production, migrate the backend model and validate its policies with separate real test users, transactionally lock plan rows for capacity, add private media storage rules, and connect realtime subscriptions with deduplication and reconnect reconciliation. Existing broad legacy policies must not be reused as the new security model.

## Privacy rules in the demo

Private circles are omitted from discovery. Restricted conversations require membership/approval in domain selectors. Public posts from circles can only be shared by their author when the circle is public. Following people is separate from membership and activity following. Blocking symmetrically hides profiles, authored posts, hosted plans, owned circles, and message contents, and disables direct messaging. Existing shared memberships remain. Reports are saved locally, with no moderation team attached.

## Source and imagery

`web/` contains the responsive React interface and Leaflet map. `src/screens/GuildExperienceScreen.tsx` is the native experience. `src/navigation/LegacyAppShell.tsx` preserves the previous navigation implementation for migration reference; it is not mounted. Database/API identifiers retain legacy names for compatibility; user-facing navigation uses Plans, Circles, and Activities. Credits and license links for the three editorial photographs are in `public/images/CREDITS.md`.
