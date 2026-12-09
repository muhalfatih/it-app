import type { ContentScript } from "@workspace/db/schema"
import type { CardEventKind, ContentStage } from "@workspace/db/schema/stages"

import type { IsoDate } from "@/lib/planner/types"

export type BoardCard = {
  id: number
  entryId: number
  stage: ContentStage
  name: string
  publishDate: IsoDate
  contentType: { id: number; name: string } | null
  channels: { id: number; name: string }[]
  /** Unik per orang, urut kemunculan penugasan. */
  assignees: { id: string; name: string }[]
  publishedCount: number
  thumbnailUrl: string | null
}

export type CardChannel = {
  id: number
  name: string
  requiresLink: boolean
  publication: { url: string | null; checkedByName: string; checkedAt: Date } | null
}

export type CardEvent = {
  id: number
  kind: CardEventKind
  fromStage: ContentStage | null
  toStage: ContentStage | null
  channelName: string | null
  note: string | null
  actorName: string
  createdAt: Date
}

export type CardDetail = Omit<BoardCard, "channels"> & {
  caption: string | null
  script: ContentScript | null
  activity: { start: IsoDate; end: IsoDate } | null
  assignments: { personName: string; taskTypeName: string; start: IsoDate; end: IsoDate }[]
  channels: CardChannel[]
  /** Terbaru dulu. */
  events: CardEvent[]
  /** Terlama dulu. */
  comments: CardComment[]
  /** Catatan pengembalian terakhir, selama kartu belum dimajukan lagi. */
  lastReturnNote: string | null
  /** Urut `position`. */
  media: CardMedia[]
  /** Thumbnail pilihan; null = bawaan. */
  thumbnailMediaId: number | null
}

export type CardComment = {
  id: number
  /** Komentar teratas yang dibalas; null = komentar teratas. */
  parentId: number | null
  authorId: string
  authorName: string
  body: string
  /** Dokumen Tiptap; null = komentar lama (pakai body). */
  content: Record<string, unknown> | null
  createdAt: Date
}

export type EmbedProvider = "youtube" | "drive" | "tautan"

export type CardMedia = { id: number; position: number } & (
  | { source: "file"; mediaKind: "image" | "video"; mime: string; size: number; originalName: string }
  | { source: "embed"; url: string; provider: EmbedProvider; ref: string | null }
)
