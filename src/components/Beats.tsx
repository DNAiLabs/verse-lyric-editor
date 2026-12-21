import { useState, useEffect, useCallback, useRef } from 'react';
import {
  ArrowLeft, Music, Plus, Trash2, Play, Pause, Loader2, X,
} from 'lucide-react';
import { supabase, type Beat } from '@/lib/supabase';
import { uploadNoteAudio, deleteStorageObject } from '@/lib/storage';
import { AudioPlayer } from '@/components/AudioPlayer';
import type { StudioTheme } from '@/lib/themes';

export function useBeats() {
  const [beats, setBeats] = useState<Beat[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('beats')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) console.error('Failed to load beats:', error);
    setBeats((data ?? []) as Beat[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const addBeat = useCallback(async (file: File) => {
    const url = await uploadNoteAudio(file);
    const title = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Untitled Beat';
    const { data, error } = await supabase
      .from('beats')
      .insert({ title, audio_url: url })
      .select()
      .maybeSingle();
    if (error) throw error;
    if (data) setBeats((prev) => [data as Beat, ...prev]);
    return data as Beat;
  }, []);

  const deleteBeat = useCallback(async (beat: Beat) => {
    await deleteStorageObject('note-audio', beat.audio_url);
    await supabase.from('beats').delete().eq('id', beat.id);
    setBeats((prev) => prev.filter((b) => b.id !== beat.id));
  }, []);

  return { beats, loading, addBeat, deleteBeat, reload: load };
}

interface BeatsViewProps {
  theme: StudioTheme;
  onBack: () => void;
}

export function BeatsView({ theme, onBack }: BeatsViewProps) {
  const { beats, loading, addBeat, deleteBeat } = useBeats();
  const [current, setCurrent] = useState<Beat | null>(null);
  const [playing, setPlaying] = useState(false);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await addBeat(file);
    } catch (err) {
      console.error('Beat upload failed:', err);
    }
    setUploading(false);
  };

  const handleDelete = async (beat: Beat) => {
    if (!confirm(`Delete beat "${beat.title}"? Notes using it will keep their own copy.`)) return;
    if (current?.id === beat.id) { setCurrent(null); setPlaying(false); }
    await deleteBeat(beat);
  };

  return (
    <div className="flex flex-col h-full" style={{ background: theme.bg, color: theme.text }}>
      <header className="flex items-center gap-2 px-4 py-3 flex-shrink-0" style={{ borderBottom: `1px solid ${theme.border}` }}>
        <button onClick={onBack} className="p-2 -ml-1 rounded-xl transition-colors active:scale-90" style={{ color: theme.textMuted }}>
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-base font-bold">Beats Library</h1>
          <p className="text-[10px]" style={{ color: theme.textFaint }}>{beats.length} track{beats.length === 1 ? '' : 's'} · play anywhere, attach to any note</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-3 pb-32">
        <input ref={inputRef} type="file" accept="audio/*" className="hidden" onChange={handleUpload} />
        <button
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold mb-4 transition-colors active:scale-[0.98] disabled:opacity-50"
          style={{ background: theme.accent, color: theme.isDark ? '#000' : '#fff' }}
        >
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Upload Beat or Song
        </button>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-6 h-6 border-2 rounded-full animate-spin" style={{ borderColor: theme.border, borderTopColor: theme.accent }} />
          </div>
        ) : beats.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Music className="w-10 h-10 mb-3" style={{ color: theme.textFaint }} />
            <p className="text-sm font-medium" style={{ color: theme.textMuted }}>No beats yet</p>
            <p className="text-xs mt-1" style={{ color: theme.textFaint }}>Upload an mp3 or wav to build your library</p>
          </div>
        ) : (
          <div className="space-y-2">
            {beats.map((beat) => (
              <div
                key={beat.id}
                className="flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors"
                style={{
                  background: theme.bgCard,
                  borderColor: current?.id === beat.id ? theme.accent : theme.border,
                }}
                onClick={() => { setCurrent(beat); setPlaying(true); }}
              >
                <div
                  className="flex items-center justify-center w-9 h-9 rounded-full flex-shrink-0"
                  style={{ background: theme.accentSoft, color: theme.accentText }}
                >
                  {current?.id === beat.id && playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{beat.title}</p>
                  <p className="text-[10px]" style={{ color: theme.textFaint }}>Added {new Date(beat.created_at).toLocaleDateString()}</p>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); handleDelete(beat); }}
                  className="p-1.5 rounded-lg flex-shrink-0"
                  style={{ color: theme.textFaint }}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {current && (
        <div className="fixed bottom-0 left-0 right-0 z-40 px-4 py-3" style={{ background: theme.bg, borderTop: `1px solid ${theme.border}` }}>
          <div className="flex items-start gap-2">
            <div className="flex-1">
              <AudioPlayer
                url={current.audio_url}
                title={current.title}
                accent={theme.accent}
                onPlayStateChange={setPlaying}
              />
            </div>
            <button
              onClick={() => { setCurrent(null); setPlaying(false); }}
              className="p-2 rounded-xl mt-1"
              style={{ color: theme.textFaint }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface BeatPickerModalProps {
  theme: StudioTheme;
  onClose: () => void;
  onPick: (beat: Beat) => void;
}

export function BeatPickerModal({ theme, onClose, onPick }: BeatPickerModalProps) {
  const { beats, loading, addBeat } = useBeats();
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try { await addBeat(file); } catch (err) { console.error('Beat upload failed:', err); }
    setUploading(false);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div
        className="w-full max-w-sm mx-4 rounded-2xl overflow-hidden border shadow-2xl animate-slide-up max-h-[80vh] flex flex-col"
        style={{ background: theme.bgElevated, borderColor: theme.border }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 flex-shrink-0" style={{ borderBottom: `1px solid ${theme.border}` }}>
          <h2 className="text-base font-bold">Attach a Beat</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg" style={{ color: theme.textFaint }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <input ref={inputRef} type="file" accept="audio/*" className="hidden" onChange={handleUpload} />
          <button
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold mb-3 disabled:opacity-50"
            style={{ background: theme.accentSoft, color: theme.accentText }}
          >
            {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            Upload new beat
          </button>

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-5 h-5 border-2 rounded-full animate-spin" style={{ borderColor: theme.border, borderTopColor: theme.accent }} />
            </div>
          ) : beats.length === 0 ? (
            <p className="text-xs text-center py-6" style={{ color: theme.textFaint }}>
              Your library is empty. Upload a beat above, or visit the Beats tab from home.
            </p>
          ) : (
            <div className="space-y-1.5">
              {beats.map((beat) => (
                <button
                  key={beat.id}
                  onClick={() => onPick(beat)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-colors"
                  style={{ background: theme.bgCard, borderColor: theme.border }}
                >
                  <div className="flex items-center justify-center w-7 h-7 rounded-lg flex-shrink-0" style={{ background: theme.accentSoft, color: theme.accentText }}>
                    <Music className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{beat.title}</p>
                    {beat.bpm && <p className="text-[10px]" style={{ color: theme.textFaint }}>{beat.bpm} BPM</p>}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
