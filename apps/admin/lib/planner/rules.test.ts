import { describe, expect, it } from "vitest"

import { permissionsFor } from "@workspace/auth/permissions"

import {
  applyMyWork,
  buildPlannerHref,
  canDeleteEntry,
  inPeriod,
  jenisOptions,
  matchesJenis,
  parseRecapRange,
  needsNameConfirm,
  parseJenis,
  parsePlannerParams,
  resolvePeriod,
  shiftPeriod,
  sortKey,
  todayWib,
} from "./rules"
import { a, entry } from "./test-fixtures"

describe("aturan Planner", () => {
  it("todayWib memakai WIB, bukan UTC", () => {
    expect(todayWib(new Date("2026-11-15T17:30:00Z"))).toBe("2026-11-16")
  })

  it("pekan = Senin–Minggu", () => {
    expect(resolvePeriod({ tanggal: "2026-11-18", rentang: "pekan" })).toEqual({
      kind: "pekan",
      start: "2026-11-16",
      end: "2026-11-22",
    })
    expect(
      resolvePeriod({ tanggal: "2026-11-22", rentang: "pekan" }).start
    ).toBe("2026-11-16")
  })

  it("pekan lintas tahun dan bulan Februari", () => {
    expect(resolvePeriod({ tanggal: "2027-01-01", rentang: "pekan" })).toEqual({
      kind: "pekan",
      start: "2026-12-28",
      end: "2027-01-03",
    })
    expect(resolvePeriod({ tanggal: "2027-02-10", rentang: "bulan" })).toEqual({
      kind: "bulan",
      start: "2027-02-01",
      end: "2027-02-28",
    })
  })

  it("shiftPeriod pekan dan bulan", () => {
    const w = resolvePeriod({ tanggal: "2026-11-18", rentang: "pekan" })
    expect(shiftPeriod(w, -1)).toBe("2026-11-09")
    const m = resolvePeriod({ tanggal: "2026-01-31", rentang: "bulan" })
    expect(shiftPeriod(m, 1)).toBe("2026-02-01")
  })

  it("parsePlannerParams: nilai rusak jatuh ke default", () => {
    const now = new Date("2026-11-18T03:00:00Z")
    for (const tanggal of ["2026-02-30", "abc", ["2026-11-01", "2026-11-02"]])
      expect(parsePlannerParams({ tanggal }, ["manajer"], now).tanggal).toBe(
        "2026-11-18"
      )
    expect(
      parsePlannerParams({ tampilan: "x" }, ["manajer"], now).tampilan
    ).toBe("daftar")
    const rentang = (sp: Record<string, string>) =>
      parsePlannerParams(sp, ["manajer"], now).rentang
    expect(rentang({ tampilan: "kalender" })).toBe("bulan")
    expect(rentang({ tampilan: "kalender", rentang: "pekan" })).toBe("pekan")
    expect(rentang({ tampilan: "daftar" })).toBe("pekan")
    expect(rentang({ tampilan: "daftar", rentang: "x" })).toBe("pekan")
    expect(rentang({ tampilan: "partisi", rentang: "bulan" })).toBe("pekan")
  })

  it("parsePlannerParams: default saya per peran, saya=0 mematikan", () => {
    expect(parsePlannerParams({}, ["sdm_khusus"]).saya).toBe(true)
    expect(parsePlannerParams({}, ["sdm_khusus", "sdm_strategi"]).saya).toBe(
      false
    )
    expect(parsePlannerParams({ saya: "0" }, ["sdm_khusus"]).saya).toBe(false)
    expect(parsePlannerParams({ saya: "1" }, ["manajer"]).saya).toBe(true)
  })

  it("parseJenis dan matchesJenis", () => {
    expect(parseJenis("3")).toBe(3)
    expect(parseJenis("tanpa")).toBe("tanpa")
    for (const v of [undefined, "", "0", "-1", "abc", "99999999999", ["3"]])
      expect(parseJenis(v)).toBeNull()
    expect(matchesJenis(3, null)).toBe(true)
    expect(matchesJenis(null, null)).toBe(true)
    expect(matchesJenis(3, 3)).toBe(true)
    expect(matchesJenis(4, 3)).toBe(false)
    expect(matchesJenis(null, 3)).toBe(false)
    expect(matchesJenis(null, "tanpa")).toBe(true)
    expect(matchesJenis(3, "tanpa")).toBe(false)
  })

  it("parseRecapRange: rentang sah dipakai, selain itu bulan berjalan WIB", () => {
    const now = new Date("2026-11-30T18:00:00Z") // 1 Des WIB
    expect(parseRecapRange({ dari: "2026-11-01", sampai: "2026-11-15" }, now)).toEqual({
      start: "2026-11-01",
      end: "2026-11-15",
    })
    const month = { start: "2026-12-01", end: "2026-12-31" }
    expect(parseRecapRange({}, now)).toEqual(month)
    expect(parseRecapRange({ dari: "2026-11-15", sampai: "2026-11-01" }, now)).toEqual(month)
    expect(parseRecapRange({ dari: "2026-02-30", sampai: "2026-03-01" }, now)).toEqual(month)
  })

  it("jenisOptions: jenis nonaktif hanya muncul bila sedang dipilih", () => {
    const types = [
      { id: 1, name: "Prestasi", active: true },
      { id: 2, name: "Lama", active: false },
    ]
    expect(jenisOptions(types, null).map((o) => o.value)).toEqual(["semua", "1", "tanpa"])
    expect(jenisOptions(types, 2).map((o) => o.value)).toEqual(["semua", "1", "2", "tanpa"])
  })

  it("buildPlannerHref membawa jenis hanya bila diisi", () => {
    const p = parsePlannerParams({ jenis: "2" }, ["manajer"])
    expect(buildPlannerHref(p, {})).toContain("jenis=2")
    expect(buildPlannerHref(p, { jenis: null })).not.toContain("jenis")
  })

  it("inPeriod lewat kegiatan, penugasan, atau tayang saja", () => {
    const w = resolvePeriod({ tanggal: "2026-11-16", rentang: "pekan" })
    expect(
      inPeriod(
        entry({ activityStart: "2026-11-10", activityEnd: "2026-11-16" }),
        w
      )
    ).toBe(true)
    expect(
      inPeriod(
        entry({ assignments: [a({ start: "2026-11-13", end: "2026-11-17" })] }),
        w
      )
    ).toBe(true)
    expect(inPeriod(entry({ publishDate: "2026-11-22" }), w)).toBe(true) // Minggu
    expect(inPeriod(entry({ publishDate: "2026-11-23" }), w)).toBe(false)
  })

  it("sortKey: kegiatan, lalu penugasan paling awal", () => {
    expect(
      sortKey(
        entry({
          activityStart: "2026-11-20",
          activityEnd: "2026-11-20",
          assignments: [a({ start: "2026-11-01", end: "2026-11-02" })],
        })
      )
    ).toBe("2026-11-20")
    expect(
      sortKey(
        entry({
          activityStart: null,
          activityEnd: null,
          assignments: [
            a({ start: "2026-11-05", end: "2026-11-06" }),
            a({ start: "2026-11-03", end: "2026-11-03" }),
          ],
        })
      )
    ).toBe("2026-11-03")
  })

  it("applyMyWork: hanya penugasan saya yang beririsan periode", () => {
    const w = resolvePeriod({ tanggal: "2026-11-16", rentang: "pekan" })
    const mine = entry({
      id: 1,
      assignments: [a({ userId: "me", start: "2026-11-17", end: "2026-11-17" })],
    })
    const otherWeek = entry({
      id: 2,
      assignments: [
        a({ userId: "me", start: "2026-11-30", end: "2026-11-30" }),
        a({ userId: "x", start: "2026-11-17", end: "2026-11-17" }),
      ],
    })
    expect(applyMyWork([mine, otherWeek], "me", w).map((e) => e.id)).toEqual([
      1,
    ])
  })

  it("canDeleteEntry dan needsNameConfirm per tahap", () => {
    const strategi = permissionsFor(["sdm_strategi"])
    const manajer = permissionsFor(["manajer"])
    expect(canDeleteEntry(strategi, "draft")).toBe(true)
    expect(canDeleteEntry(strategi, "review")).toBe(false)
    expect(canDeleteEntry(manajer, "tayang")).toBe(true)
    expect(canDeleteEntry(permissionsFor(["sdm_khusus"]), "ide")).toBe(false)
    expect(needsNameConfirm("ide")).toBe(false)
    expect(needsNameConfirm("disetujui")).toBe(true)
  })

  it("buildPlannerHref menulis saya eksplisit dan rentang kecuali untuk partisi", () => {
    const p = {
      tampilan: "kalender",
      tanggal: "2026-11-16",
      rentang: "pekan",
      saya: false,
      jenis: null,
    } as const
    expect(buildPlannerHref(p, {})).toBe(
      "/planner?tampilan=kalender&tanggal=2026-11-16&rentang=pekan&saya=0"
    )
    expect(buildPlannerHref(p, { tampilan: "partisi" })).toBe(
      "/planner?tampilan=partisi&tanggal=2026-11-16&saya=0"
    )
    expect(buildPlannerHref(p, { tampilan: "daftar", rentang: "bulan" })).toBe(
      "/planner?tampilan=daftar&tanggal=2026-11-16&rentang=bulan&saya=0"
    )
  })
})
