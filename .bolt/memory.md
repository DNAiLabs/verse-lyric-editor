# Project memory

## Product intent & audience

- Mobile-first songwriting app for artists/songwriters, evolving into a "mobile studio": part 1 (notepad + organization + audio playback + library) largely done; part 2 = in-app recorder.
- Core part-1 workflows: lyrics editor with per-note analysis (bars, syllables, rhyme highlighting), statuses/section chips, photo attachments, AI co-pilot drawer and lyric chat.
- Organization: "Albums" double as project folders; notes show folder badges and can be moved in/out.
- Import: bring notes in via pasted text or multi-file .txt/.md picks, each becoming its own note.
- Library: upload audio once (beats + full tracks/reference songs), attach a track per note so it auto-loads in the editor; docked bottom player for playback.
- Onboarding: guided tour via "?" button plus an editable sample note with live verse; discoverability is a concern.

## Brand personality & voice

- Creative-tool for musicians: encouraging, hands-on, practical. Assistant replies framed as studio-partner language ("say the word").
- User values lean, professional scope — receptive to dropping flashy features that feel gimmicky; prefers budget-conscious, focused work.

## Visual design & UX direction

- Views: home (notes list), note editor, album view, "Library" tab; bottom-docked persistent audio player.
- Library UX: sections/badges distinguishing beats vs tracks; filter chips (All / Beats / Tracks); uploads accept common audio formats (MP3, WAV, M4A, AAC, OGG, FLAC, AIFF, etc.).
- Discovery: three-dot menu on home (tour, import, library), "?" for tour, contextual per-note menus (attach track, move to folder, delete). Delete confirms directly, no overlay.
- Favor evident affordances and rich sample content over plain text lists.

## Decisions, constraints & rationale

- Stack per `.bolt/prompt` (Vite + React, Tailwind, lucide-react icons, `@/` alias; no extra UI/icon packages unless necessary).
- Backend: Supabase (database + storage); `storage.ts` handles cover art, note photo, and note audio uploads; library table added via migration, plus a seeded sample note.
- Library holds beats and full tracks in one table, typed by beat/track designation; note attachments reference library entries rather than duplicating audio.
- Albums chosen as the folder primitive (extended rather than a separate folder entity).
- Import implemented as paste + multi-file picker, not third-party integrations.
- Auth/security: Supabase auth; keep references to secure storage, never expose credentials in code or memory.
- Part-2 recorder scope (decided): drop word-by-word karaoke highlighting (gimmicky, technically fragile) and skip live suggestions during recording. Instead: show current section label during recording, auto-scroll lyrics to keep place, clean mic capture, take management, and playing the attached beat in headphones while recording.

## Open questions & assumptions

- Audio playback unverified in preview — test the player with real audio files.
- Rules for album/tracklist vs. standalone notes (multiple folders per note?) unspecified.
- Recorder details TBD: mic permissions, where recordings are stored, take management UI.
- Whether imported notes should auto-file into an album is unresolved.
- Sample/walkthrough note is deletable; unclear if users can re-seed it.
- User is token/credit-conscious; keep changes batched and efficient.