"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import { toast } from "sonner"

import { Skeleton } from "@workspace/ui/components/skeleton"
import type {
  CommentAuthor,
  CommentItem,
  CommentReply,
} from "@workspace/ui/components/templates/comment-box"

import type { CardComment } from "@/lib/kanban/types"

import { addCommentAction, deleteCommentAction } from "../actions"

// Tiptap hanya dimuat di klien dan dalam chunk sendiri.
const CommentBox = dynamic(
  () => import("@workspace/ui/components/templates/comment-box").then((m) => m.CommentBox),
  { ssr: false, loading: () => <Skeleton className="h-64 w-full rounded-2xl" /> }
)

/** Komentar lama hanya punya teks polos: satu paragraf per baris. */
const plainDoc = (body: string) => ({
  type: "doc",
  content: body.split("\n").map((line) => ({
    type: "paragraph",
    ...(line && { content: [{ type: "text", text: line }] }),
  })),
})

/** Foto pegawai lewat /api/foto; tanpa foto, komponen komentar menampilkan huruf awal. */
const withPhoto = (a: CommentAuthor): CommentAuthor => ({
  ...a,
  avatar: `/api/foto/${a.id}`,
})

const toReply = (c: CardComment): CommentReply => ({
  id: String(c.id),
  author: withPhoto({ id: c.authorId, name: c.authorName }),
  createdAt: c.createdAt.toISOString(),
  content: c.content ?? plainDoc(c.body),
})

export function CommentSection({
  cardId,
  comments,
  currentUser,
  users,
}: {
  cardId: number
  comments: CardComment[]
  currentUser: CommentAuthor
  users: CommentAuthor[]
}) {
  // Naik saat hapus gagal: CommentBox dipasang ulang dari daftar server.
  const [version, setVersion] = React.useState(0)
  const initial: CommentItem[] = comments
    .filter((c) => c.parentId === null)
    .map((c) => ({
      ...toReply(c),
      replies: comments.filter((r) => r.parentId === c.id).map(toReply),
    }))

  return (
    <CommentBox
      key={version}
      title="Komentar"
      placeholder="Tulis masukan untuk kartu ini… (@ untuk menyebut orang)"
      currentUser={withPhoto(currentUser)}
      users={users.map(withPhoto)}
      initialComments={initial}
      onPost={async (content, parentId) => {
        // Tiptap membuat attrs tanpa prototype; server action hanya meneruskan objek biasa.
        const doc = JSON.parse(JSON.stringify(content))
        const result = await addCommentAction(cardId, doc, parentId ? Number(parentId) : null)
        if ("error" in result) {
          toast.error(result.error)
          // CommentBox membuang komentar sementaranya bila onPost gagal.
          throw new Error(result.error)
        }
        return String(result.data)
      }}
      onDelete={async (id) => {
        // CommentBox sudah membuang komentarnya dan tidak menunggu hasil: pulihkan bila gagal.
        const restore = (message: string) => {
          toast.error(message)
          setVersion((v) => v + 1)
        }
        try {
          const result = await deleteCommentAction(cardId, Number(id))
          if ("error" in result) restore(result.error)
        } catch {
          restore("Komentar gagal dihapus. Periksa koneksi lalu coba lagi.")
        }
      }}
    />
  )
}
