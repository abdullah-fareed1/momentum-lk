import React, { useState, useMemo, useEffect } from "react";
import { 
  Plus, 
  Trash2, 
  Search, 
  FileText, 
  Clock, 
  Save, 
  AlertCircle,
  Check,
  ChevronRight,
  ChevronLeft,
  BookOpen
} from "lucide-react";
import { Note } from "../types";

interface NotesViewProps {
  notes: Note[];
  onCreateNote: (noteData: { title: string; content: string }) => Promise<any>;
  onUpdateNote: (id: string, noteData: { title: string; content: string }) => Promise<void>;
  onDeleteNote: (id: string) => Promise<void>;
}

export default function NotesView({
  notes,
  onCreateNote,
  onUpdateNote,
  onDeleteNote
}: NotesViewProps) {
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isMobileEditorOpen, setIsMobileEditorOpen] = useState(false);

  // Filter notes based on search query
  const filteredNotes = useMemo(() => {
    return notes.filter(note => 
      note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.content.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [notes, searchQuery]);

  // Find currently active note
  const activeNote = useMemo(() => {
    return notes.find(note => note.id === selectedNoteId) || null;
  }, [notes, selectedNoteId]);

  // Load active note data into editor fields when selected note changes
  useEffect(() => {
    if (activeNote) {
      setTitle(activeNote.title);
      setContent(activeNote.content);
      setSaveSuccess(false);
    } else {
      setTitle("");
      setContent("");
    }
  }, [activeNote]);

  const handleCreateNew = async () => {
    try {
      setIsSaving(true);
      const newNote = await onCreateNote({
        title: "Untitled Note",
        content: ""
      });
      if (newNote && newNote.id) {
        setSelectedNoteId(newNote.id);
      }
      setIsMobileEditorOpen(true);
    } catch (err) {
      console.error("Failed to create note:", err);
    } finally {
      setIsSaving(false);
    }
  };

  // Auto-select latest note if none is selected and notes exist
  useEffect(() => {
    if (!selectedNoteId && notes.length > 0) {
      setSelectedNoteId(notes[0].id);
    }
  }, [notes, selectedNoteId]);

  const handleSave = async () => {
    if (!selectedNoteId) return;
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      await onUpdateNote(selectedNoteId, {
        title: title.trim() || "Untitled Note",
        content
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    } catch (err) {
      console.error("Error saving note:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this note? This action cannot be undone.")) {
      return;
    }
    try {
      await onDeleteNote(id);
      if (selectedNoteId === id) {
        setSelectedNoteId(null);
        setTitle("");
        setContent("");
        setIsMobileEditorOpen(false);
      }
    } catch (err) {
      console.error("Failed to delete note:", err);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="flex-grow flex h-screen overflow-hidden bg-slate-50/60 dark:bg-slate-950/70 transition-colors duration-200">
      
      {/* List / Selection Panel */}
      <div className={`w-full md:w-80 lg:w-96 border-r border-slate-200/60 dark:border-slate-850 bg-white/50 dark:bg-slate-900/40 flex flex-col h-full shrink-0 ${
        isMobileEditorOpen ? "hidden md:flex" : "flex"
      }`}>
        
        {/* Header Block */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-850 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
                Notes Journal
              </h2>
              <p className="text-xs text-slate-450 dark:text-slate-500 font-medium">
                Scribe thoughts, code outlines, or schedules log notes.
              </p>
            </div>
            <button
              id="btn-create-note"
              onClick={handleCreateNew}
              className="lg:p-2 p-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center"
              title="Compose New Note"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              id="note-search-input"
              type="text"
              placeholder="Search journals & logs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>
        </div>

        {/* Notes list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {filteredNotes.length === 0 ? (
            <div className="py-12 text-center">
              <FileText className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
              <p className="text-xs text-slate-450 dark:text-slate-500 font-medium">
                No draft logs or journals found.
              </p>
            </div>
          ) : (
            filteredNotes.map((note) => {
              const isSelected = note.id === selectedNoteId;
              const excerpt = note.content 
                ? note.content.slice(0, 70) + (note.content.length > 70 ? "..." : "")
                : "No editorial content entered yet.";

              return (
                <div
                  key={note.id}
                  onClick={() => {
                    setSelectedNoteId(note.id);
                    setIsMobileEditorOpen(true);
                  }}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer text-left relative group ${
                    isSelected
                      ? "bg-white dark:bg-slate-900 border-indigo-500/60 shadow-sm"
                      : "bg-transparent hover:bg-white/40 dark:hover:bg-slate-900/30 border-transparent hover:border-slate-100 dark:hover:border-slate-850"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className={`text-sm font-bold truncate flex-1 ${
                      isSelected ? "text-indigo-600 dark:text-indigo-400" : "text-slate-750 dark:text-slate-200"
                    }`}>
                      {note.title || "Untitled Note"}
                    </h4>
                    
                    <button
                      onClick={(e) => handleDelete(note.id, e)}
                      className="md:opacity-0 md:group-hover:opacity-100 duration-150 p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-md shrink-0 cursor-pointer"
                      title="Purge Journal"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-xs text-slate-400 dark:text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                    {excerpt}
                  </p>

                  <div className="flex items-center gap-1.5 mt-3 text-[10px] text-slate-400 font-medium font-mono">
                    <Clock className="w-3 h-3 text-slate-300 dark:text-slate-700" />
                    <span>{formatDate(note.updatedAt)}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Editor Panel */}
      <div className={`flex-1 flex flex-col h-full bg-white dark:bg-slate-900/20 ${
        isMobileEditorOpen ? "flex" : "hidden md:flex"
      }`}>
        {activeNote ? (
          <div className="flex-1 flex flex-col h-full">
            {/* Toolbar Header of Editor */}
            <div className="px-4 md:px-6 py-4 border-b border-slate-100 dark:border-slate-850/60 flex items-center justify-between bg-white/40 dark:bg-slate-950/20">
              <div className="flex items-center gap-2">
                {/* Mobile Back Button */}
                <button
                  onClick={() => setIsMobileEditorOpen(false)}
                  className="md:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  title="Back to List"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>

                <div className="flex items-center gap-2 font-mono text-[10px] text-slate-400">
                  <Clock className="w-3.5 h-3.5 hidden sm:inline" />
                  <span>Last saved: {formatDate(activeNote.updatedAt)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {saveSuccess && (
                  <span className="flex items-center gap-1 text-emerald-500 dark:text-emerald-400 font-semibold text-xs font-mono animate-fade-in">
                    <Check className="w-3.5 h-3.5" /> Saved
                  </span>
                )}
                
                <button
                  id="btn-save-note"
                  onClick={handleSave}
                  disabled={isSaving}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer animate-none"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{isSaving ? "Saving..." : "Save Changes"}</span>
                  <span className="sm:hidden">{isSaving ? "..." : "Save"}</span>
                </button>
              </div>
            </div>

            {/* Editing Box */}
            <div className="flex-1 p-6 md:p-8 flex flex-col gap-5 overflow-y-auto">
              {/* Title Input */}
              <input
                id="note-title-input"
                type="text"
                placeholder="Title your note..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={handleSave} // Solid auto-save on blur
                className="w-full text-2xl font-bold bg-transparent text-slate-905 dark:text-white border-none focus:outline-none placeholder:text-slate-300 dark:placeholder:text-slate-700 font-heading"
              />

              {/* Note Content Textarea */}
              <textarea
                id="note-content-input"
                placeholder="Begin scribing notes, tasks reminders, codes, details..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onBlur={handleSave} // Solid auto-save on blur
                className="w-full flex-grow bg-transparent text-slate-700 dark:text-slate-300 border-none focus:outline-none placeholder:text-slate-300 dark:placeholder:text-slate-700 leading-relaxed font-sans resize-none text-[15px]"
              />
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50/20 dark:bg-transparent">
            <div className="w-16 h-16 rounded-3xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4 shadow-sm border border-indigo-100/40 dark:border-indigo-900/20">
              <BookOpen className="w-8 h-8 animate-pulse" />
            </div>
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 font-heading">
              Select or Compile a Note Journal
            </h3>
            <p className="text-xs text-slate-450 dark:text-slate-500 max-w-sm leading-normal mt-1.5">
              Draft notes, save operational checklists, and coordinate details with automatic revisions backup.
            </p>
            <button
              id="draft-first-note-btn"
              onClick={handleCreateNew}
              className="mt-5 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Create First Note
            </button>
          </div>
        )}
      </div>

    </div>
  );
}

