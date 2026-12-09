"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import { toast } from "sonner"

import type { ContentScript } from "@workspace/db/schema"
import { Button } from "@workspace/ui/components/button"
import { FieldError } from "@workspace/ui/components/field"
import { Skeleton } from "@workspace/ui/components/skeleton"
import type { Note } from "@workspace/ui/components/templates/note-page"

import { SCRIPT_TEMPLATES } from "@/lib/kanban/script-templates"

import { saveScriptAction } from "../actions"

// Tiptap hanya dimuat di klien dan dalam chunk sendiri.
const loading = () => <Skeleton className="h-80 w-full rounded-xl" />
const ScriptEditor = dynamic(
  () => import("@workspace/ui/components/domain/script-editor").then((m) => m.ScriptEditor),
  { ssr: false, loading }
)
const ScriptViewer = dynamic(
  () => import("@workspace/ui/components/domain/script-editor").then((m) => m.ScriptViewer),
  { ssr: false, loading }
)

// ContentScript.content = JSONContent yang disimpan apa adanya (divalidasi scriptSchema).
const asNote = (s: ContentScript | null) => s as Note | null
const TEMPLATES = SCRIPT_TEMPLATES.map((t) => ({ label: t.label, note: asNote(t.note)! }))

export function ScriptSection({
  cardId,
  script,
  editable,
}: {
  cardId: number
  script: ContentScript | null
  editable: boolean
}) {
  const note = React.useRef<Note | null>(null)
  const [dirty, setDirty] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [pending, startTransition] = React.useTransition()

  if (!editable) return <ScriptViewer note={asNote(script)!} />

  function save() {
    const value = note.current
    if (!value) return
    setError(null)
    startTransition(async () => {
      // Tiptap membuat attrs tanpa prototype; server action hanya meneruskan objek biasa.
      const result = await saveScriptAction(cardId, JSON.parse(JSON.stringify(value)))
      if ("error" in result) return setError(result.error)
      // Ketikan selama menyimpan tetap ditandai belum tersimpan.
      if (note.current === value) setDirty(false)
      toast.success("Naskah disimpan")
    })
  }

  return (
    <div className="flex flex-col gap-3">
      <ScriptEditor
        initial={asNote(script)}
        templates={TEMPLATES}
        onChange={(n) => {
          note.current = n
          setDirty(true)
        }}
      />
      {error && <FieldError>{error}</FieldError>}
      <Button type="button" className="self-end" disabled={pending || !dirty} onClick={save}>
        Simpan naskah
      </Button>
    </div>
  )
}
