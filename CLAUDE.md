# Guild

Preserve Expo / React Native, Supabase authentication, and legacy adapters. The new social experience uses a shared local demo model in `src/social/model.ts`, a responsive web interface in `web/`, and native `GuildExperienceScreen.tsx`.

Use five primary sections: Board / Map / Plans / Circles / Activities. Guild is the app name. Old table identifiers are retained only for migration compatibility.

The product is conversation-first. Plans are timed invitations, circles are persistent communities, activities connect the same underlying records, and areas are geographic discovery contexts. Exploring an area never shares presence.

Use forest green, restrained surfaces, readable typography, compact social content, comfortable touch targets, and clear loading/error/empty states. No game mechanics, fake online counts, fake typing, or fake working voice calls.

All new social persistence is local and explicitly labeled demo. Do not present client selectors as backend authorization. See README.md for implemented scope, tests, privacy behavior, and the backend migration boundary.
