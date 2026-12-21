/*
# Beats library + sample welcome note

1. New Tables
- `beats`: The studio's beat/song library. Each row is an uploaded audio track
  (a beat or instrumental) that can be played anywhere in the app and attached
  to a note as its writing track.
  - `id` (uuid, primary key)
  - `title` (text, not null) — display name, defaults to the file name
  - `audio_url` (text, not null) — public storage URL of the audio file
  - `bpm` (int, nullable) — tempo of the beat, if known
  - `created_at` (timestamptz, default now)

2. Modified Tables
- `notes`: Added `beat_id` (uuid, nullable, foreign key to `beats`, ON DELETE
  SET NULL). This lets a note remember which beat from the library it was
  written to, and lets the note editor load that beat into its player.
  Existing notes are untouched (null beat_id).

3. Security
- RLS enabled on `beats`.
- Single-tenant app with no sign-in, so policies target `anon, authenticated`
  with full CRUD, matching the existing tables in this project.
- GRANT SELECT, INSERT, UPDATE, DELETE on `beats` to `anon, authenticated`.
- The `notes` UPDATE grant already exists at table level, so the new
  `beat_id` column is writable with no extra grant.

4. Seed Data
- One sample note ("How This Notepad Works") is inserted on first run. It is
  a real, editable note that doubles as the guided walkthrough — it explains
  every feature and links to the sample verse below it. Guarded so it is only
  created once.
*/

-- ===== BEATS =====
CREATE TABLE IF NOT EXISTS beats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  audio_url text NOT NULL,
  bpm int,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE beats ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON beats TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_beats" ON beats;
CREATE POLICY "anon_select_beats" ON beats FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_beats" ON beats;
CREATE POLICY "anon_insert_beats" ON beats FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_beats" ON beats;
CREATE POLICY "anon_update_beats" ON beats FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_beats" ON beats;
CREATE POLICY "anon_delete_beats" ON beats FOR DELETE
  TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_beats_created_at ON beats(created_at DESC);

-- ===== notes.beat_id =====
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'notes' AND column_name = 'beat_id'
  ) THEN
    ALTER TABLE notes ADD COLUMN beat_id uuid REFERENCES beats(id) ON DELETE SET NULL;
  END IF;
END $$;

-- ===== Seed the walkthrough note (only once) =====
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM notes WHERE title = 'How This Notepad Works'
  ) THEN
    INSERT INTO notes (title, lyrics, status, bpm, musical_key) VALUES (
      'How This Notepad Works',
      E'[Intro]\nWelcome to VerseAI Notes - your pocket studio notepad.\nEvery line you write here is a BAR.\nThe dots and numbers beside each line show syllable counts, and matching rhymes light up in the same color.\n\n[Verse 1 - try editing me]\nThis is a sample verse, it lives inside a note,\ntap any word and watch the rhymes and bar counts float,\nthe chips up top drop section marks like hooks and intros,\nand the bottom bar counts bars and syllables as your flow grows.\n\n[Hook]\nWrite it, tag it, file it away,\nattach a beat and press play,\nwhen the verse is done, mark it complete,\nthen send it to the album where the tracklist waits.\n\n[Outro]\nOpen the sparkle icon for the writing modes and co-pilot,\nthe message icon starts a chat with your lyric assistant.\nUse Import in the home menu to bring in notes from anywhere,\nand the Beats tab holds every sound you upload. Now delete me and make this yours.',
      'concept',
      90,
      'C Major'
    );
  END IF;
END $$;