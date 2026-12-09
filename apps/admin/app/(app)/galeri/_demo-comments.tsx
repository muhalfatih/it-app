"use client"

import { CommentBox } from "@workspace/ui/components/templates/comment-box"

const p = (text: string) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
})

const SITI = { id: "siti", name: "Siti Rahma" }
const BUDI = { id: "budi", name: "Budi Santoso" }

export function CommentsDemo() {
  return (
    <CommentBox
      className="max-w-xl"
      currentUser={{ id: "anda", name: "Manajer" }}
      users={[SITI, BUDI]}
      initialComments={[
        {
          id: "1",
          author: SITI,
          createdAt: "2026-12-08T03:00:00Z",
          content: p("Opening-nya bisa lebih pendek, 3 detik cukup."),
          replies: [
            {
              id: "2",
              author: BUDI,
              createdAt: "2026-12-08T04:30:00Z",
              content: p("Siap, saya potong di editing."),
            },
          ],
        },
      ]}
    />
  )
}
