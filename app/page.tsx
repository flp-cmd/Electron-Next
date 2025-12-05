"use client";

import { useEffect, useMemo, useState } from "react";

type Note = {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
};

type StorageHandle = {
  fs: typeof import("fs");
  path: typeof import("path");
  dir: string;
  file: string;
};

export default function Home() {
  const storage = useMemo<StorageHandle | null>(() => {
    if (typeof window === "undefined") return null;
    const w = window as any;
    if (!w.require) return null;
    try {
      const fs = w.require("fs") as typeof import("fs");
      const path = w.require("path") as typeof import("path");
      const dir = path.join(process.cwd(), "notes-storage");
      const file = path.join(dir, "notes.json");
      return { fs, path, dir, file };
    } catch (err) {
      console.log("Failed to load fs/path:", err);
      return null;
    }
  }, []);

  const [notes, setNotes] = useState<Note[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const loadNotes = async () => {
      if (!storage) {
        setStatus("Execute no Electron para salvar notas localmente.");
        return;
      }
      const { fs, dir, file } = storage;
      try {
        await fs.promises.mkdir(dir, { recursive: true });
        if (!fs.existsSync(file)) {
          await fs.promises.writeFile(file, "[]", "utf-8");
        }
        const raw = await fs.promises.readFile(file, "utf-8");
        const parsed: Note[] = JSON.parse(raw);
        setNotes(parsed);
        setStatus("Notas carregadas do disco.");
      } catch (err) {
        console.log("Failed to load notes:", err);
        setStatus("Não foi possível carregar as notas.");
      } finally {
        setReady(true);
      }
    };

    loadNotes();
  }, [storage]);

  const persist = async (updated: Note[]) => {
    if (!storage) return;
    const { fs, file } = storage;
    await fs.promises.writeFile(
      file,
      JSON.stringify(updated, null, 2),
      "utf-8"
    );
  };

  const handleSave = async () => {
    if (!storage) {
      setStatus("Execute no Electron para salvar notas localmente.");
      return;
    }
    if (!title.trim()) {
      setStatus("O título é obrigatório.");
      return;
    }
    const now = Date.now();
    let updated: Note[];
    if (editingId) {
      updated = notes.map((note) =>
        note.id === editingId
          ? {
              ...note,
              title: title.trim(),
              content: content.trim(),
              updatedAt: now,
            }
          : note
      );
      setStatus("Nota atualizada.");
    } else {
      const newNote: Note = {
        id: crypto.randomUUID(),
        title: title.trim(),
        content: content.trim(),
        updatedAt: now,
      };
      updated = [newNote, ...notes];
      setStatus("Nota criada.");
    }
    setNotes(updated);
    await persist(updated);
    setTitle("");
    setContent("");
    setEditingId(null);
  };

  const handleEdit = (note: Note) => {
    setTitle(note.title);
    setContent(note.content);
    setEditingId(note.id);
    setStatus("Editando nota.");
  };

  const handleDelete = async (id: string) => {
    if (!storage) return;
    const updated = notes.filter((note) => note.id !== id);
    setNotes(updated);
    await persist(updated);
    setStatus("Nota removida.");
    if (editingId === id) {
      setEditingId(null);
      setTitle("");
      setContent("");
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <div className="mx-auto flex max-w-4xl flex-col gap-6 px-6 py-10">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold">Bloco de Notas Local</h1>
          <p className="text-sm text-zinc-600">
            CRUD simples gravando em disco local. Rode no Electron para salvar e
            recarregar as notas automaticamente.
          </p>
          <p className="text-sm font-medium text-zinc-800">{status}</p>
        </header>

        <section className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-zinc-200">
          <div className="flex flex-col gap-4">
            <input
              className="w-full rounded border border-zinc-300 px-3 py-2 text-base focus:border-black focus:outline-none"
              placeholder="Título da nota"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <textarea
              className="min-h-[120px] w-full rounded border border-zinc-300 px-3 py-2 text-base focus:border-black focus:outline-none"
              placeholder="Conteúdo da nota"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
            <div className="flex gap-3">
              <button
                onClick={handleSave}
                className="rounded bg-black px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800"
              >
                {editingId ? "Salvar alterações" : "Criar nota"}
              </button>
              {editingId && (
                <button
                  onClick={() => {
                    setEditingId(null);
                    setTitle("");
                    setContent("");
                    setStatus("Modo de edição cancelado.");
                  }}
                  className="rounded border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-100"
                >
                  Cancelar
                </button>
              )}
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Notas</h2>
            <span className="text-sm text-zinc-500">
              {ready ? `${notes.length} nota(s)` : "Carregando..."}
            </span>
          </div>
          {notes.length === 0 ? (
            <div className="rounded-lg border border-dashed border-zinc-300 p-6 text-center text-zinc-500">
              Nenhuma nota ainda.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {notes.map((note) => (
                <article
                  key={note.id}
                  className="flex flex-col gap-3 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold">{note.title}</h3>
                      <p className="text-xs text-zinc-500">
                        Atualizada em{" "}
                        {new Date(note.updatedAt).toLocaleString("pt-BR")}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(note)}
                        className="rounded border border-zinc-300 px-3 py-1 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-100"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDelete(note.id)}
                        className="rounded bg-red-500 px-3 py-1 text-xs font-semibold text-white transition hover:bg-red-600"
                      >
                        Excluir
                      </button>
                    </div>
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-zinc-700">
                    {note.content || "Sem conteúdo."}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
