import { describe, expect, it } from "vitest"

import { permissionsFor } from "@workspace/auth/permissions"

import {
  allowedMoves,
  canCheck,
  canEditContent,
  canUncheck,
  formatWib,
  isFullyPublished,
  noteSchema,
  publishUrlError,
  reasonSchema,
  scriptSchema,
  commentContentSchema,
  docText,
  mentionIds,
} from "./rules"
import { SCRIPT_TEMPLATES } from "./script-templates"

const M = permissionsFor(["manajer"])
const S = permissionsFor(["sdm_strategi"])
const K = permissionsFor(["sdm_khusus"])
const D = permissionsFor(["direktur"])

describe("allowedMoves", () => {
  it.each([
    ["manajer di ide", M, "ide", 0, { forward: "draft" }],
    ["sdm strategi di ide", S, "ide", 0, { forward: "draft" }],
    ["sdm khusus di ide", K, "ide", 0, {}],
    ["manajer di draft", M, "draft", 0, { forward: "review", back: "ide" }],
    ["sdm strategi di draft", S, "draft", 0, { back: "ide" }],
    ["direktur di review", D, "review", 0, { forward: "disetujui" }],
    ["manajer di review", M, "review", 0, { back: "draft" }],
    [
      "manajer+direktur di review",
      permissionsFor(["manajer", "direktur"]),
      "review",
      0,
      { forward: "disetujui", back: "draft" },
    ],
    ["direktur di disetujui tanpa centang", D, "disetujui", 0, { back: "review" }],
    ["direktur di disetujui dengan centang", D, "disetujui", 1, {}],
    ["manajer di disetujui", M, "disetujui", 0, {}],
    ["manajer di tayang", M, "tayang", 2, {}],
  ] as const)("%s", (_, perms, stage, published, expected) => {
    expect(allowedMoves(perms, stage, published)).toEqual(expected)
  })
})

describe("wewenang isi dan tayang", () => {
  it("isi kartu hanya di ide/draft bagi pemegang kanban.isi", () => {
    expect(canEditContent(K, "draft")).toBe(true)
    expect(canEditContent(K, "ide")).toBe(true)
    expect(canEditContent(K, "review")).toBe(false)
    expect(canEditContent(D, "ide")).toBe(false)
  })

  it("centang hanya di disetujui, bukan direktur", () => {
    expect(canCheck(K, "disetujui")).toBe(true)
    expect(canCheck(K, "review")).toBe(false)
    expect(canCheck(K, "tayang")).toBe(false)
    expect(canCheck(D, "disetujui")).toBe(false)
  })

  it("batal centang hanya manajer, di disetujui/tayang", () => {
    expect(canUncheck(M, "tayang")).toBe(true)
    expect(canUncheck(M, "disetujui")).toBe(true)
    expect(canUncheck(M, "review")).toBe(false)
    expect(canUncheck(S, "tayang")).toBe(false)
  })
})

describe("isFullyPublished", () => {
  it.each([
    [[1, 2], [2, 1], true],
    [[1, 2], [1], false],
    [[], [], false],
    [[1], [1, 9], true],
  ])("%j / %j -> %s", (channels, published, expected) => {
    expect(isFullyPublished(channels, published)).toBe(expected)
  })
})

describe("publishUrlError", () => {
  it.each([
    [true, null, false],
    [true, "https://youtu.be/x", true],
    [true, "http://instagram.com/p/1", true],
    [true, "javascript:alert(1)", false],
    [true, "youtu.be/x", false],
    [true, "   ", false],
    [false, null, true],
    [false, "", true],
    [false, "ftp://x", false],
    [false, "javascript:alert(1)", false],
  ] as const)("wajib=%s, %j -> valid %s", (requiresLink, url, valid) => {
    expect(publishUrlError(requiresLink, url) === null).toBe(valid)
  })
})

describe("noteSchema", () => {
  it("menolak spasi saja dan teks > 2000", () => {
    expect(noteSchema.safeParse("   ").success).toBe(false)
    expect(noteSchema.safeParse("a".repeat(2001)).success).toBe(false)
    expect(noteSchema.parse("  Perbaiki judul ")).toBe("Perbaiki judul")
  })
})

describe("reasonSchema", () => {
  it("menolak kosong dengan pesan alasan dan menjepit spasi", () => {
    const r = reasonSchema.safeParse("   ")
    expect(r.success).toBe(false)
    expect(r.error?.issues[0]?.message).toBe("Alasan wajib diisi")
    expect(reasonSchema.parse("  Salah kanal ")).toBe("Salah kanal")
  })
})

