# Guild product audit — September 9, 2026

Update September 10: see `QA_REPORT.md` for the completed conversation/draft/notification improvements and actual desktop/mobile browser validation. Statements below describing the absence of browser testing refer to the original September 9 pass.

Guild’s strongest direction is local belonging: an invitation leads to a conversation, then to a familiar Circle. The five sections already share plan records. The largest remaining weakness is the gap between an apparently complete interface and the behavior behind it.

## Implemented in this pass

- **Return visits:** bookmarks now lead to a private Saved posts collection, accessible from the desktop sidebar and your profile on mobile. Deleted, restricted, and blocked content is excluded using the same visibility selector as the Board.
- **Intentional messaging:** opening Message no longer sends an unsolicited canned introduction. A request composer preserves its draft, requires text, prevents duplicate submission, and explains pending and declined states. Accepted requests open the existing conversation.
- **Inbox clarity:** added Direct filtering, recent-conversation ordering, filter-specific empty states, and read markers when actually opening a chat. Blocked peers are excluded from request discovery in either direction.
- **Restricted content:** private Circle invitations no longer create public area posts. Legacy linked posts are checked against plan visibility. Hidden or blocked replies cannot receive reactions by guessing identifiers. Missing Circle references fail closed.
- **Plan coordination:** increasing capacity promotes eligible waitlisted participants. Changes reach pending and waitlisted participants as well as confirmed participants. Capacity requires whole numbers; invalid status changes and duplicate plan identifiers are rejected.
- **Message authorization:** request acceptance requires exact participant identity and a pending request. Declined requests cannot be reopened by sending again. Unknown recipient profiles are rejected.
- **Dark mode:** map tiles follow the selected theme without recreating the map. Dark conversation surfaces, segmented controls, and tooltips have explicit contrast. The stored theme is applied before rendering; a denied storage write no longer crashes theme switching.
- **Map safety:** user-provided venue names and titles are rendered as text in tooltips rather than interpreted as HTML.

## Highest-priority remaining work

Follow-up implemented: clock-based plan phases across web discovery, automatic join closure, duration selection, repeated invitations with isolated drafts, area-centered map navigation, selected-plan deep links, geolocation fallback, tab scroll restoration, malformed-link decoding, and a root recovery screen. Model regressions cover time boundaries and rescheduling duration. These changes were compiled and domain-tested; browser usability validation remains outstanding. The broader service and visual-system priorities below still apply.

1. **Connected service foundation.** The new social experience is still a local demo. Client-side selectors and simulated identities are not backend security. Before real users: connect authenticated identities, implement database permissions, transact capacity changes on the server, and test restricted data with independent sessions. Do not market the current demo as production-ready.
2. **Time-aware invitations.** Persisted sample plans can become stale. Introduce a consistent ended/active/upcoming policy across all five sections, clear expiry rules, cancellation recovery, and a repeat-plan flow that carries over the original details.
3. **Geographic continuity.** Synchronize explicit area changes with the map and provide a direct “show this plan” target. Preserve map position when inspecting details. Handle unavailable geolocation and overlapping markers explicitly.
4. **Notification semantics.** Wire all saved notification preferences to actual delivery rules, support reconnect/deduplication, and distinguish read from seen. Current notifications remain device-local.
5. **Draft and navigation resilience.** Scope invitation drafts to their Circle/activity context; preserve attachments and per-tab scroll positions. Add malformed-link recovery and a root error boundary.
6. **Visual consolidation.** Replace the accumulated stylesheet overrides with shared surface, text, border, and interaction tokens. Check every screen at mobile widths, larger text sizes, keyboard navigation, and both themes before claiming a finished visual system.

## Validation and limits

Added model regressions for private Circle feed leakage, hidden-reply reactions, capacity promotion, and closed request states. Existing journey, membership, blocking, approval, and last-seat tests remain applicable. These are local domain tests, not real Supabase account or concurrent server tests. This pass uses source review and compilation; no browser interaction or user usability study was performed.
