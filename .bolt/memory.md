# Project memory

## Product intent & audience

- Mobile-first songwriting notepad for artists/songwriters, evolving toward a "mobile studio": part 1 = notepad + organization + audio playback (done); part 2 = recording app (mic/recorder) still ahead.
- Core workflows: writing lyrics with per-note analysis (bars, syllables, rhyme highlighting), statuses and section chips, photo attachments, AI co-pilot drawer and lyric chat.
- Organization model: "Albums" double as project folders; notes can be moved into/out of an album and show folder badges. Notes tied to an album/tracklist should live together in one place.
- Import path: users want to bring notes in from any notepad app — via pasted text or multiple .txt/.md file picks, each becoming its own note with an auto-generated name.
- Beat/song library: upload beats or songs once, play from a docked bottom player, and attach a beat per note so it auto-loads in the editor.
- Onboarding matters to the user: a 9-step guided tour (via "?" button) plus a real, editable sample note ("How This Notepad Works") with a live verse so analysis is visible immediately; user dislikes the app feeling "plain" — discoverability of features is a concern.

## Brand personality & voice

- Creative-tool for musicians: encouraging, hands-on, practical. Assistant replies framed as studio-partner language ("give the player a spin," "say the word").

## Visual design & UX direction

- Views: home (notes list), note editor, album view, plus a Beats tab; bottom-docked persistent audio player.
- Feature discovery patterns: three-dot/more menu on home for tour, import, beats; "?" button for tour; contextual per-note menus (beat attach, move to folder, delete).
- Note cards surface metadata (album/folder badges, status chips); editor has a beat picker and audio player for one attached track.
- User perception risk: UI can feel plain — favor visually evident affordances, feature highlighting, and rich sample content over plain text lists.

## Decisions, constraints & rationale

- Stack per `.bolt/prompt` (Vite + React, Tailwind, lucide-react icons, `@/` alias; no extra UI/icon packages unless necessary).
- Backend: Supabase (database + storage). `storage.ts` handles cover art, note photo, and note audio uploads; a `beats` library table was added via migration, with a seeded sample note.
- Albums chosen as the folder primitive (extended rather than creating a separate folder entity).
- Import implemented as paste + multi-file picker rather than third-party app integrations.
- Beat attachments reference the library rather than duplicating audio per note.
- Auth/security: uses Supabase auth; keep references to secure storage and never expose credentials in code or memory.

## Open questions & assumptions

- Audio playback unverified in preview — user should test the player with real beat files.
- Exact rules for album/tracklist vs. standalone notes (can notes live in multiple folders?) not yet specified.
- Part 2 (recording: mic + recorder) is planned but undesigned; microphone permissions and recording storage approach TBD.
- Whether imported notes should be auto-filed into an album is unresolved.
- Sample/walkthrough note is deletable; unclear if users should be able to re-seed it.