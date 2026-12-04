import type { Metadata } from "next"

import { requirePermission } from "@workspace/auth/session"
import { contentType } from "@workspace/db/schema"
import { SettingList } from "@workspace/ui/components/domain/setting-list"

import { listRows } from "@/lib/setting-crud"

import { addContentType, updateContentType } from "./actions"

export const metadata: Metadata = { title: "Jenis konten · Setting" }

export default async function JenisKontenPage() {
  await requirePermission("setting.kelola")
  const rows = await listRows(contentType)

  return (
    <div className="flex min-w-0 flex-col gap-6 p-4 sm:p-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Jenis konten</h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          Jenis konten media sosial (mis. Testimoni, Prestasi) yang dipilih di
          Planner dan di formulir Pengajuan SDM, lalu dipakai untuk filter dan
          rekap konten.
        </p>
      </div>
      <div className="max-w-2xl">
        <SettingList
          title="Jenis konten"
          itemLabel="jenis konten"
          rows={rows.map((r) => ({ id: r.id, name: r.name, active: r.active }))}
          onAdd={addContentType}
          onUpdate={updateContentType}
        />
      </div>
    </div>
  )
}
