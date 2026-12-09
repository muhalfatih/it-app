// Query Kanban (server-only).
import { db } from "@workspace/db/client"
import { alias, and, asc, count, desc, eq, inArray, isNull, sql } from "@workspace/db/orm"
import {
  channel,
  contentCard,
  contentCardComment,
  contentCardEvent,
  contentCardMedia,
  contentCardPublication,
  plannerEntry,
  plannerEntryChannel,
  user,
  userRole,
} from "@workspace/db/schema"
import { can } from "@workspace/auth/permissions"
import { ROLES } from "@workspace/db/schema/roles"
import type { ContentStage } from "@workspace/db/schema/stages"

import { hydrate } from "@/lib/planner/queries"
import type { PlannerEntry } from "@/lib/planner/types"

import { effectiveThumbnail, toCardMedia } from "./media"
import type { BoardCard, CardDetail, CardEvent, CardMedia } from "./types"

const mediaCols = {
  id: contentCardMedia.id,
  cardId: contentCardMedia.cardId,
  position: contentCardMedia.position,
  source: contentCardMedia.source,
  mediaKind: contentCardMedia.mediaKind,
  mime: contentCardMedia.mime,
  size: contentCardMedia.size,
  originalName: contentCardMedia.originalName,
  url: contentCardMedia.url,
  provider: contentCardMedia.provider,
  providerRef: contentCardMedia.providerRef,
}

const assigneesOf = (entry: PlannerEntry) => [
  ...new Map(
    entry.assignments.map((a) => [a.userId, { id: a.userId, name: a.userName }])
  ).values(),
]

/** Detail kartu untuk /konten/[id]; null bila tidak ada. */
export async function getCard(id: number): Promise<CardDetail | null> {
  const [row] = await db
    .select({ entry: plannerEntry, card: contentCard })
    .from(contentCard)
    .innerJoin(plannerEntry, eq(plannerEntry.id, contentCard.entryId))
    .where(eq(contentCard.id, id))
  if (!row) return null

  const checker = alias(user, "checker")
  const [[entry], channels, events, comments, mediaRows] = await Promise.all([
    hydrate([row.entry]),
    db
      .select({
        id: channel.id,
        name: channel.name,
        requiresLink: channel.requiresLink,
        url: contentCardPublication.url,
        checkedByName: checker.name,
        checkedAt: contentCardPublication.checkedAt,
      })
      .from(plannerEntryChannel)
      .innerJoin(channel, eq(channel.id, plannerEntryChannel.channelId))
      .leftJoin(
        contentCardPublication,
        and(
          eq(contentCardPublication.cardId, id),
          eq(contentCardPublication.channelId, channel.id)
        )
      )
      .leftJoin(checker, eq(checker.id, contentCardPublication.checkedBy))
      .where(eq(plannerEntryChannel.entryId, row.entry.id))
      .orderBy(asc(channel.name)),
    db
      .select({
        id: contentCardEvent.id,
        kind: contentCardEvent.kind,
        fromStage: contentCardEvent.fromStage,
        toStage: contentCardEvent.toStage,
        channelName: channel.name,
        note: contentCardEvent.note,
        actorName: user.name,
        createdAt: contentCardEvent.createdAt,
      })
      .from(contentCardEvent)
      .innerJoin(user, eq(user.id, contentCardEvent.actorId))
      .leftJoin(channel, eq(channel.id, contentCardEvent.channelId))
      .where(eq(contentCardEvent.cardId, id))
      // Satu transaksi bisa mencatat beberapa event dengan waktu sama; id menjaga urutan.
      .orderBy(desc(contentCardEvent.id)),
    db
      .select({
        id: contentCardComment.id,
        parentId: contentCardComment.parentId,
        authorId: contentCardComment.authorId,
        authorName: user.name,
        body: contentCardComment.body,
        content: contentCardComment.content,
        createdAt: contentCardComment.createdAt,
      })
      .from(contentCardComment)
      .innerJoin(user, eq(user.id, contentCardComment.authorId))
      .where(eq(contentCardComment.cardId, id))
      .orderBy(asc(contentCardComment.id)),
    db
      .select(mediaCols)
      .from(contentCardMedia)
      .where(eq(contentCardMedia.cardId, id))
      .orderBy(asc(contentCardMedia.position), asc(contentCardMedia.id)),
  ])
  const media = mediaRows.map(toCardMedia)

  const stage = row.card.stage as ContentStage
  const typedEvents = events as CardEvent[]
  const lastMove = typedEvents.find((e) => e.kind === "maju" || e.kind === "kembali")
  const { start, end } = { start: row.entry.activityStart, end: row.entry.activityEnd }
  return {
    id: row.card.id,
    entryId: row.entry.id,
    stage,
    name: row.entry.name,
    publishDate: row.entry.publishDate,
    contentType: entry!.contentType,
    assignees: assigneesOf(entry!),
    publishedCount: channels.filter((c) => c.checkedAt !== null).length,
    thumbnailUrl: effectiveThumbnail(media, row.card.thumbnailMediaId),
    media,
    thumbnailMediaId: row.card.thumbnailMediaId,
    caption: row.card.caption,
    script: row.card.script,
    activity: start && end ? { start, end } : null,
    assignments: entry!.assignments.map((a) => ({
      personName: a.userName,
      taskTypeName: a.taskTypeName,
      start: a.start,
      end: a.end,
    })),
    channels: channels.map((c) => ({
      id: c.id,
      name: c.name,
      requiresLink: c.requiresLink,
      publication:
        c.checkedAt === null
          ? null
          : { url: c.url, checkedByName: c.checkedByName ?? "", checkedAt: c.checkedAt },
    })),
    events: typedEvents,
    comments,
    lastReturnNote:
      lastMove?.kind === "kembali" && lastMove.toStage === stage
        ? lastMove.note
        : null,
  }
}

