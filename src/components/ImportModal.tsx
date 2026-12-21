import { useState, useRef } from 'react';
import { X, Upload, ClipboardPaste, FileText, CheckCircle2, Loader2 } from 'lucide-react';
import { supabase, type Note } from '@/lib/supabase';
import type { StudioTheme } from '@/lib/themes';

interface ImportModalProps {
  theme: StudioTheme;
  onClose: () => void;
  onImported: (notes: Note[]) => void;
}

export function ImportModal({ theme, onClose, onImported }: ImportModalProps) {
  const [tab, setTab] = useState<'paste' | 'files'>('paste');
  const [pasted, setPasted] = useState('');
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Note[] | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const importRows = async (rows: { title: string; lyrics: string }[]) => {
    setBusy(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('notes')
      .insert(rows)
      .select();
    setBusy(false);
    if (err) { setError('Could not save the notes. Please try again.'); return; }
    const created = (data ?? []) as Note[];
    setDone(created);
    onImported(created);
  };

  const handlePasteImport = () => {
    const text = pasted.trim();
    if (!text) return;
    const rows: { title: string; lyrics: string }[] = [];
    if (title.trim()) {
      rows.push({ title: title.trim(), lyrics: text });
    } else {
      // No title given: split on "Title:" style headers or blank-line blocks
      const blocks = text.split(/\n{2,}/).filter((b) => b.trim());
      if (blocks.length > 1 && blocks[0].trim().length < 60 && !blocks[0].includes('\n')) {
        rows.push({ title: blocks[0].trim(), lyrics: blocks.slice(1).join('\n\n') });
      } else {
        rows.push({ title: 'Imported Note', lyrics: text });
      }
    }
    importRows(rows);
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const rows: { title: string; lyrics: string }[] = [];
      for (const file of Array.from(files)) {
        const text = await file.text();
        if (!text.trim()) continue;
        const base = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        rows.push({ title: base || 'Imported Note', lyrics: text });
      }
      if (rows.length === 0) { setError('Those files were empty.'); setBusy(false); return; }
      await importRows(rows);
    } catch {
      setBusy(false);
      setError('Could not read those files. Plain text (.txt, .md) works best.');
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div
        className="w-full max-w-sm mx-4 rounded-2xl overflow-hidden border shadow-2xl animate-slide-up"
        style={{ background: theme.bgElevated, borderColor: theme.border }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: `1px solid ${theme.border}` }}>
          <h2 className="text-base font-bold">Import Notes</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg" style={{ color: theme.textFaint }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        {done ? (
          <div className="p-5 text-center">
            <CheckCircle2 className="w-10 h-10 mx-auto mb-3 text-emerald-400" />
            <p className="text-sm font-bold mb-1">Imported {done.length} note{done.length === 1 ? '' : 's'}</p>
            <p className="text-xs mb-4" style={{ color: theme.textFaint }}>They're now in your notes list.</p>
            <button
              onClick={onClose}
              className="w-full py-2.5 rounded-xl text-sm font-bold"
              style={{ background: theme.accent, color: theme.isDark ? '#000' : '#fff' }}
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="flex gap-2 px-5 pt-4">
              {([
                { id: 'paste' as const, label: 'Paste Text', icon: <ClipboardPaste className="w-3.5 h-3.5" /> },
                { id: 'files' as const, label: 'Choose Files', icon: <Upload className="w-3.5 h-3.5" /> },
              ]).map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium"
                  style={tab === t.id
                    ? { background: theme.accentSoft, color: theme.accentText, border: `1px solid ${theme.accent}40` }
                    : { background: theme.bgCard, color: theme.textMuted, border: `1px solid ${theme.border}` }}
                >
                  {t.icon} {t.label}
                </button>
              ))}
            </div>

            <div className="p-5 space-y-3">
              {tab === 'paste' ? (
                <>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Note title (optional)"
                    className="w-full px-3 py-2.5 text-sm rounded-xl focus:outline-none"
                    style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, color: theme.text }}
                  />
                  <textarea
                    value={pasted}
                    onChange={(e) => setPasted(e.target.value)}
                    rows={7}
                    placeholder={'Paste your lyrics here...\n\nLeave the title blank and separate blocks with a blank line to import several notes at once.'}
                    className="w-full px-3 py-2.5 text-sm rounded-xl focus:outline-none resize-none font-mono"
                    style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, color: theme.text }}
                  />
                  <button
                    onClick={handlePasteImport}
                    disabled={busy || !pasted.trim()}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold disabled:opacity-40 transition-colors"
                    style={{ background: theme.accent, color: theme.isDark ? '#000' : '#fff' }}
                  >
                    {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                    Import Note
                  </button>
                </>
              ) : (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.md,.text,text/plain,text/markdown"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFiles(e.target.files)}
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={busy}
                    className="w-full flex flex-col items-center gap-2 py-10 rounded-xl border-2 border-dashed transition-colors"
                    style={{ borderColor: theme.border, color: theme.textMuted }}
                  >
                    {busy ? <Loader2 className="w-6 h-6 animate-spin" /> : <Upload className="w-6 h-6" />}
                    <span className="text-sm font-medium">
                      {busy ? 'Importing...' : 'Tap to pick .txt or .md files'}
                    </span>
                    <span className="text-[11px]" style={{ color: theme.textFaint }}>
                      Each file becomes one note, named after the file. You can pick many at once.
                    </span>
                  </button>
                </>
              )}
              {error && <p className="text-xs text-red-400">{error}</p>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
