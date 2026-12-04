"use server"

import { withPermission } from "@workspace/auth/session"
import { contentType } from "@workspace/db/schema"

import { addRow, updateRow } from "@/lib/setting-crud"

const PATH = "/setting/jenis-konten"

export const addContentType = withPermission(
  "setting.kelola",
  async (name: string) => addRow(contentType, PATH, name)
)

export const updateContentType = withPermission(
  "setting.kelola",
  async (id: number, patch: { name?: string; active?: boolean }) =>
    updateRow(contentType, PATH, id, patch)
)
