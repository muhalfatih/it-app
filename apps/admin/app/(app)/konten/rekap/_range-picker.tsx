"use client"

import { useRouter } from "next/navigation"

import { Pattern as DateRangePicker } from "@workspace/ui/components/examples/c-calendar-25"
import { Field, FieldLabel } from "@workspace/ui/components/field"

import { fromRange, toRange } from "@/lib/date-value"

/** Rentang tanggal tayang rekap; tersimpan di URL (`?dari=&sampai=`). */
export function RangePicker({ start, end }: { start: string; end: string }) {
  const router = useRouter()
  return (
    <Field className="max-w-xs">
      <FieldLabel id="rekap-range-label" htmlFor="rekap-range">
        Tanggal tayang
      </FieldLabel>
      <DateRangePicker
        id="rekap-range"
        aria-labelledby="rekap-range-label rekap-range"
        value={toRange(start, end)}
        onChange={(r) => {
          const range = fromRange(r)
          // Satu klik pertama baru memilih tanggal mulai; tunggu rentang lengkap.
          if (!range.start || !range.end) return
          router.push(`/konten/rekap?dari=${range.start}&sampai=${range.end}`)
        }}
      />
    </Field>
  )
}