/** Peran yang bisa membuka Manajemen Konten (tanpa peran tidak punya kanban.lihat). */
const KANBAN_ROLES = ROLES.filter((r) => can([r], "kanban.lihat"))

/**
 * Pengguna aktif yang bisa di-mention di komentar kartu (punya kanban.lihat), urut nama.
 * `description` = "@username": tampil di daftar @ dan ikut dicari.
 */
export async function listMentionable(): Promise<
  { id: string; name: string; description?: string }[]
> {
  const rows = await db
    .selectDistinct({ id: user.id, name: user.name, username: user.username })
    .from(user)
    .innerJoin(userRole, eq(userRole.userId, user.id))
    .where(and(inArray(userRole.role, KANBAN_ROLES), isNull(user.disabledAt)))
    .orderBy(asc(user.name))
  return rows.map(({ username, ...u }) => (username ? { ...u, description: `@${username}` } : u))
}

/** Kartu papan; Telah Tayang hanya 30 hari terakhir kecuali allPublished. Urut tanggal tayang, lalu nama. */
export async function listBoard(opts: {
  allPublished: boolean
  /** Filter jenis konten: id, "tanpa", atau null (semua). */
  jenis?: number | "tanpa" | null
}): Promise<BoardCard[]> {
  const jenis = opts.jenis ?? null
  const rows = await db
    .select({ entry: plannerEntry, cardId: contentCard.id, thumbnailMediaId: contentCard.thumbnailMediaId })
    .from(contentCard)
    .innerJoin(plannerEntry, eq(plannerEntry.id, contentCard.entryId))
    .where(
      and(
        opts.allPublished
          ? undefined
          : sql`(${contentCard.stage} <> 'tayang' or ${contentCard.stageChangedAt} >= now() - interval '30 days')`,
        jenis === null
          ? undefined
          : jenis === "tanpa"
            ? isNull(plannerEntry.contentTypeId)
            : eq(plannerEntry.contentTypeId, jenis)
      )
    )
    .orderBy(asc(plannerEntry.publishDate), asc(plannerEntry.name))
  if (rows.length === 0) return []

  const cardIds = rows.map((r) => r.cardId)
  const [entries, published, mediaRows] = await Promise.all([
    hydrate(rows.map((r) => r.entry)),
    db
      .select({ cardId: contentCardPublication.cardId, n: count() })
      .from(contentCardPublication)
      .where(inArray(contentCardPublication.cardId, cardIds))
      .groupBy(contentCardPublication.cardId),
    db
      .select(mediaCols)
      .from(contentCardMedia)
      .where(inArray(contentCardMedia.cardId, cardIds)),
  ])
  const publishedBy = new Map(published.map((p) => [p.cardId, p.n]))
  const mediaBy = new Map<number, CardMedia[]>()
  for (const m of mediaRows) mediaBy.set(m.cardId, [...(mediaBy.get(m.cardId) ?? []), toCardMedia(m)])
  return rows.map((r, i) => {
    const entry = entries[i]!
    return {
      id: r.cardId,
      entryId: entry.id,
      stage: entry.stage,
      name: entry.name,
      publishDate: entry.publishDate,
      contentType: entry.contentType,
      channels: entry.channels,
      assignees: assigneesOf(entry),
      publishedCount: publishedBy.get(r.cardId) ?? 0,
      thumbnailUrl: effectiveThumbnail(mediaBy.get(r.cardId) ?? [], r.thumbnailMediaId),
    }
  })
}

/** Berkas media (source `file`) untuk route pemutaran; null bila tidak ada atau bukan berkas. */
export async function getMediaFile(
  id: number
): Promise<{ key: string; mime: string; originalName: string } | null> {
  const [m] = await db
    .select({
      source: contentCardMedia.source,
      key: contentCardMedia.objectKey,
      mime: contentCardMedia.mime,
      originalName: contentCardMedia.originalName,
    })
    .from(contentCardMedia)
    .where(eq(contentCardMedia.id, id))
  if (!m || m.source !== "file" || !m.key || !m.mime) return null
  return { key: m.key, mime: m.mime, originalName: m.originalName ?? "berkas" }
}
