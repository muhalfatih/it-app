"use client"

import {
  ScriptEditor,
  ScriptViewer,
} from "@workspace/ui/components/domain/script-editor"
import type { Note } from "@workspace/ui/components/templates/note-page"

import { SCRIPT_TEMPLATES } from "@/lib/kanban/script-templates"

const TEMPLATES = SCRIPT_TEMPLATES.map((t) => ({ label: t.label, note: t.note as Note }))

export function EditorDemo() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <ScriptEditor initial={null} templates={TEMPLATES} onChange={() => {}} />
      <ScriptViewer note={TEMPLATES[0]!.note} />
    </div>
  )
}
