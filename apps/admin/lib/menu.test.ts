import { describe, expect, it } from "vitest"

import type { Permission } from "@workspace/auth/permissions"
import type { CurrentUser } from "@workspace/auth/session"
import { activeUrl } from "@workspace/ui/lib/active-url"

import { menuFor } from "./menu"

const userWith = (...perms: Permission[]) =>
  ({ permissions: new Set(perms) }) as unknown as CurrentUser

const titles = (user: CurrentUser) =>
  menuFor(user).map((s) => [s.title, s.items.map((i) => i.title)])

describe("menuFor", () => {
  it("staf unit lain hanya melihat Beranda dan Layanan", () => {
    expect(titles(userWith("layanan.ajukan"))).toEqual([
      ["", ["Beranda"]],
      ["Operasional", ["Layanan"]],
    ])
  })

  it("menu dengan satu sub-menu tersisa jadi link langsung", () => {
    const inventaris = menuFor(userWith("peminjaman.catat"))[1]?.items[0]
    expect(inventaris).toMatchObject({
      title: "Inventaris",
      url: "/inventaris/peminjaman",
      items: [],
    })
  })

  it("versi 'saya' diganti versi tim untuk akun yang punya rekap tim", () => {
    const subs = (user: CurrentUser) =>
      menuFor(user)[1]?.items[0]?.items.map((i) => i.title)
    expect(subs(userWith("absensi.isi", "absensi.rekap.sendiri"))).toEqual([
      "Isi absensi",
      "Rekap saya",
    ])
    expect(
      subs(
        userWith("absensi.isi", "absensi.rekap.sendiri", "absensi.rekap.semua")
      )
    ).toEqual(["Isi absensi", "Rekap tim"])
  })

  it("Pengaturan hanya untuk setting.kelola", () => {
    expect(titles(userWith("setting.kelola")).map(([t]) => t)).toEqual([
      "",
      "Pengaturan",
    ])
  })
})

describe("activeUrl", () => {
  const urls = [
    "/",
    "/absensi",
    "/absensi/rekap",
    "/planner",
    "/planner?tampilan=kalender",
  ]

  it("prefiks terpanjang menang", () => {
    expect(activeUrl(urls, "/absensi/rekap/12", "")).toBe("/absensi/rekap")
    expect(activeUrl(urls, "/absensi", "")).toBe("/absensi")
  })

  it("query di URL menu harus cocok", () => {
    expect(activeUrl(urls, "/planner", "?tampilan=kalender&minggu=2")).toBe(
      "/planner?tampilan=kalender"
    )
    expect(activeUrl(urls, "/planner", "")).toBe("/planner")
  })

  it("Beranda hanya cocok persis", () => {
    expect(activeUrl(urls, "/", "")).toBe("/")
    expect(activeUrl(urls, "/galeri", "")).toBeNull()
  })
})
