# Project memory

## Product intent & audience

- Mobile-first songwriting app for artists/songwriters, evolving into a "mobile studio": part 1 (notepad + organization + audio playback + library) largely done; part 2 = in-app recorder.
- Part 1 and part 2 must work hand in hand: while recording, lyrics should visually follow along (words light up as the user raps/reads) so they know their place; live suggestions during recording are also desired.
- Core part-1 workflows: lyrics editor with per-note analysis (bars, syllables, rhyme highlighting), statuses/section chips, photo attachments, AI co-pilot drawer and lyric chat.
- Organization: "Albums" double as project folders; notes show folder badges and can be moved in/out.
- Import: bring notes in from any notepad app via pasted text or multi-file .txt/.md picks, each becoming its own note.
- Library: upload audio once (beats + full tracks/reference songs), attach a track per note so it auto-loads in the editor; docked bottom player for playback.
- Onboarding matters: guided tour via "?" button plus an editable sample note with live verse so analysis is visible immediately; user dislikes the app feeling "plain" — discoverability is a concern.

## Brand personality & voice

- Creative-tool for musicians: encouraging, hands-on, practical. Assistant replies framed as studio-partner language ("give the player a spin," "say the word").

## Visual design & UX direction

- Views: home (notes list), note editor, album view, and a "Library" tab (renamed from "Beats"); bottom-docked persistent audio player.
- Library UX: sections/badges distinguishing **beats** vs **tracks**; filter chips (All / Beats / Tracks); uploads accept any common audio format (MP3, WAV, M4A, AAC, OGG, FLAC, AIFF, etc.).
- Discovery patterns: three-dot menu on home (tour, import, library), "?" for tour, contextual per-note menus (attach track, move to folder, delete).
- Delete flow: trash button confirms directly, no extra confirmation overlay.
- Favor visually evident affordances, feature highlighting, and rich sample content over plain text lists.

## Decisions, constraints & rationale

- Stack per `.bolt/prompt` (Vite + React, Tailwind, lucide-react icons, `@/` alias; no extra UI/icon packages unless necessary).
- Backend: Supabase (database + storage); `storage.ts` handles cover art, note photo, and note audio uploads; library table added via migration, plus a seeded sample note.
- Library holds both beats and full tracks in one table, typed by a beat/track designation; note attachments reference library entries rather than duplicating audio.
- Albums chosen as the folder primitive (extended rather than a separate folder entity).
- Import implemented as paste + multi-file picker rather than third-party integrations.
- Auth/security: Supabase auth; keep references to secure storage and never expose credentials in code or memory.
- Guided tour and tab labels updated to reflect the library's expanded scope.

## Open questions & assumptions

- Audio playback unverified in preview — test the player with real audio files.
- Rules for album/tracklist vs. standalone notes (multiple folders per note?) unspecified.
- Part 2 (recorder) is planned but undesigned: lyric-following highlighting mechanism, mic permissions, and recording storage approach TBD; live-suggestions during recording also TBD.
- Whether imported notes should auto-file into an album is unresolved.
- Sample/walkthrough note is deletable; unclear if users can re-seed it.