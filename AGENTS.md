<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep reusable Campus Pulse UI in components and browser-safe editorial data in lib; route files own page metadata and composition.
- Student and graduate portals share a dashboard; canonical profile-level routing and graduate audience filtering live in browser-safe helpers so saved profiles and portal links stay consistent.
- Opportunity pages reuse the listings renderer and classify the audience by the post level; the shared audience helper keeps public pages and graduate portal opportunities separate without changing existing post storage.
- Persist user participation in Cloud tables protected by RLS; roles live separately from editable profiles and publishing requires an editor/admin role.
- Keep public pages readable without sign-in and require verified sessions for participation; private Lecture Room content is restricted by membership policies.
- Public community totals use restricted aggregate RPCs; anonymous visit IDs deduplicate production browser visits, while preview traffic is excluded and account identities never leave the count function.
- Owner-managed house promotions use browser-safe placement data and the shared SponsoredAd renderer; CDN video pointers stay in project assets, and video controls remain outside navigation links.
- Direct messages and member discovery go through security-definer RPCs (can_message, member_directory, member_card) so profile rows stay private while privacy settings and blocks are enforced in the database.
- Timetable entries live in one table with scope class/personal/room; class scope needs class_rep/admin role, room scope needs room owner/moderator; reminder bells run client-side in the open tab.
- Bell scores and playback live in a browser-event-only helper with device-local preferences; shared controls keep timetable and lecturer reminders consistent without changing phone notification sounds.
- Lecturer accounts are profiles.account_type='lecturer' (no student level); lecturer notices and handouts are separate tables writable only by is_lecturer(), so official notices bypass the editorial queue.
- Push notifications use public/push-sw.js; on the live site it is imported into the generated offline worker (/sw.js, vite-plugin-pwa, registered only via src/lib/campus/app-sw.ts) so one worker owns scope '/'; a 5-minute cron route computes Lagos time server-side so reminders match the in-tab bell.
- Installed-app UI is detected client-side (display-mode standalone or ?app=1) and toggles the Shell to app layout; never branch on it during SSR render.
- Live classes use RLS-scoped session, question and attendance tables; the database enforces lifecycle and answer permissions so streaming credentials never enter student-readable rows.
- Live video uses the shared player and browser-safe provider helpers; replay selection must detect its actual provider and never treat a Jitsi room as a recording.
- Launch external broadcast studios in a separate tab without changing class state; only saved video settings and explicit presenter controls affect the class.
- Academic curriculum text stays in server-only modules; authenticated adviser functions return sourced answers, with exact level course lists rendered deterministically to avoid invented course codes.
- Lecturer tests keep answer keys in lecturer_assessments (author-only RLS); students only use start/submit/review RPCs that hide answers, enforce one attempt and grade server-side. Offline practice packs and unsent scores live in browser IndexedDB and sync on reconnect.
- Lecturer-test selections update a ref synchronously alongside display state; both manual and countdown submissions read it so timer closures cannot submit stale answers.
- Live quiz battles keep answer keys in quiz_room_questions (no client access); join/answer/advance/state go through security-definer RPCs that score server-side by elapsed time, and clients refetch state on realtime row changes.

- Use the shared BrandWordmark for header and footer identity so the two-tone logo stays consistent across layouts.
