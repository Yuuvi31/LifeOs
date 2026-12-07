"use client";

import React, { useEffect, useState, useRef } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import Typography from "@tiptap/extension-typography";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import { ImagePlus, CheckSquare, Code, Sparkles, Copy } from "lucide-react";
import { ContextMenu, type ContextMenuItem } from "@/components/ContextMenu";
import { compressImageToDataUrl } from "@/lib/imageUpload";
import type { Note } from "@/lib/types";

interface TiptapEditorProps {
  content: string;
  onChange: (html: string) => void;
  allNotes: Note[];
  onNavigateNote?: (noteId: string) => void;
}

const SLASH_COMMANDS = [
  { label: "/h1", desc: "Heading 1", action: (ed: ReturnType<typeof useEditor>) => ed?.chain().focus().toggleHeading({ level: 1 }).run() },
  { label: "/h2", desc: "Heading 2", action: (ed: ReturnType<typeof useEditor>) => ed?.chain().focus().toggleHeading({ level: 2 }).run() },
  { label: "/bullet", desc: "Bullet List", action: (ed: ReturnType<typeof useEditor>) => ed?.chain().focus().toggleBulletList().run() },
  { label: "/todo", desc: "Task List", action: (ed: ReturnType<typeof useEditor>) => ed?.chain().focus().toggleTaskList().run() },
  { label: "/code", desc: "Code Block", action: (ed: ReturnType<typeof useEditor>) => ed?.chain().focus().toggleCodeBlock().run() },
  { label: "/quote", desc: "Blockquote", action: (ed: ReturnType<typeof useEditor>) => ed?.chain().focus().toggleBlockquote().run() },
  { label: "/callout", desc: "Highlight Callout", action: (ed: ReturnType<typeof useEditor>) => ed?.chain().focus().toggleHighlight().run() },
  { label: "/divider", desc: "Horizontal Divider", action: (ed: ReturnType<typeof useEditor>) => ed?.chain().focus().setHorizontalRule().run() },
];

