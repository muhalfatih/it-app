"use client"

import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

export type ContentTypeFilterOption = { value: string; label: string; href: string }

/** Filter jenis konten berbasis URL: memilih opsi memanggil `onChange(href)` (mis. router.push). */
export function ContentTypeFilter({
  id,
  active,
  options,
  onChange,
}: {
  id: string
  active: string
  options: ContentTypeFilterOption[]
  onChange: (href: string) => void
}) {
  return (
    <div className="flex items-center gap-2">
      <Label htmlFor={id} className="text-muted-foreground">
        Jenis konten
      </Label>
      <Select
        items={options}
        value={active}
        onValueChange={(v) => {
          const next = options.find((o) => o.value === v)
          if (next) onChange(next.href)
        }}
      >
        <SelectTrigger id={id} className="min-w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  )
}
