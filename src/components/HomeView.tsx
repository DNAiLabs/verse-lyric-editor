import { useState, useEffect, useCallback } from 'react';
import {
  Plus, Music, FileText, Mic, Sparkles, Clock, MoreVertical, Trash2,
  Disc3, ChevronRight, Layers, HelpCircle, FolderInput,
} from 'lucide-react';
import { supabase, type Note, type Album, type NoteStatus } from '@/lib/supabase';
import { GuidedTour } from '@/components/GuidedTour';
import { ImportModal } from '@/components/ImportModal';
import { BeatsView } from '@/components/Beats';
import type { StudioTheme } from '@/lib/themes';

interface HomeViewProps {
  theme: StudioTheme;
  onOpenNote: (note: Note) => void;
  onOpenAlbum: (album: Album) => void;
  onNewNote: () => void;
  onNewAlbum: () => void;
}

type FilterTab = 'all' | 'albums' | 'beats' | 'needs_recording' | 'in_progress' | 'complete';

const STATUS_CONFIG: Record<NoteStatus, { label: string; color: string; dot: string }> = {
  concept: { label: 'Concept', color: '#fbbf24', dot: '#fbbf24' },
  in_progress: { label: 'In Progress', color: '#60a5fa', dot: '#60a5fa' },
  needs_recording: { label: 'Needs Recording', color: '#a78bfa', dot: '#a78bfa' },
  complete: { label: 'Complete', color: '#34d399', dot: '#34d399' },
};

