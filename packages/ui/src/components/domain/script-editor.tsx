"use client"

import * as React from "react"
import { Placeholder } from "@tiptap/extension-placeholder"
import { Selection } from "@tiptap/pm/state"
import { useEditor } from "@tiptap/react"

import { BlockEditor } from "@workspace/ui/components/block-editor/block-editor"
import {
  SlashCommand,
  getSlashCommandSuggestion,
} from "@workspace/ui/components/block-editor/extensions"
import type { Note } from "@workspace/ui/components/templates/note-page"
import { Title } from "@workspace/ui/components/templates/note-page/title"
import {
  NOTE_EXTENSIONS,
  SLASH_ITEMS,
} from "@workspace/ui/components/templates/note-page/utils"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"

import "@workspace/ui/components/block-editor/style.css"
import "@workspace/ui/components/extensions/toggle/style.css"

export type ScriptTemplate = { label: string; note: Note }

const EMPTY: Note = { title: "", content: { type: "doc" } }
const BLANK = "kosong"

/**
 * Judul + isi naskah tanpa bingkai (wadahnya FramePanel di halaman). Blok sama dengan
 * NotePage: NOTE_EXTENSIONS dan SLASH_ITEMS. Hanya membaca `note` saat dipasang.
 */
function ScriptBody({
  note,
  onChange,
}: {
  note: Note
  onChange: (note: Note) => void
}) {
  const titleInput = React.useRef<HTMLTextAreaElement>(null)
  const latestTitle = React.useRef(note.title)
  const [title, setTitle] = React.useState(note.title)

  const editor = useEditor({
    content: note.content,
    editorProps: {
      attributes: { "aria-label": "Isi naskah" },
      // Panah atas di awal isi pindah ke judul, seperti NotePage.
      handleKeyDown: (view, event) => {
        const { selection } = view.state
        if (
          event.key === "ArrowUp" &&
          selection.empty &&
          selection.from === Selection.atStart(view.state.doc).from
        ) {
          const input = titleInput.current
          input?.focus()
          input?.setSelectionRange(input.value.length, input.value.length)
          return true
        }
        return false
      },
    },
    extensions: [
      ...NOTE_EXTENSIONS,
      Placeholder.configure({ placeholder: "Ketik / untuk perintah…" }),
      SlashCommand.configure({ suggestion: getSlashCommandSuggestion(SLASH_ITEMS) }),
    ],
    immediatelyRender: false,
    onUpdate: ({ editor: e }) => onChange({ title: latestTitle.current, content: e.getJSON() }),
    shouldRerenderOnTransaction: false,
  })

  function changeTitle(value: string) {
    latestTitle.current = value
    setTitle(value)
    if (editor && !editor.isDestroyed) onChange({ title: value, content: editor.getJSON() })
  }

  return (
    <div className="flex flex-col gap-4">
      <Title
        ref={titleInput}
        value={title}
        placeholder="Tanpa judul"
        onChange={changeTitle}
        onEnter={() => editor?.commands.focus("start")}
        onExit={() => editor?.commands.focus("start")}
      />
      <BlockEditor className="min-h-64" editor={editor} />
    </div>
  )
}

/**
 * Editor Naskah & Brief. Selama dokumen belum pernah disimpan dan belum diketik,
 * pilihan template tampil di atas editor; memilih template mengganti isi editor
 * (belum menyimpan) lewat onChange.
 */
export function ScriptEditor({
  initial,
  templates,
  onChange,
}: {
  initial: Note | null
  templates: ScriptTemplate[]
  onChange: (note: Note) => void
}) {
  const labelId = React.useId()
  const [picked, setPicked] = React.useState(BLANK)
  const [typed, setTyped] = React.useState(false)
  const note =
    initial ?? templates.find((t) => t.label === picked)?.note ?? EMPTY

  function pick(value: string[]) {
    const next = value[0]
    if (!next || next === picked) return
    setPicked(next)
    onChange(templates.find((t) => t.label === next)?.note ?? EMPTY)
  }

  return (
    <div className="flex flex-col gap-6">
      {!initial && !typed && (
        <div className="flex flex-wrap items-center gap-2">
          <span id={labelId} className="text-sm text-muted-foreground">
            Mulai dari
          </span>
          <ToggleGroup
            aria-labelledby={labelId}
            value={[picked]}
            onValueChange={pick}
            variant="outline"
            size="sm"
          >
            {templates.map((t) => (
              <ToggleGroupItem key={t.label} value={t.label}>
                {t.label}
              </ToggleGroupItem>
            ))}
            <ToggleGroupItem value={BLANK}>Kosong</ToggleGroupItem>
          </ToggleGroup>
        </div>
      )}
      <React.Suspense fallback={null}>
        <ScriptBody
          // key: ganti template = pasang ulang editor; initial hanya dibaca saat dipasang
          key={picked}
          note={note}
          onChange={(n) => {
            setTyped(true)
            onChange(n)
          }}
        />
      </React.Suspense>
    </div>
  )
}

function ScriptViewerInner({ note }: { note: Note }) {
  const editor = useEditor({
    content: note.content,
    editable: false,
    extensions: NOTE_EXTENSIONS,
    immediatelyRender: false,
  })
  return (
    <article className="flex flex-col gap-3">
      {note.title && (
        <h2 className="text-lg font-semibold text-balance break-words">{note.title}</h2>
      )}
      <BlockEditor editor={editor} />
    </article>
  )
}

/** Naskah baca-saja (sejak tahap Review). */
export function ScriptViewer({ note }: { note: Note }) {
  return (
    <React.Suspense fallback={null}>
      <ScriptViewerInner note={note} />
    </React.Suspense>
  )
}