describe("formatWib", () => {
  it("menampilkan tanggal dan jam WIB", () => {
    expect(formatWib(new Date("2026-11-12T07:20:00Z"))).toBe("12 Nov 14.20")
    expect(formatWib(new Date("2026-11-12T17:05:00Z"))).toBe("13 Nov 00.05")
  })
})

describe("komentar rich text", () => {
  const text = (t: string, marks?: unknown[]) => ({ type: "text", text: t, ...(marks && { marks }) })
  const para = (...content: unknown[]) => ({ type: "paragraph", content })
  const comment = {
    type: "doc",
    content: [
      para(text("Halo "), { type: "mention", attrs: { id: "u1", label: "Budi" } }, text(" cek", [{ type: "bold" }])),
      { type: "bulletList", content: [{ type: "listItem", content: [para(text("satu"))] }] },
    ],
  }

  it("docText: paragraf per baris, mention jadi @nama", () => {
    expect(docText(comment)).toBe("Halo @Budi cek\nsatu")
    const heading = { type: "heading", attrs: { level: 1 }, content: [text("Halo "), text("penting", [{ type: "bold" }])] }
    expect(docText({ type: "doc", content: [heading, para(text("isi"))] })).toBe("Halo penting\nisi")
    expect(docText({ type: "doc", content: [para()] })).toBe("")
  })

  it("mentionIds: id unik semua mention, termasuk di dalam list", () => {
    const m = (id: string) => ({ type: "mention", attrs: { id, label: id } })
    const nested = {
      type: "doc",
      content: [
        para(m("a"), text(" "), m("b"), m("a")),
        { type: "bulletList", content: [{ type: "listItem", content: [para(m("c"))] }] },
      ],
    }
    expect(mentionIds(nested)).toEqual(["a", "b", "c"])
    expect(mentionIds({ type: "doc" })).toEqual([])
  })

  it("menerima dokumen; menolak bukan doc, lebih dari 20 KB, dan tautan non-http", () => {
    expect(commentContentSchema.safeParse(comment).success).toBe(true)
    expect(commentContentSchema.safeParse({ type: "paragraph" }).success).toBe(false)
    expect(commentContentSchema.safeParse({ type: "doc", content: [para(text("x".repeat(21_000)))] }).success).toBe(false)
    const link = (href: string) => ({
      type: "doc",
      content: [para(text("klik", [{ type: "link", attrs: { href } }]))],
    })
    expect(commentContentSchema.safeParse(link("https://contoh.id")).success).toBe(true)
    const bad = commentContentSchema.safeParse(link("javascript:alert(1)"))
    expect(bad.error?.issues[0]?.message).toBe("Tautan harus diawali http:// atau https://")
  })
})

describe("scriptSchema", () => {
  const parse = (v: unknown) => scriptSchema.safeParse(v)
  const doc = (text: string) => ({
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text }] }],
  })

  it.each(SCRIPT_TEMPLATES.map((t) => [t.label, t.note] as const))(
    "menerima template %s",
    (_, note) => {
      expect(parse(note).data).toEqual(note)
    }
  )

  it("menolak type selain doc", () => {
    expect(parse({ title: "A", content: { type: "paragraph" } }).success).toBe(false)
  })

  it("menolak dokumen lebih dari 200 KB", () => {
    const r = parse({ title: "A", content: doc("x".repeat(210_000)) })
    expect(r.success).toBe(false)
    expect(r.error?.issues[0]?.message).toMatch(/200 KB/)
  })

  it("dokumen tanpa judul dan tanpa teks menjadi null", () => {
    expect(
      parse({ title: "  ", content: { type: "doc", content: [{ type: "paragraph" }] } }).data
    ).toBeNull()
    expect(parse({ title: " Judul ", content: { type: "doc" } }).data).toEqual({
      title: "Judul",
      content: { type: "doc" },
    })
    expect(parse({ title: "", content: doc("isi") }).success).toBe(true)
  })

  it("menolak tautan non-http", () => {
    const link = (href: string) => ({
      title: "A",
      content: {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: "klik", marks: [{ type: "link", attrs: { href } }] }] }],
      },
    })
    expect(parse(link("https://contoh.id")).success).toBe(true)
    expect(parse(link("javascript:alert(1)")).error?.issues[0]?.message).toBe(
      "Tautan harus diawali http:// atau https://"
    )
  })

  it("judul maksimal 200 karakter", () => {
    expect(parse({ title: "x".repeat(201), content: doc("a") }).success).toBe(false)
  })
})
