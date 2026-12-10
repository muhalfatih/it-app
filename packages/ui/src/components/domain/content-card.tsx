import {
  CalendarIcon,
  CircleCheckIcon,
  EyeIcon,
  LightbulbIcon,
  LockIcon,
  PencilLineIcon,
  RadioTowerIcon,
} from "lucide-react"

import { AvatarGroup } from "@workspace/ui/components/avatar"
import { PersonAvatar } from "@workspace/ui/components/domain/person-avatar"
import { Badge } from "@workspace/ui/components/reui/badge"
import { Frame, FramePanel } from "@workspace/ui/components/reui/frame"

type ContentStage = "ide" | "draft" | "review" | "disetujui" | "tayang"

const CONTENT_STAGE_LABEL: Record<ContentStage, string> = {
  ide: "Ide",
  draft: "Draft",
  review: "Review",
  disetujui: "Disetujui",
  tayang: "Telah Tayang",
}

/** Ikon tiap tahap (dipakai di kepala kolom Kanban). */
const CONTENT_STAGE_ICON: Record<ContentStage, typeof LightbulbIcon> = {
  ide: LightbulbIcon,
  draft: PencilLineIcon,
  review: EyeIcon,
  disetujui: CircleCheckIcon,
  tayang: RadioTowerIcon,
}

type ContentCardProps = {
  title: string
  /** Sudah diformat, mis. "Kam, 20 Nov". */
  publishDate: string
  /** Nama jenis konten media sosial, bila diisi. */
  contentType?: string
  channels: string[]
  /** `image`: foto orang (opsional); tanpa foto tampil inisial. */
  assignees: { id: string; name: string; image?: string }[]
  thumbnailUrl?: string
  locked?: boolean
  /** Tautan ke halaman kartu; seluruh kartu jadi area klik. */
  href?: string
  /** Mis. "2/3 kanal" di tahap Disetujui. */
  progress?: string
}

/**
 * Kartu konten Kanban (pola Frame c-kanban-3). Tahap ditunjukkan kolomnya, jadi tidak diulang di kartu.
 * Isi kartu terkunci sejak tahap Review (spesifikasi §6.4).
 */
function ContentCard({
  title,
  publishDate,
  contentType,
  channels,
  assignees,
  thumbnailUrl,
  locked,
  href,
  progress,
}: ContentCardProps) {
  return (
    // relative: label sr-only (absolute) tetap di dalam kartu, tidak melebarkan kontainer scroll
    <Frame variant="ghost" spacing="sm" className="relative p-0">
      <FramePanel className="flex flex-col gap-2.5 p-3">
        {thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- file konten dari server unit, bukan aset Next
          <img
            src={thumbnailUrl}
            alt=""
            className="aspect-video w-full rounded-md object-cover"
          />
        ) : null}
        {contentType ? (
          <span className="-mb-1.5 truncate text-xs text-muted-foreground">
            <span className="sr-only">Jenis konten: </span>
            {contentType}
          </span>
        ) : null}
        <div className="flex items-start gap-2">
          {href ? (
            <a
              href={href}
              // Enter/Spasi membuka tautan, bukan memulai seret keyboard pada handle induk.
              onKeyDown={(e) => e.stopPropagation()}
              className="line-clamp-2 flex-1 rounded-sm text-sm font-medium outline-none after:absolute after:inset-0 after:rounded-md hover:underline focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              {title}
            </a>
          ) : (
            <span className="line-clamp-2 flex-1 text-sm font-medium">
              {title}
            </span>
          )}
          {locked ? (
            <LockIcon
              role="img"
              aria-label="Isi kartu terkunci"
              className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
            />
          ) : null}
        </div>
        {channels.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {channels.map((channel) => (
              <Badge key={channel} variant="outline" size="sm">
                {channel}
              </Badge>
            ))}
          </div>
        ) : null}
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1 tabular-nums">
            <CalendarIcon aria-hidden className="size-3.5" />
            <span className="sr-only">Tanggal tayang:</span>
            {publishDate}
          </span>
          {progress ? (
            <span className="tabular-nums">{progress}</span>
          ) : null}
          <AvatarGroup>
            {assignees.map((person) => (
              <PersonAvatar
                key={person.id}
                size="sm"
                title={person.name}
                name={person.name}
                src={person.image}
              />
            ))}
          </AvatarGroup>
          <span className="sr-only">
            Ditugaskan: {assignees.map((p) => p.name).join(", ")}
          </span>
        </div>
      </FramePanel>
    </Frame>
  )
}

export {
  CONTENT_STAGE_ICON,
  CONTENT_STAGE_LABEL,
  ContentCard,
  type ContentStage,
}