export function TiptapEditor({ content, onChange, allNotes }: TiptapEditorProps) {
  const [slashOpen, setSlashOpen] = useState(false);
  const [wikiOpen, setWikiOpen] = useState(false);
  const [wikiQuery, setWikiQuery] = useState("");
  const [ctxMenu, setCtxMenu] = useState<{ open: boolean; x: number; y: number }>({ open: false, x: 0, y: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: "Type '/' for commands, '[[' to link notes, or 'Question :: Answer' for flashcards..." }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Typography,
      Highlight,
      Image.configure({
        HTMLAttributes: {
          class: "rounded-md border border-[var(--border-hairline)] my-3 max-w-full h-auto",
        },
      }),
    ],
    content,
    editorProps: {
      handleDrop: (_view, event) => {
        const files = event.dataTransfer?.files;
        if (files && files.length > 0 && files[0].type.startsWith("image/")) {
          event.preventDefault();
          compressImageToDataUrl(files[0]).then((src) => {
            editor?.chain().focus().setImage({ src }).run();
          });
          return true;
        }
        return false;
      },
      handlePaste: (_view, event) => {
        const items = event.clipboardData?.items;
        if (!items) return false;
        for (const item of Array.from(items)) {
          if (item.type.startsWith("image/")) {
            const file = item.getAsFile();
            if (file) {
              event.preventDefault();
              compressImageToDataUrl(file).then((src) => {
                editor?.chain().focus().setImage({ src }).run();
              });
              return true;
            }
          }
        }
        return false;
      },
    },
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
      const { from } = ed.state.selection;
      const textBefore = ed.state.doc.textBetween(Math.max(0, from - 30), from, "\n");
      if (textBefore.endsWith("/")) {
        setSlashOpen(true);
        setWikiOpen(false);
      } else if (textBefore.includes("[[")) {
        const idx = textBefore.lastIndexOf("[[");
        const q = textBefore.slice(idx + 2);
        if (!q.includes("]]")) {
          setWikiQuery(q);
          setWikiOpen(true);
          setSlashOpen(false);
          return;
        }
        setWikiOpen(false);
      } else {
        setSlashOpen(false);
        setWikiOpen(false);
      }
    },
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content || "", { emitUpdate: false });
    }
  }, [content, editor]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editor) return;
    const src = await compressImageToDataUrl(file);
    editor.chain().focus().setImage({ src }).run();
    e.target.value = "";
  };

  const insertSlash = (cmd: typeof SLASH_COMMANDS[0]) => {
    if (!editor) return;
    const { from } = editor.state.selection;
    editor.chain().focus().deleteRange({ from: from - 1, to: from }).run();
    cmd.action(editor);
    setSlashOpen(false);
  };

  const insertWikilink = (note: Note) => {
    if (!editor) return;
    const { from } = editor.state.selection;
    const textBefore = editor.state.doc.textBetween(Math.max(0, from - 30), from, "\n");
    const idx = textBefore.lastIndexOf("[[");
    const deleteLen = textBefore.length - idx;
    editor
      .chain()
      .focus()
      .deleteRange({ from: from - deleteLen, to: from })
      .insertContent(`[[${note.title || "Untitled"}]] `)
      .run();
    setWikiOpen(false);
  };

  const menuItems: ContextMenuItem[] = [
    {
      label: "Insert Image",
      icon: <ImagePlus className="w-3.5 h-3.5" />,
      onClick: () => fileInputRef.current?.click(),
    },
    {
      label: "Insert Task List",
      icon: <CheckSquare className="w-3.5 h-3.5" />,
      onClick: () => editor?.chain().focus().toggleTaskList().run(),
    },
    {
      label: "Insert Code Block",
      icon: <Code className="w-3.5 h-3.5" />,
      onClick: () => editor?.chain().focus().toggleCodeBlock().run(),
    },
    {
      label: "Turn into Flashcard ::",
      icon: <Sparkles className="w-3.5 h-3.5" />,
      onClick: () => editor?.chain().focus().insertContent(" :: ").run(),
    },
    {
      label: "Copy as Markdown",
      icon: <Copy className="w-3.5 h-3.5" />,
      onClick: () => {
        const plain = content.replace(/<[^>]+>/g, "\n").replace(/\n+/g, "\n").trim();
        navigator.clipboard.writeText(plain);
      },
    },
  ];

  const flashcardCount = (content.match(/::/g) || []).length;

  return (
    <div
      className="relative"
      onContextMenu={(e) => {
        e.preventDefault();
        setCtxMenu({ open: true, x: e.clientX, y: e.clientY });
      }}
    >
      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />

      {flashcardCount > 0 && (
        <div className="mb-3 inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-hover)] text-[11px] font-mono text-[var(--ink-secondary)]">
          {flashcardCount} active recall {flashcardCount === 1 ? "card" : "cards"} detected (::)
        </div>
      )}

      <EditorContent editor={editor} />

      {slashOpen && (
        <div className="mt-2 w-56 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-md p-1 z-20">
          {SLASH_COMMANDS.map((cmd) => (
            <button
              key={cmd.label}
              type="button"
              onClick={() => insertSlash(cmd)}
              className="w-full flex items-center justify-between px-2.5 py-1.5 text-[12px] rounded hover:bg-[var(--bg-hover)] text-left cursor-pointer"
            >
              <span className="font-mono text-[var(--accent)]">{cmd.label}</span>
              <span className="text-[var(--ink-secondary)]">{cmd.desc}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              if (editor) {
                const { from } = editor.state.selection;
                editor.chain().focus().deleteRange({ from: from - 1, to: from }).run();
              }
              setSlashOpen(false);
              fileInputRef.current?.click();
            }}
            className="w-full flex items-center justify-between px-2.5 py-1.5 text-[12px] rounded hover:bg-[var(--bg-hover)] text-left cursor-pointer"
          >
            <span className="font-mono text-[var(--accent)]">/image</span>
            <span className="text-[var(--ink-secondary)]">Upload Image</span>
          </button>
        </div>
      )}

      {wikiOpen && (
        <div className="mt-2 w-64 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-md p-1 z-20 max-h-48 overflow-y-auto">
          {allNotes
            .filter((n) => (n.title || "Untitled").toLowerCase().includes(wikiQuery.toLowerCase()))
            .slice(0, 6)
            .map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => insertWikilink(n)}
                className="w-full px-2.5 py-1.5 text-[12px] rounded hover:bg-[var(--bg-hover)] text-left truncate cursor-pointer"
              >
                [[{n.title || "Untitled"}]]
              </button>
            ))}
        </div>
      )}

      <ContextMenu
        open={ctxMenu.open}
        x={ctxMenu.x}
        y={ctxMenu.y}
        items={menuItems}
        onClose={() => setCtxMenu((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
