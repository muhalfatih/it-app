// Aturan murni Planner (tanpa db/next): periode, parameter URL, filter, dan izin hapus.
import {
  addDays,
  addMonths,
  endOfMonth,
  format,
  isValid,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns"

import { defaultMyWorkOnly, type Permission } from "@workspace/auth/permissions"
import type { Role } from "@workspace/db/schema/roles"
import { LOCKED_STAGES, type ContentStage } from "@workspace/db/schema/stages"

import type {
  IsoDate,
  Period,
  PlannerEntry,
  PlannerParams,
  PlannerView,
} from "./types"

const ISO = "yyyy-MM-dd"
const VIEWS: readonly PlannerView[] = ["daftar", "kalender", "partisi"]

const fmt = (d: Date): IsoDate => format(d, ISO)

export function todayWib(now: Date = new Date()): IsoDate {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(
    now
  )
}

/** Hanya string tunggal yyyy-MM-dd yang benar-benar ada di kalender (tolak 2026-02-30). */
export function validDate(value: string | string[] | undefined): IsoDate | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return null
  const d = parseISO(value)
  return isValid(d) && fmt(d) === value ? value : null
}

export function parsePlannerParams(
  sp: Record<string, string | string[] | undefined>,
  roles: readonly Role[],
  now: Date = new Date()
): PlannerParams {
  const tampilan = VIEWS.find((v) => v === sp.tampilan) ?? "daftar"
  // Partisi selalu sepekan; Kalender bawaan sebulan, Daftar bawaan sepekan.
  const rentang =
    tampilan === "partisi"
      ? "pekan"
      : sp.rentang === "pekan" || sp.rentang === "bulan"
        ? sp.rentang
        : tampilan === "kalender"
          ? "bulan"
          : "pekan"
  const saya =
    sp.saya === "1" ? true : sp.saya === "0" ? false : defaultMyWorkOnly(roles)
  return {
    tampilan,
    tanggal: validDate(sp.tanggal) ?? todayWib(now),
    rentang,
    saya,
    jenis: parseJenis(sp.jenis),
  }
}

/** Parameter `?jenis=`: id jenis konten, "tanpa", atau null (semua) untuk nilai lain. */
export function parseJenis(
  value: string | string[] | undefined
): PlannerParams["jenis"] {
  if (value === "tanpa") return "tanpa"
  if (typeof value !== "string" || !/^\d{1,10}$/.test(value)) return null
  const n = Number(value)
  return n >= 1 && n <= 2_147_483_647 ? n : null
}

/** Rentang rekap `?dari=&sampai=` (tanggal tayang, inklusif); bawaan = bulan berjalan (WIB). */
export function parseRecapRange(
  sp: Record<string, string | string[] | undefined>,
  now: Date = new Date()
): { start: IsoDate; end: IsoDate } {
  const start = validDate(sp.dari)
  const end = validDate(sp.sampai)
  if (start && end && end >= start) return { start, end }
  const { start: s, end: e } = resolvePeriod({ tanggal: todayWib(now), rentang: "bulan" })
  return { start: s, end: e }
}

/** Nilai Select filter untuk "semua jenis". */
export const JENIS_ALL = "semua"

/** Pilihan filter jenis: semua, jenis aktif (plus jenis nonaktif yang sedang dipilih), tanpa jenis. */
export function jenisOptions(
  types: { id: number; name: string; active: boolean }[],
  active: PlannerParams["jenis"]
): { value: string; label: string; jenis: PlannerParams["jenis"] }[] {
  return [
    { value: JENIS_ALL, label: "Semua jenis", jenis: null },
    ...types
      .filter((t) => t.active || t.id === active)
      .map((t) => ({ value: String(t.id), label: t.name, jenis: t.id })),
    { value: "tanpa", label: "Tanpa jenis", jenis: "tanpa" },
  ]
}

/** Filter jenis konten; "tanpa" = konten yang jenisnya belum diisi. */
export function matchesJenis(
  contentTypeId: number | null,
  jenis: PlannerParams["jenis"]
): boolean {
  if (jenis === null) return true
  return jenis === "tanpa" ? contentTypeId === null : contentTypeId === jenis
}

export function resolvePeriod(
  p: Pick<PlannerParams, "tanggal" | "rentang">
): Period {
  const d = parseISO(p.tanggal)
  if (p.rentang === "bulan")
    return { kind: "bulan", start: fmt(startOfMonth(d)), end: fmt(endOfMonth(d)) }
  const start = startOfWeek(d, { weekStartsOn: 1 })
  return { kind: "pekan", start: fmt(start), end: fmt(addDays(start, 6)) }
}

/** Tanggal awal periode sebelum (-1) atau berikutnya (+1), untuk tombol ‹ ›. */
export function shiftPeriod(period: Period, dir: -1 | 1): IsoDate {
  const start = parseISO(period.start)
  return fmt(
    period.kind === "bulan" ? addMonths(start, dir) : addDays(start, 7 * dir)
  )
}

export function rangesOverlap(
  aStart: IsoDate,
  aEnd: IsoDate,
  bStart: IsoDate,
  bEnd: IsoDate
): boolean {
  return aStart <= bEnd && bStart <= aEnd
}

export function inPeriod(entry: PlannerEntry, period: Period): boolean {
  const { start, end } = period
  return (
    (entry.activityStart !== null &&
      entry.activityEnd !== null &&
      rangesOverlap(entry.activityStart, entry.activityEnd, start, end)) ||
    entry.assignments.some((a) => rangesOverlap(a.start, a.end, start, end)) ||
    (entry.publishDate >= start && entry.publishDate <= end)
  )
}

/** Urutan Daftar: awal kegiatan, kalau tak ada penugasan paling awal, kalau tak ada tanggal tayang. */
export function sortKey(entry: PlannerEntry): IsoDate {
  if (entry.activityStart) return entry.activityStart
  const starts = entry.assignments.map((a) => a.start).sort()
  return starts[0] ?? entry.publishDate
}

export function sortEntries(entries: PlannerEntry[]): PlannerEntry[] {
  return [...entries].sort(
    (x, y) =>
      sortKey(x).localeCompare(sortKey(y)) || x.name.localeCompare(y.name, "id")
  )
}

/** "Pekerjaan saya saja": entri yang punya penugasan saya yang beririsan dengan periode. */
export function applyMyWork(
  entries: PlannerEntry[],
  userId: string,
  period: Period
): PlannerEntry[] {
  return entries.filter((e) =>
    e.assignments.some(
      (a) =>
        a.userId === userId &&
        rangesOverlap(a.start, a.end, period.start, period.end)
    )
  )
}

export function needsNameConfirm(stage: ContentStage): boolean {
  return LOCKED_STAGES.includes(stage)
}

export function canDeleteEntry(
  permissions: ReadonlySet<Permission>,
  stage: ContentStage
): boolean {
  return permissions.has(
    needsNameConfirm(stage) ? "planner.hapus_terkunci" : "planner.ubah"
  )
}

/** URL /planner dari parameter + perubahan; saya selalu eksplisit, rentang tidak untuk Partisi. */
export function buildPlannerHref(
  params: PlannerParams,
  patch: Partial<PlannerParams>
): string {
  const p = { ...params, ...patch }
  const q = new URLSearchParams({ tampilan: p.tampilan, tanggal: p.tanggal })
  if (p.tampilan !== "partisi") q.set("rentang", p.rentang)
  q.set("saya", p.saya ? "1" : "0")
  if (p.jenis !== null) q.set("jenis", String(p.jenis))
  return `/planner?${q}`
}
