import { useState } from 'react';
import { X, ArrowRight, ArrowLeft, Play } from 'lucide-react';
import type { StudioTheme } from '@/lib/themes';

interface GuidedTourProps {
  theme: StudioTheme;
  onDone: () => void;
}

const STEPS: { title: string; body: string; icon: string }[] = [
  {
    title: 'Welcome to VerseAI Notes',
    body: 'This is your pocket studio notepad. Here\'s the quick tour — takes under a minute. Everything below is already live in the app, so you can follow along as we go.',
    icon: '🎤',
  },
  {
    title: 'Write with real-time analysis',
    body: 'Tap any note to open the editor. The Live analysis strip tells you exactly what the numbers mean: each line is one bar, the labeled badge shows that line\'s syllable count, and a colored dot appears when the line matches an end rhyme. The active line and all totals update as you type.',
    icon: '✍️',
  },
  {
    title: 'Track your progress',
    body: 'Every note has a status pill: Concept, In Progress, Needs Recording, or Complete. The bottom bar of the editor counts bars, average syllables per bar, and your flow pace live as you write.',
    icon: '📊',
  },
  {
    title: 'AI co-pilot and lyric chat',
    body: 'The sparkle icon in a note opens Studio Settings: pick a writing mode (raw, or an AI persona with its own rhyme density), set BPM and musical key, and get live co-pilot tips. The chat icon starts a conversation with your lyric assistant.',
    icon: '🤖',
  },
  {
    title: 'Albums are your project folders',
    body: 'Albums group your notes into one place — just like tracks on a record. Create one from the + button, then open it to add tracks, reorder them, upload cover art, and store artist, genre and release metadata.',
    icon: '💿',
  },
  {
    title: 'Photos and audio in every note',
    body: 'Inside a note you can attach photos (they appear as a gallery strip) and an audio track — a beat, a reference song, a voice memo — with a built-in player: play, pause, loop, and scrub.',
    icon: '🎧',
  },
  {
    title: 'Sound Library: beats and tracks',
    body: 'The Library tab holds every sound you upload — beats to write to, and full tracks or reference songs. MP3, WAV, M4A, FLAC, anything. Play from the docked player anywhere, and attach audio to a note so it loads automatically when you write to it.',
    icon: '🎵',
  },
  {
    title: 'Bring your notes from anywhere',
    body: 'In the home menu (three dots), Import lets you paste lyrics or drop .txt / .md files — each becomes a real note, several at once if you import a folder of files. Your existing notes are never touched.',
    icon: '📥',
  },
  {
    title: 'You\'re all set',
    body: 'There\'s also a "How This Notepad Works" note waiting in your list — it\'s a live sample you can edit, then delete when you\'re done. Replay this tour anytime from the same menu.',
    icon: '✅',
  },
];

export function GuidedTour({ theme, onDone }: GuidedTourProps) {
  const [step, setStep] = useState(0);
  const s = STEPS[step];
  const last = step === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in">
      <div
        className="w-full max-w-sm mx-4 rounded-2xl overflow-hidden border shadow-2xl animate-slide-up"
        style={{ background: theme.bgElevated, borderColor: theme.border }}
      >
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: `1px solid ${theme.border}` }}>
          <div className="flex items-center gap-2.5">
            <span className="text-xl">{s.icon}</span>
            <h2 className="text-base font-bold flex-1">{s.title}</h2>
          </div>
          <button onClick={onDone} className="p-1.5 rounded-lg" style={{ color: theme.textFaint }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-5">
          <p className="text-sm leading-relaxed" style={{ color: theme.textMuted }}>{s.body}</p>
        </div>

        <div className="flex items-center justify-between px-5 pb-5">
          <div className="flex items-center gap-1.5">
            {STEPS.map((_, i) => (
              <div
                key={i}
                className="rounded-full transition-all"
                style={{
                  width: i === step ? 16 : 6,
                  height: 6,
                  background: i === step ? theme.accent : theme.border,
                }}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                onClick={() => setStep(step - 1)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium"
                style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, color: theme.textMuted }}
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
            )}
            <button
              onClick={() => (last ? onDone() : setStep(step + 1))}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold"
              style={{ background: theme.accent, color: theme.isDark ? '#000' : '#fff' }}
            >
              {last ? <>Start Writing <Play className="w-3.5 h-3.5" /></> : <>Next <ArrowRight className="w-3.5 h-3.5" /></>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
