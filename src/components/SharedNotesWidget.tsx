import React, {useState} from 'react';
import {Check, ChevronDown, ChevronUp, MessageSquare, Send, Trash2} from 'lucide-react';
import {ProfileConfig, ProfileRole, SharedNote} from '../types';
import {EmptyMonochromeArt} from './chrome/EmptyMonochromeArt';

interface SharedNotesWidgetProps {
  activeRole: ProfileRole;
  profiles: Record<ProfileRole, ProfileConfig>;
  notes: SharedNote[];
  onAddNote: (authorRole: ProfileRole, content: string) => void;
  onMarkRead: (noteId: string, role: ProfileRole) => void;
  onMarkAllRead: (role: ProfileRole) => void;
  onDeleteNote?: (noteId: string) => void;
  variant?: 'panel' | 'dock';
}

export const SharedNotesWidget: React.FC<SharedNotesWidgetProps> = ({
  activeRole,
  profiles,
  notes,
  onAddNote,
  onMarkRead,
  onMarkAllRead,
  onDeleteNote,
  variant = 'panel',
}) => {
  const [draft, setDraft] = useState('');
  const [dockExpanded, setDockExpanded] = useState(true);

  const unreadCount = notes.filter((n) => !n.readBy.includes(activeRole)).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onAddNote(activeRole, draft);
    setDraft('');
  };

  if (variant === 'dock') {
    return (
      <div
        dir="ltr"
        className="style-water-caustics no-print fixed bottom-16 right-3 z-35 w-[275px] sm:w-[300px] glass-panel overflow-hidden rounded-[20px]"
      >
        <div className="flex h-10 items-center justify-between px-3.5 text-slate-800">
          <button
            type="button"
            onClick={() => setDockExpanded((v) => !v)}
            className="flex flex-1 items-center justify-between gap-2 text-left focus:outline-none"
          >
            <span className="flex items-center gap-1.5 text-xs font-extrabold">
              <MessageSquare className="h-3.5 w-3.5 text-red-600" />
              <span>Notes ({notes.length})</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </span>
            {dockExpanded ? (
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-600" />
            ) : (
              <ChevronUp className="h-4 w-4 shrink-0 text-slate-600" />
            )}
          </button>
        </div>

        {dockExpanded && (
          <div className="p-2.5 pt-1 space-y-2">
            <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Notes..."
                className="glass-input flex-1 min-w-0 rounded-[20px] px-3 py-1.5 text-xs font-semibold text-slate-800 placeholder-slate-500 outline-none"
              />
              <button
                type="submit"
                aria-label="Envoyer"
                className="glass-btn-red flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>

            {unreadCount > 0 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onMarkAllRead(activeRole)}
                  className="text-[10px] font-bold text-red-600 hover:text-red-700 underline"
                >
                  Lire
                </button>
              </div>
            )}

            <div className="max-h-36 overflow-y-auto smooth-scroll space-y-2 p-1">
              {notes.length === 0 ? (
                <EmptyMonochromeArt label="Aucun" compact />
              ) : (
                notes.map((note) => {
                  const isNew = !note.readBy.includes(activeRole);
                  const authorLabel = profiles[note.authorRole]?.name ?? note.authorName;
                  return (
                    <div
                      key={note.id}
                      onClick={() => {
                        if (isNew) onMarkRead(note.id, activeRole);
                      }}
                      className={`rounded-[20px] p-2.5 transition-all cursor-pointer ${
                        isNew ? 'neu-inset text-slate-800' : 'glass-card text-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <span className="font-extrabold text-red-600">
                          {authorLabel}
                          {isNew && (
                            <span className="ml-1.5 rounded-full bg-red-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                              Nouveau
                            </span>
                          )}
                        </span>
                        <span className="text-slate-500 tabular-nums" dir="ltr">
                          {note.createdAtLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-semibold leading-snug break-words text-slate-800">
                        {note.content}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <section
      dir="ltr"
      className="style-water-caustics glass-card overflow-hidden rounded-[20px]"
    >
      <div className="flex items-center justify-between px-4 pt-4 pb-2 text-slate-800">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4.5 w-4.5 text-red-600" />
          <h3 className="text-xs sm:text-sm font-extrabold text-slate-800">
            Notes ({notes.length})
          </h3>
          {unreadCount > 0 && (
            <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-extrabold text-white tabular-nums shadow">
              {unreadCount}
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => onMarkAllRead(activeRole)}
            className="text-[11px] font-bold text-red-600 hover:text-red-700 underline"
          >
            Lire
          </button>
        )}
      </div>

      <div className="p-4 pt-2 space-y-3">
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Notes..."
            className="glass-input flex-1 min-w-0 rounded-[20px] px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 placeholder-slate-500 outline-none min-h-[44px]"
          />
          <button
            type="submit"
            className="glass-btn-red inline-flex items-center gap-1.5 rounded-[20px] px-4 py-2.5 text-xs sm:text-sm font-extrabold active:scale-95 min-h-[44px] shrink-0"
          >
            <Send className="h-4 w-4" />
            <span>Envoyer</span>
          </button>
        </form>

        <div className="style-topo-divider max-h-52 overflow-y-auto smooth-scroll space-y-2.5 p-1 pt-4">
          {notes.length === 0 ? (
            <EmptyMonochromeArt label="Aucun" compact />
          ) : (
            notes.map((note) => {
              const isNew = !note.readBy.includes(activeRole);
              const authorLabel = profiles[note.authorRole]?.name ?? note.authorName;
              return (
                <div
                  key={note.id}
                  className={`flex items-start justify-between gap-2 rounded-[20px] p-3 transition-all ${
                    isNew ? 'neu-inset text-slate-800' : 'glass-card text-slate-800'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-extrabold text-red-600">{authorLabel}</span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-500 tabular-nums" dir="ltr">
                        {note.createdAtLabel}
                      </span>
                      {isNew && (
                        <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                          Nouveau
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs sm:text-sm font-semibold leading-relaxed break-words text-slate-800">
                      {note.content}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isNew && (
                      <button
                        type="button"
                        onClick={() => onMarkRead(note.id, activeRole)}
                        title="Lire"
                        className="glass-btn flex h-8 w-8 items-center justify-center rounded-full text-emerald-700"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    )}
                    {onDeleteNote && activeRole === 'developer' && (
                      <button
                        type="button"
                        onClick={() => onDeleteNote(note.id)}
                        title="Supprimer"
                        className="glass-btn flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
};
