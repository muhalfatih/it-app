import type { Metadata } from "next"
import Link from "next/link"
import { format, parseISO } from "date-fns"
import { id as localeId } from "date-fns/locale"
import { ArrowLeftIcon } from "lucide-react"

import { requirePermission } from "@workspace/auth/session"
import { buttonVariants } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Progress } from "@workspace/ui/components/progress"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { cn } from "@workspace/ui/lib/utils"

import { countByContentType } from "@/lib/planner/queries"
import { parseRecapRange } from "@/lib/planner/rules"

import { RangePicker } from "./_range-picker"

export const metadata: Metadata = { title: "Rekap jenis konten · Manajemen Konten" }

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const longDate = (iso: string) => format(parseISO(iso), "d MMMM yyyy", { locale: localeId })

export default async function RekapJenisKontenPage({ searchParams }: Props) {
  await requirePermission("kanban.lihat")
  const { start, end } = parseRecapRange(await searchParams)
  const rows = await countByContentType(start, end)
  const total = rows.reduce((sum, r) => sum + r.total, 0)
  const share = (n: number) => (total === 0 ? 0 : Math.round((n / total) * 100))

  return (
    <div className="flex min-w-0 flex-col gap-6 p-4 sm:p-6">
      <div className="flex flex-col gap-3">
        <Link
          href="/konten"
          data-slot="button"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "self-start")}
        >
          <ArrowLeftIcon data-icon="inline-start" />
          Manajemen Konten
        </Link>
        <div className="flex flex-col gap-0.5">
          <h1 className="text-2xl font-semibold tracking-tight">Rekap jenis konten</h1>
          <p className="max-w-prose text-sm text-muted-foreground">
            Jumlah konten per jenis menurut tanggal tayang, dari {longDate(start)}{" "}
            sampai {longDate(end)}.
          </p>
        </div>
      </div>

      <RangePicker start={start} end={end} />

      {total === 0 ? (
        <Empty className="max-w-3xl border">
          <EmptyHeader>
            <EmptyTitle>Belum ada konten di rentang ini</EmptyTitle>
            <EmptyDescription>
              Pilih rentang tanggal tayang lain, atau isi jenis konten saat membuat
              entri Planner.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="max-w-3xl rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Jenis konten</TableHead>
                <TableHead className="w-24 text-right">Jumlah</TableHead>
                <TableHead className="w-2/5">Porsi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const label = r.name ?? "Tanpa jenis"
                return (
                  <TableRow key={r.id ?? "tanpa"}>
                    <TableCell
                      className={cn(
                        "whitespace-normal break-words",
                        r.id === null ? "text-muted-foreground" : "font-medium"
                      )}
                    >
                      {label}
                      {!r.active && (
                        <span className="text-muted-foreground"> (nonaktif)</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{r.total}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Progress
                          value={share(r.total)}
                          aria-label={`Porsi ${label}`}
                          className="flex-1"
                        />
                        <span className="w-10 text-right text-sm text-muted-foreground tabular-nums">
                          {share(r.total)}%
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell className="font-medium">Total</TableCell>
                <TableCell className="text-right font-medium tabular-nums">{total}</TableCell>
                <TableCell />
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      )}
    </div>
  )
}
