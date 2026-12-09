// Template awal Naskah & Brief (dokumen Tiptap). Memilih template hanya mengisi editor.
import type { ContentScript } from "@workspace/db/schema"

const text = (t: string) => ({ type: "text", text: t })
const h2 = (t: string) => ({ type: "heading", attrs: { level: 2 }, content: [text(t)] })
const p = (t: string) => ({ type: "paragraph", content: [text(t)] })
const bullets = (...items: string[]) => ({
  type: "bulletList",
  content: items.map((t) => ({ type: "listItem", content: [p(t)] })),
})
const tasks = (...items: string[]) => ({
  type: "taskList",
  content: items.map((t) => ({
    type: "taskItem",
    attrs: { checked: false },
    content: [p(t)],
  })),
})

// TrailingNode StarterKit menambah paragraf kosong di akhir dokumen; tanpa ini editor
// langsung memicu onChange saat dimuat dan template dianggap sudah diketik.
const END = { type: "paragraph" }

export const SCRIPT_TEMPLATES: { label: string; note: ContentScript }[] = [
  {
    label: "Script footage",
    note: {
      title: "Script footage",
      content: {
        type: "doc",
        content: [
          h2("00:00–00:05 · Opening"),
          bullets("Visual:", "Audio:", "Teks layar:"),
          h2("00:05–00:20 · Isi"),
          bullets("Visual:", "Audio:", "Teks layar:"),
          END,
        ],
      },
    },
  },
  {
    label: "Brief testimoni",
    note: {
      title: "Brief testimoni",
      content: {
        type: "doc",
        content: [
          h2("Tujuan"),
          p("Apa yang ingin ditunjukkan testimoni ini?"),
          h2("Narasumber"),
          bullets("Nama:", "Peran:"),
          h2("Pertanyaan"),
          tasks("Pertanyaan 1", "Pertanyaan 2", "Pertanyaan 3"),
          h2("Pesan kunci"),
          bullets("Pesan 1"),
          h2("Catatan teknis"),
          bullets("Lokasi:", "Durasi:", "Kebutuhan alat:"),
          END,
        ],
      },
    },
  },
]