export function HomeView({ theme, onOpenNote, onOpenAlbum, onNewNote, onNewAlbum }: HomeViewProps) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterTab>('all');
  const [fabOpen, setFabOpen] = useState(false);
  const [menuNote, setMenuNote] = useState<string | null>(null);
  const [homeMenuOpen, setHomeMenuOpen] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [moveNote, setMoveNote] = useState<Note | null>(null);

  const handleMoveToAlbum = async (noteId: string, albumId: string | null) => {
    setMenuNote(null);
    setMoveNote(null);
    const { error } = await supabase.from('notes').update({ album_id: albumId, track_number: albumId ? undefined : null }).eq('id', noteId);
    if (error) { console.error('Failed to move note:', error); return; }
    setNotes((prev) => prev.map((n) => (n.id === noteId ? { ...n, album_id: albumId } : n)));
  };

  const loadData = useCallback(async () => {
    const [notesRes, albumsRes] = await Promise.all([
      supabase.from('notes').select('*').order('updated_at', { ascending: false }),
      supabase.from('albums').select('*').order('created_at', { ascending: false }),
    ]);
    if (notesRes.error) console.error('Failed to load notes:', notesRes.error);
    if (albumsRes.error) console.error('Failed to load albums:', albumsRes.error);
    setNotes((notesRes.data ?? []) as Note[]);
    setAlbums((albumsRes.data ?? []) as Album[]);
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleDeleteNote = async (id: string) => {
    if (!confirm('Delete this note permanently?')) return;
    setMenuNote(null);
    const { error } = await supabase.from('notes').delete().eq('id', id);
    if (error) { console.error('Delete failed:', error); return; }
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const filteredNotes = notes.filter((n) => {
    if (filter === 'all') return true;
    if (filter === 'albums' || filter === 'beats') return false;
    return n.status === filter;
  });

  const showAlbums = filter === 'all' || filter === 'albums';
  const latestNote = notes[0];
  const recordingCount = notes.filter((note) => note.status === 'needs_recording').length;
  const activeProjectCount = albums.filter((album) => notes.some((note) => note.album_id === album.id)).length;

  const tabs: { id: FilterTab; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'albums', label: 'Albums' },
    { id: 'beats', label: 'Library' },
    { id: 'needs_recording', label: 'Recording' },
    { id: 'in_progress', label: 'Writing' },
    { id: 'complete', label: 'Complete' },
  ];

  if (filter === 'beats') {
    return (
      <>
        <BeatsView theme={theme} onBack={() => setFilter('all')} />
        {showTour && <GuidedTour theme={theme} onDone={() => setShowTour(false)} />}
      </>
    );
  }

  return (
    <div className="flex flex-col h-full" style={{ background: theme.bg, color: theme.text }}>
      {/* Header */}
      <header className="flex items-center justify-between px-5 pt-5 pb-3 flex-shrink-0">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-1.5 h-1.5 rounded-full animate-pulse-dot" style={{ background: theme.accent }} />
            <span className="text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color: theme.accentText }}>VerseAI Studio</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Your writing room</h1>
          <p className="text-xs mt-0.5" style={{ color: theme.textFaint }}>Notes, projects, and sound in one place</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowTour(true)}
            className="flex items-center justify-center w-10 h-10 rounded-xl transition-colors active:scale-90"
            style={{ background: theme.accentSoft, border: `1px solid ${theme.border}` }}
            title="Guided tour"
          >
            <HelpCircle className="w-5 h-5" style={{ color: theme.accentText }} />
          </button>
          <div className="relative">
            <button
              onClick={() => setHomeMenuOpen(!homeMenuOpen)}
              className="flex items-center justify-center w-10 h-10 rounded-xl transition-colors active:scale-90"
              style={{ background: theme.bgElevated, border: `1px solid ${theme.border}` }}
            >
              <MoreVertical className="w-5 h-5" style={{ color: theme.textMuted }} />
            </button>
            {homeMenuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setHomeMenuOpen(false)} />
                <div className="absolute right-0 top-full mt-2 z-20 w-52 rounded-xl overflow-hidden border shadow-2xl animate-fade-in" style={{ background: theme.bgElevated, borderColor: theme.border }}>
                  <button
                    onClick={() => { setHomeMenuOpen(false); setShowTour(true); }}
                    className="flex items-center gap-2.5 px-4 py-3 text-sm w-full hover:bg-white/5"
                    style={{ color: theme.text }}
                  >
                    <HelpCircle className="w-4 h-4" style={{ color: theme.accentText }} /> Guided Tour
                  </button>
                  <button
                    onClick={() => { setHomeMenuOpen(false); setShowImport(true); }}
                    className="flex items-center gap-2.5 px-4 py-3 text-sm w-full hover:bg-white/5"
                    style={{ color: theme.text }}
                  >
                    <FolderInput className="w-4 h-4" style={{ color: theme.accentText }} /> Import Notes
                  </button>
                </div>
              </>
            )}
          </div>
          <div className="flex items-center justify-center w-10 h-10 rounded-xl" style={{ background: theme.accentSoft, border: `1px solid ${theme.border}` }}>
            <Mic className="w-5 h-5" style={{ color: theme.accentText }} />
          </div>
        </div>
      </header>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 px-5 pb-3 overflow-x-auto flex-shrink-0">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className="px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all"
            style={filter === tab.id
              ? { background: theme.accent, color: theme.isDark ? '#000' : '#fff' }
              : { background: theme.bgElevated, color: theme.textMuted, border: `1px solid ${theme.border}` }
            }
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-5 pb-24">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-6 h-6 border-2 rounded-full animate-spin" style={{ borderColor: theme.border, borderTopColor: theme.accent }} />
          </div>
        ) : filteredNotes.length === 0 && !showAlbums ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FileText className="w-10 h-10 mb-3" style={{ color: theme.textFaint }} />
            <p className="text-sm font-medium" style={{ color: theme.textMuted }}>No notes here yet</p>
            <p className="text-xs mt-1" style={{ color: theme.textFaint }}>Tap + to start writing</p>
          </div>
        ) : (
          <>
            {/* Studio snapshot */}
            {filter === 'all' && (
              <section className="relative overflow-hidden rounded-3xl border mb-6 p-4 sm:p-5" style={{ background: `linear-gradient(135deg, ${theme.bgCard}, ${theme.bgElevated})`, borderColor: theme.border }}>
                <div className="absolute -right-10 -top-12 w-36 h-36 rounded-full blur-3xl opacity-20" style={{ background: theme.accent }} />
                <div className="relative">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] mb-2" style={{ color: theme.accentText }}>Session overview</p>
                      <h2 className="text-xl font-bold tracking-tight">Keep the idea moving.</h2>
                      <p className="text-xs leading-relaxed mt-1 max-w-[260px]" style={{ color: theme.textMuted }}>
                        Pick up a note, shape a project, or bring a sound into the room.
                      </p>
                    </div>
                    <div className="flex items-center justify-center w-11 h-11 rounded-2xl flex-shrink-0" style={{ background: theme.accentSoft, color: theme.accentText }}>
                      <Sparkles className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-5">
                    {[
                      { label: 'Notes', value: notes.length, icon: <FileText className="w-3.5 h-3.5" /> },
                      { label: 'Projects', value: activeProjectCount, icon: <Layers className="w-3.5 h-3.5" /> },
                      { label: 'To record', value: recordingCount, icon: <Mic className="w-3.5 h-3.5" /> },
                    ].map((stat) => (
                      <div key={stat.label} className="rounded-2xl px-3 py-2.5" style={{ background: `${theme.bg}80`, border: `1px solid ${theme.border}` }}>
                        <div className="flex items-center gap-1.5 mb-1" style={{ color: theme.textFaint }}>{stat.icon}<span className="text-[10px]">{stat.label}</span></div>
                        <p className="text-lg font-bold leading-none">{stat.value}</p>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 mt-4">
                    <button
                      onClick={onNewNote}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-transform active:scale-[0.98]"
                      style={{ background: theme.accent, color: theme.isDark ? '#000' : '#fff' }}
                    >
                      <Plus className="w-3.5 h-3.5" /> New note
                    </button>
                    <button
                      onClick={() => setFilter('beats')}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-colors"
                      style={{ background: theme.bgElevated, color: theme.text, border: `1px solid ${theme.border}` }}
                    >
                      <Music className="w-3.5 h-3.5" style={{ color: theme.accentText }} /> Library
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* Continue writing */}
            {filter === 'all' && latestNote && (
              <section className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: theme.textFaint }}>Continue writing</h2>
                  <span className="flex items-center gap-1 text-[10px]" style={{ color: theme.textFaint }}><Clock className="w-3 h-3" /> Recently active</span>
                </div>
                <button
                  onClick={() => onOpenNote(latestNote)}
                  className="w-full flex items-center gap-3 p-3 rounded-2xl border text-left transition-all active:scale-[0.99]"
                  style={{ background: theme.bgCard, borderColor: theme.border }}
                >
                  <div className="flex items-center justify-center w-11 h-11 rounded-xl flex-shrink-0 overflow-hidden" style={{ background: latestNote.cover_art_url ? undefined : theme.accentSoft }}>
                    {latestNote.cover_art_url ? <img src={latestNote.cover_art_url} alt="" className="w-full h-full object-cover" /> : <FileText className="w-5 h-5" style={{ color: theme.accentText }} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate">{latestNote.title}</p>
                    <p className="text-[11px] truncate mt-0.5" style={{ color: theme.textFaint }}>
                      {latestNote.lyrics.trim() ? latestNote.lyrics.split('\n').find((line) => line.trim()) : 'Empty sheet — ready for your first line'}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 flex-shrink-0" style={{ color: theme.textFaint }} />
                </button>
              </section>
            )}

            {/* Album Folders */}
            {showAlbums && albums.length > 0 && (
              <div className="mb-5">
                <h2 className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: theme.textFaint }}>
                  Albums & Projects
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  {albums.map((album) => {
                    const albumNotes = notes.filter((n) => n.album_id === album.id);
                    return (
                      <button
                        key={album.id}
                        onClick={() => onOpenAlbum(album)}
                        className="text-left rounded-2xl overflow-hidden border transition-all active:scale-[0.97]"
                        style={{ background: theme.bgCard, borderColor: theme.border }}
                      >
                        <div className="aspect-square relative overflow-hidden">
                          {album.cover_art_url ? (
                            <img src={album.cover_art_url} alt={album.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center" style={{ background: theme.bgElevated }}>
                              <Disc3 className="w-10 h-10" style={{ color: theme.textFaint }} />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                          <div className="absolute bottom-2 left-2.5 right-2.5">
                            <p className="text-sm font-bold text-white truncate">{album.title}</p>
                            <p className="text-[10px] text-white/60">{albumNotes.length} tracks</p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Notes */}
            {filteredNotes.length > 0 && (
              <div>
                {showAlbums && <h2 className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: theme.textFaint }}>Notes</h2>}
                <div className="grid grid-cols-2 gap-3">
                  {filteredNotes.map((note) => {
                    const status = STATUS_CONFIG[note.status];
                    const folder = albums.find((a) => a.id === note.album_id);
                    const preview = note.lyrics.split('\n').filter((l) => l.trim()).slice(0, 4).join('\n');
                    return (
                        <div
                          key={note.id}
                          className="relative rounded-2xl border overflow-hidden cursor-pointer transition-all active:scale-[0.97]"
                          style={{ background: theme.bgCard, borderColor: theme.border }}
                          onClick={() => onOpenNote(note)}
                        >
                          <button
                            onClick={(e) => { e.stopPropagation(); setMenuNote(menuNote === note.id ? null : note.id); }}
                            className="absolute top-2 right-9 z-10 flex items-center justify-center w-6 h-6 rounded-full bg-black/40 backdrop-blur-sm"
                          >
                            <MoreVertical className="w-3.5 h-3.5 text-white/80" />
                          </button>
                        {/* Cover art or gradient header */}
                        <div className="h-20 relative overflow-hidden">
                          {note.cover_art_url ? (
                            <img src={note.cover_art_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full" style={{ background: `linear-gradient(135deg, ${theme.accentSoft}, ${theme.bgElevated})` }} />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                          <div className="absolute top-2 right-2 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full" style={{ background: status.dot }} />
                          </div>
                          {note.audio_url && (
                            <div className="absolute top-2 left-2 flex items-center justify-center w-6 h-6 rounded-full bg-black/40 backdrop-blur-sm">
                              <Music className="w-3 h-3 text-white/80" />
                            </div>
                          )}
                        </div>
                        {/* Content */}
                        <div className="p-3">
                          <p className="text-sm font-bold truncate mb-1">{note.title}</p>
                          {preview ? (
                            <p className="text-[11px] leading-relaxed line-clamp-3 font-mono whitespace-pre-line" style={{ color: theme.textFaint }}>
                              {preview}
                            </p>
                          ) : (
                            <p className="text-[11px] italic" style={{ color: theme.textFaint }}>Empty sheet...</p>
                          )}
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: `${status.color}20`, color: status.color }}>
                              {status.label}
                            </span>
                            {note.bpm !== 90 && (
                              <span className="text-[10px]" style={{ color: theme.textFaint }}>{note.bpm} BPM</span>
                            )}
                          </div>
                          {folder && (
                            <div className="flex items-center gap-1 mt-1.5">
                              <Disc3 className="w-2.5 h-2.5" style={{ color: theme.textFaint }} />
                              <span className="text-[10px] truncate" style={{ color: theme.textFaint }}>{folder.title}</span>
                            </div>
                          )}
                        </div>
                        {/* Menu */}
                        {menuNote === note.id && (
                          <div className="absolute top-10 right-2 z-20 rounded-xl overflow-hidden border shadow-2xl animate-fade-in" style={{ background: theme.bgElevated, borderColor: theme.border }}>
                            <button
                              onClick={(e) => { e.stopPropagation(); setMenuNote(null); setMoveNote(note); }}
                              className="flex items-center gap-2 px-3 py-2 text-xs hover:bg-white/5 w-full"
                              style={{ color: theme.text }}
                            >
                              <FolderInput className="w-3.5 h-3.5" /> Move to Folder
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleDeleteNote(note.id); }}
                              className="flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 w-full"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* FAB */}
      <div className="fixed bottom-6 right-6 z-30 flex flex-col items-end gap-2">
        {fabOpen && (
          <>
            <button
              onClick={() => { setFabOpen(false); onNewAlbum(); }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium shadow-lg animate-slide-up border"
              style={{ background: theme.bgElevated, color: theme.text, borderColor: theme.border }}
            >
              <Disc3 className="w-4 h-4" style={{ color: theme.accentText }} />
              New Album
            </button>
            <button
              onClick={() => { setFabOpen(false); onNewNote(); }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium shadow-lg animate-slide-up border"
              style={{ background: theme.bgElevated, color: theme.text, borderColor: theme.border }}
            >
              <FileText className="w-4 h-4" style={{ color: theme.accentText }} />
              New Note
            </button>
          </>
        )}
        <button
          onClick={() => setFabOpen(!fabOpen)}
          className="flex items-center justify-center w-14 h-14 rounded-full shadow-2xl transition-transform active:scale-90"
          style={{ background: theme.accent, color: theme.isDark ? '#000' : '#fff' }}
        >
          <Plus className={`w-6 h-6 transition-transform duration-300 ${fabOpen ? 'rotate-45' : ''}`} />
        </button>
      </div>

      {/* Move to Folder picker */}
      {moveNote && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in" onClick={() => setMoveNote(null)}>
          <div
            className="w-full max-w-sm mx-4 rounded-2xl overflow-hidden border shadow-2xl animate-slide-up max-h-[80vh] flex flex-col"
            style={{ background: theme.bgElevated, borderColor: theme.border }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 flex-shrink-0" style={{ borderBottom: `1px solid ${theme.border}` }}>
              <h2 className="text-base font-bold">Move "{moveNote.title}"</h2>
              <p className="text-[11px] mt-0.5" style={{ color: theme.textFaint }}>Pick an album folder, or keep it loose</p>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-1.5">
              <button
                onClick={() => handleMoveToAlbum(moveNote.id, null)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left"
                style={{ background: theme.bgCard, borderColor: !moveNote.album_id ? theme.accent : theme.border }}
              >
                <FileText className="w-4 h-4" style={{ color: theme.textMuted }} />
                <span className="text-sm font-medium">No folder (loose note)</span>
              </button>
              {albums.map((album) => (
                <button
                  key={album.id}
                  onClick={() => handleMoveToAlbum(moveNote.id, album.id)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left"
                  style={{ background: theme.bgCard, borderColor: moveNote.album_id === album.id ? theme.accent : theme.border }}
                >
                  <Disc3 className="w-4 h-4" style={{ color: theme.accentText }} />
                  <span className="text-sm font-medium truncate">{album.title}</span>
                </button>
              ))}
              {albums.length === 0 && (
                <p className="text-xs text-center py-4" style={{ color: theme.textFaint }}>
                  No album folders yet. Create one with the + button first.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Guided Tour */}
      {showTour && <GuidedTour theme={theme} onDone={() => setShowTour(false)} />}

      {/* Import Modal */}
      {showImport && (
        <ImportModal
          theme={theme}
          onClose={() => setShowImport(false)}
          onImported={(created) => setNotes((prev) => [...created, ...prev])}
        />
      )}
    </div>
  );
}
