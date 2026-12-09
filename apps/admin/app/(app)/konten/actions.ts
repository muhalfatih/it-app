"use server"

import { revalidatePath } from "next/cache"

import {
  getCurrentUser,
  withPermission,
  type CurrentUser,
} from "@workspace/auth/session"
import type { ContentStage } from "@workspace/db/schema/stages"

import {
  addEmbed,
  finishUpload,
  removeMedia,
  reorderMedia,
  setThumbnail,
  startUpload,
} from "@/lib/kanban/media-mutations"
import {
  addComment,
  checkChannel,
  deleteComment,
  moveCard,
  saveCaption,
  saveScript,
  uncheckChannel,
} from "@/lib/kanban/mutations"
import { guarded, type CrudResult } from "@/lib/setting-crud"

/** Gerbang kanban.lihat; wewenang rinci diperiksa mutasi terhadap tahap di database. */
const action = <A extends unknown[], T = void>(
  fn: (user: CurrentUser, cardId: number, ...args: A) => Promise<T>
) =>
  withPermission(
    "kanban.lihat",
    async (cardId: number, ...args: A): Promise<CrudResult<T>> => {
      const user = (await getCurrentUser())!
      const result = await guarded("/konten", () => fn(user, cardId, ...args))
      if ("ok" in result) {
        revalidatePath(`/konten/${cardId}`)
        revalidatePath("/planner")
      }
      return result
    }
  )

export const moveCardAction = action(
  (user, cardId, from: ContentStage, to: ContentStage, note?: string) =>
    moveCard(cardId, from, to, user, note)
)

export const saveCaptionAction = action((user, cardId, caption: string) =>
  saveCaption(cardId, caption, user)
)

/** script divalidasi di saveScript (scriptSchema); dari klien bentuknya belum tentu benar. */
export const saveScriptAction = action((user, cardId, script: unknown) =>
  saveScript(cardId, script, user)
)

export const checkChannelAction = action(
  (user, cardId, channelId: number, url: string | null) =>
    checkChannel(cardId, channelId, url, user)
)

export const uncheckChannelAction = action(
  (user, cardId, channelId: number, reason: string) =>
    uncheckChannel(cardId, channelId, reason, user)
)

/** content divalidasi di addComment (commentContentSchema). */
export const addCommentAction = action(
  (user, cardId, content: unknown, parentId: number | null) =>
    addComment(cardId, content, user, parentId)
)

export const deleteCommentAction = action((user, cardId, commentId: number) =>
  deleteComment(cardId, commentId, user)
)

export const startUploadAction = action(
  (user, cardId, file: { name: string; size: number; mime: string }) =>
    startUpload(cardId, file, user)
)

export const finishUploadAction = action(
  (user, cardId, key: string, originalName: string) =>
    finishUpload(cardId, key, originalName, user)
)

export const addEmbedAction = action((user, cardId, url: string) =>
  addEmbed(cardId, url, user)
)

export const reorderMediaAction = action((user, cardId, ids: number[]) =>
  reorderMedia(cardId, ids, user)
)

export const removeMediaAction = action((user, cardId, mediaId: number) =>
  removeMedia(cardId, mediaId, user)
)

export const setThumbnailAction = action(
  (user, cardId, mediaId: number | null) => setThumbnail(cardId, mediaId, user)
)
