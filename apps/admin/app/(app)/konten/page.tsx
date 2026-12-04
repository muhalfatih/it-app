import type { Metadata } from "next"
import Link from "next/link"
import { format, parseISO } from "date-fns"
import { id as localeId } from "date-fns/locale"
import { ChartColumnIcon } from "lucide-react"

import { requirePermission } from "@workspace/auth/session"
import { buttonVariants } from "@workspace/ui/components/button"

import { listBoard } from "@/lib/kanban/queries"
import { listContentTypes } from "@/lib/planner/queries"
import { JENIS_ALL, jenisOptions, parseJenis } from "@/lib/planner/rules"

import { Board } from "./_board"

export const metadata: Metadata = { title: "Manajemen Konten" }

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/** Tautan papan dengan filter yang sedang aktif dipertahankan. */
function boardHref(p: { allPublished: boolean; jenis: number | "tanpa" | null }) {
  const q = new URLSearchParams()
  if (p.allPublished) q.set("tayang", "semua")
  if (p.jenis !== null) q.set("jenis", String(p.jenis))
  const s = q.toString()
  return s ? `/konten?${s}` : "/konten"
}

export default async function KontenPage({ searchParams }: Props) {
  const user = await requirePermission("kanban.lihat")
  const sp = await searchParams
  const allPublished = sp.tayang === "semua"
  const jenis = parseJenis(sp.jenis)
  const [cards, contentTypes] = await Promise.all([
    listBoard({ allPublished, jenis }),
    listContentTypes(),
  ])

  return (
    <div className="flex min-w-0 flex-col gap-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-2xl font-semibold tracking-tight">
            Manajemen Konten
          </h1>
          <p className="text-sm text-muted-foreground">
            Kartu dibuat dari entri Planner. Buka kartu untuk mengisi caption,
            mencentang kanal tayang, dan melihat riwayatnya.
          </p>
        </div>
        <Link
          href="/konten/rekap"
          data-slot="button"
          className={buttonVariants({ variant: "outline" })}
        >
          <ChartColumnIcon data-icon="inline-start" />
          Rekap jenis konten
        </Link>
      </div>
      <Board
        cards={cards.map((c) => ({
          ...c,
          publishLabel: format(parseISO(c.publishDate), "EEE, d MMM", {
            locale: localeId,
          }),
        }))}
        permissions={[...user.permissions]}
        allPublished={allPublished}
        publishedHrefs={{
          recent: boardHref({ allPublished: false, jenis }),
          all: boardHref({ allPublished: true, jenis }),
        }}
        jenis={{
          active: jenis === null ? JENIS_ALL : String(jenis),
          options: jenisOptions(contentTypes, jenis).map((o) => ({
            value: o.value,
            label: o.label,
            href: boardHref({ allPublished, jenis: o.jenis }),
          })),
        }}
      />
    </div>
  )
}
