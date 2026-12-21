import { useState, useEffect, useCallback, useRef } from 'react';
import {
  ArrowLeft, Music, Plus, Trash2, Play, Pause, Loader2, X, Disc3, Headphones,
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
    if (error) console.error('Failed to load library:', error);
    setBeats((data ?? []) as Beat[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const addItem = useCallback(async (file: File, kind: 'beat' | 'track' = 'beat') => {
    const url = await uploadNoteAudio(file);
    const title = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Untitled Audio';
    const { data, error } = await supabase
      .from('beats')
      .insert({ title, audio_url: url, kind })
      .select()
      .maybeSingle();
    if (error) throw error;
    if (data) setBeats((prev) => [data as Beat, ...prev]);
    return data as Beat;
  }, []);

  const deleteItem = useCallback(async (item: Beat) => {
    await deleteStorageObject('note-audio', item.audio_url);
    await supabase.from('beats').delete().eq('id', item.id);
    setBeats((prev) => prev.filter((b) => b.id !== item.id));
  }, []);

  return { beats, loading, addItem, deleteItem, reload: load };
}

const KIND_META: Record<'beat' | 'track', { label: string; icon: JSX.Element }> = {
  beat: { label: 'Beat', icon: <Headphones className="w-3 h-3" /> },
  track: { label: 'Track', icon: <Disc3 className="w-3 h-3" /> },
};

interface BeatsViewProps {
  theme: StudioTheme;
  onBack: () => void;
}

export function BeatsView({ theme, onBack }: BeatsViewProps) {
  const { beats, loading, addItem, deleteItem } = useBeats();
  const [current, setCurrent] = useState<Beat | null>(null);
  const [playing, setPlaying] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [kindFilter, setKindFilter] = useState<'all' | 'beat' | 'track'>('all');
  const [pendingKind, setPendingKind] = useState<'beat' | 'track'>('beat');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await addItem(file, pendingKind);
      setKindFilter(pendingKind);
    } catch (err) {
      console.error('Upload failed:', err);
    }
    setUploading(false);
  };

  const handleDelete = async (item: Beat) => {
    if (!confirm(`Delete "${item.title}" from your library?`)) return;
    if (current?.id === item.id) { setCurrent(null); setPlaying(false); }
    await deleteItem(item);
  };

  const shown = kindFilter === 'all' ? beats : beats.filter((b) => b.kind === kindFilter);

  return (
    <div className="flex flex-col h-full" style={{ background: theme.bg, color: theme.text }}>
      <header className="flex items-center gap-2 px-4 py-3 flex-shrink-0" style={{ borderBottom: `1px solid ${theme.border}` }}>
        <button onClick={onBack} className="p-2 -ml-1 rounded-xl transition-colors active:scale-90" style={{ color: theme.textMuted }}>
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-base font-bold">Sound Library</h1>
          <p className="text-[10px]" style={{ color: theme.textFaint }}>
            {beats.filter((b) => b.kind === 'beat').length} beats · {beats.filter((b) => b.kind === 'track').length} tracks · play anywhere, attach to any note
          </p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-3 pb-40">
        <input ref={inputRef} type="file" accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac,.aiff,.aif,.wma" className="hidden" onChange={handleUpload} />
        <div className="flex items-center gap-2 mb-3">
          <button
            onClick={() => { setPendingKind('beat'); inputRef.current?.click(); }}
            disabled={uploading}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-colors active:scale-[0.98] disabled:opacity-50"
            style={{ background: theme.accent, color: theme.isDark ? '#000' : '#fff' }}
          >
            {uploading && pendingKind === 'beat' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Headphones className="w-4 h-4" />}
            Upload Beat
          </button>
          <button
            onClick={() => { setPendingKind('track'); inputRef.current?.click(); }}
            disabled={uploading}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-colors active:scale-[0.98] disabled:opacity-50"
            style={{ background: theme.accent, color: theme.isDark ? '#000' : '#fff' }}
          >
            {uploading && pendingKind === 'track' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Disc3 className="w-4 h-4" />}
            Upload Track
          </button>
        </div>
        <p className="text-[10px] text-center mb-4" style={{ color: theme.textFaint }}>
          MP3, WAV, M4A, FLAC, OGG and more — upload from anywhere on your phone
        </p>

        {/* Kind filter */}
        <div className="flex items-center gap-2 mb-3">
          {([
            { id: 'all' as const, label: 'All' },
            { id: 'beat' as const, label: 'Beats' },
            { id: 'track' as const, label: 'Tracks' },
          ]).map((t) => (
            <button
              key={t.id}
              onClick={() => setKindFilter(t.id)}
              className="px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all"
              style={kindFilter === t.id
                ? { background: theme.accent, color: theme.isDark ? '#000' : '#fff' }
                : { background: theme.bgElevated, color: theme.textMuted, border: `1px solid ${theme.border}` }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-6 h-6 border-2 rounded-full animate-spin" style={{ borderColor: theme.border, borderTopColor: theme.accent }} />
          </div>
        ) : shown.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Music className="w-10 h-10 mb-3" style={{ color: theme.textFaint }} />
            <p className="text-sm font-medium" style={{ color: theme.textMuted }}>
              {kindFilter === 'all' ? 'Your library is empty' : kindFilter === 'beat' ? 'No beats yet' : 'No tracks yet'}
            </p>
            <p className="text-xs mt-1" style={{ color: theme.textFaint }}>Upload audio above to build your library</p>
          </div>
        ) : (
          <div className="space-y-2">
            {shown.map((item) => {
              const meta = KIND_META[item.kind] ?? KIND_META.beat;
              return (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors"
                  style={{
                    background: theme.bgCard,
                    borderColor: current?.id === item.id ? theme.accent : theme.border,
                  }}
                  onClick={() => { setCurrent(item); setPlaying(true); }}
                >
                  <div
                    className="flex items-center justify-center w-9 h-9 rounded-full flex-shrink-0"
                    style={{ background: theme.accentSoft, color: theme.accentText }}
                  >
                    {current?.id === item.id && playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.title}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span
                        className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full"
                        style={{ background: theme.accentSoft, color: theme.accentText }}
                      >
                        {meta.icon} {meta.label}
                      </span>
                      <span className="text-[10px]" style={{ color: theme.textFaint }}>
                        Added {new Date(item.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDelete(item); }}
                    className="p-1.5 rounded-lg flex-shrink-0"
                    style={{ color: theme.textFaint }}
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Now Playing dock */}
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
  const { beats, loading, addItem } = useBeats();
  const [uploading, setUploading] = useState(false);
  const [pendingKind, setPendingKind] = useState<'beat' | 'track'>('beat');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try { await addItem(file, pendingKind); } catch (err) { console.error('Upload failed:', err); }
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
          <h2 className="text-base font-bold">Attach Audio</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg" style={{ color: theme.textFaint }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <input ref={inputRef} type="file" accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac,.aiff,.aif,.wma" className="hidden" onChange={handleUpload} />
          <div className="flex items-center gap-2 mb-3">
            <button
              onClick={() => { setPendingKind('beat'); inputRef.current?.click(); }}
              disabled={uploading}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold disabled:opacity-50"
              style={{ background: theme.accentSoft, color: theme.accentText }}
            >
              {uploading && pendingKind === 'beat' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Headphones className="w-3.5 h-3.5" />}
              Beat
            </button>
            <button
              onClick={() => { setPendingKind('track'); inputRef.current?.click(); }}
              disabled={uploading}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold disabled:opacity-50"
              style={{ background: theme.accentSoft, color: theme.accentText }}
            >
              {uploading && pendingKind === 'track' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Disc3 className="w-3.5 h-3.5" />}
              Track
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-5 h-5 border-2 rounded-full animate-spin" style={{ borderColor: theme.border, borderTopColor: theme.accent }} />
            </div>
          ) : beats.length === 0 ? (
            <p className="text-xs text-center py-6" style={{ color: theme.textFaint }}>
              Your library is empty. Upload above, or visit the Sound Library from home.
            </p>
          ) : (
            <div className="space-y-1.5">
              {beats.map((item) => {
                const meta = KIND_META[item.kind] ?? KIND_META.beat;
                return (
                  <button
                    key={item.id}
                    onClick={() => onPick(item)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-colors"
                    style={{ background: theme.bgCard, borderColor: theme.border }}
                  >
                    <div className="flex items-center justify-center w-7 h-7 rounded-lg flex-shrink-0" style={{ background: theme.accentSoft, color: theme.accentText }}>
                      <Music className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{item.title}</p>
                      <div className="flex items-center gap-2">
                        {item.bpm && <span className="text-[10px]" style={{ color: theme.textFaint }}>{item.bpm} BPM</span>}
                        <span className="text-[10px]" style={{ color: theme.textFaint }}>{meta.label}</span>
                      </div>
                    </div>
                    <Plus className="w-4 h-4 flex-shrink-0" style={{ color: theme.textFaint }} />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
