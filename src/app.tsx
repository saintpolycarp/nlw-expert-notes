import { ChangeEvent, FormEvent, useState } from "react";
import logo from "./assets/logo-nlw-expert.svg";
import { NewNoteCard } from "./components/new-note-card";
import { Note, NoteCard } from "./components/note-card";

const STORAGE_KEY = "notes";

interface StoredNote {
  id: string;
  date: string;
  content: string;
}

function isStoredNote(value: unknown): value is StoredNote {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const note = value as Record<string, unknown>;

  return (
    typeof note.id === "string" &&
    typeof note.date === "string" &&
    typeof note.content === "string"
  );
}

function loadNotes(): Note[] {
  try {
    const notesOnStorage = localStorage.getItem(STORAGE_KEY);

    if (!notesOnStorage) {
      return [];
    }

    const parsed: unknown = JSON.parse(notesOnStorage);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter(isStoredNote)
      .map((note) => ({ ...note, date: new Date(note.date) }))
      .filter((note) => !Number.isNaN(note.date.getTime()));
  } catch {
    return [];
  }
}

function saveNotes(notes: Note[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

export function App() {
  const [search, setSearch] = useState("");
  const [notes, setNotes] = useState<Note[]>(loadNotes);

  function onNoteCreated(content: string) {
    const newNote: Note = {
      id: crypto.randomUUID(),
      date: new Date(),
      content,
    };

    const notesArray = [newNote, ...notes];

    setNotes(notesArray);
    saveNotes(notesArray);
  }

  function onNoteDeleted(id: string) {
    const notesArray = notes.filter((note) => note.id !== id);

    setNotes(notesArray);
    saveNotes(notesArray);
  }

  function handleSearch(event: ChangeEvent<HTMLInputElement>) {
    setSearch(event.target.value);
  }

  function handleSearchSubmit(event: FormEvent) {
    event.preventDefault();
  }

  const normalizedSearch = search.trim().toLocaleLowerCase();

  const filteredNotes =
    normalizedSearch !== ""
      ? notes.filter((note) =>
          note.content.toLocaleLowerCase().includes(normalizedSearch)
        )
      : notes;

  return (
    <div className="mx-auto max-w-6xl my-12 space-y-6 px-5">
      <img src={logo} alt="NLW Expert Notes" />
      <form className="w-full" onSubmit={handleSearchSubmit}>
        <input
          type="text"
          placeholder="Busque em suas notas..."
          className="w-full bg-transparent text-3xl font-semibold tracking-tight outline-none placeholder:text-slate-500"
          value={search}
          onChange={handleSearch}
        />
      </form>
      <div className="h-px bg-slate-700" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-[250px]">
        <NewNoteCard onNoteCreated={onNoteCreated} />

        {filteredNotes.map((note) => (
          <NoteCard key={note.id} note={note} onNoteDeleted={onNoteDeleted} />
        ))}
      </div>
    </div>
  );
}
