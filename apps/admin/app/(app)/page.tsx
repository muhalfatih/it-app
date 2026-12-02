import type { ReactNode } from "react"
import Link from "next/link"
import { format, parseISO } from "date-fns"
import { id as localeId } from "date-fns/locale"
import {
  CalendarDaysIcon,
  CheckCircle2Icon,
  CircleAlertIcon,
  ClapperboardIcon,
  HashIcon,
  ShieldAlertIcon,
} from "lucide-react"

import { requireUser } from "@workspace/auth/session"
import { buttonVariants } from "@workspace/ui/components/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@workspace/ui/components/item"
import { Progress } from "@workspace/ui/components/progress"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/reui/alert"
import { Badge } from "@workspace/ui/components/reui/badge"
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@workspace/ui/components/reui/frame"
import {
  AttendanceChart,
  type AttendanceChartDay,
} from "@workspace/ui/components/domain/attendance-chart"
import { ScoreChart } from "@workspace/ui/components/domain/score-chart"
import { WorkloadChart } from "@workspace/ui/components/domain/workload-chart"
import { cn } from "@workspace/ui/lib/utils"

import { STATUS_LABEL } from "@/lib/attendance/recap"
import { loadDashboard } from "@/lib/dashboard/queries"
import { formatPercent } from "@/lib/report/recap"

import { WeekChart } from "./layanan/internet/rekap/_week-chart"

const day = (iso: string, p: string) =>
  format(parseISO(iso), p, { locale: localeId })

type Tone = "success-light" | "warning-light" | "destructive-light" | "outline"

const REPORT: Record<string, { label: string; tone: Tone }> = {
  terbuka: { label: "Belum dikirim", tone: "warning-light" },
  perlu_diperbarui: { label: "Perlu diperbarui", tone: "warning-light" },
  dikirim: { label: "Sudah dikirim", tone: "success-light" },
  terkunci: { label: "Terkunci", tone: "success-light" },
  libur: { label: "Hari libur", tone: "outline" },
  disembunyikan: { label: "Tidak perlu", tone: "outline" },
  bukan_hari_laporan: { label: "Bukan hari laporan", tone: "outline" },
}

const ABSENT = ["izin", "izin_kegiatan", "sakit", "tanpa_keterangan"] as const

const linkButton = (variant: "outline" | "ghost" = "outline") =>
  buttonVariants({ variant, size: "sm" })

/** Ringkasan di baris atas: label + aksi, nilai besar, isi opsional, satu baris meta di dasar. */
function StatCard({
  title,
  href,
  action,
  value,
  meta,
  children,
}: {
  title: string
  href: string
  action: string
  value: ReactNode
  meta?: ReactNode
  children?: ReactNode
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{title}</CardDescription>
        <CardAction>
          <Link href={href} className={linkButton("ghost")}>
            {action}
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight tabular-nums">
          {value}
        </div>
        {children}
        {meta ? (
          <p className="mt-auto text-xs text-muted-foreground tabular-nums">
            {meta}
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}

/** Panel di kolom samping; beberapa disambung dalam satu Frame `stacked`. */
function RailPanel({
  title,
  description,
  href,
  action,
  children,
}: {
  title: string
  description: string
  href: string
  action: string
  children: ReactNode
}) {
  return (
    <FramePanel className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <FrameTitle>{title}</FrameTitle>
          <FrameDescription>{description}</FrameDescription>
        </div>
        <Link href={href} className={linkButton()}>
          {action}
        </Link>
      </div>
      {children}
    </FramePanel>
  )
}

/** Panel daftar atau grafik; tautan opsional di kanan judul. */
function Panel({
  title,
  description,
  href,
  action,
  className,
  flush,
  children,
}: {
  title: string
  description?: string
  href?: string
  action?: string
  className?: string
  /** Isi menempel ke tepi panel (mis. tabel). */
  flush?: boolean
  children: ReactNode
}) {
  return (
    <Frame className={className}>
      <FrameHeader className="flex-row items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <FrameTitle>{title}</FrameTitle>
          {description ? (
            <FrameDescription>{description}</FrameDescription>
          ) : null}
        </div>
        {href ? (
          <Link href={href} className={linkButton()}>
            {action ?? "Buka"}
          </Link>
        ) : null}
      </FrameHeader>
      <FramePanel className={flush ? "p-0" : undefined}>{children}</FramePanel>
    </Frame>
  )
}

const Muted = ({ children }: { children: ReactNode }) => (
  <p className="text-sm text-muted-foreground">{children}</p>
)

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ akses?: string }>
}) {
  const user = await requireUser()
  const { akses } = await searchParams
  const d = await loadDashboard(user)

  const todo: { text: string; href: string; action: string }[] = []
  if (
    d.report &&
    (d.report.state === "terbuka" || d.report.state === "perlu_diperbarui")
  )
    todo.push({
      text: "Laporan hari ini belum dikirim",
      href: "/laporan",
      action: "Isi laporan",
    })
  for (const t of d.managerTasks.filter((t) => t.overdueDays > 0))
    todo.push({
      text: `Tugas “${t.title}” lewat tenggat ${t.overdueDays} hari kerja`,
      href: "/laporan",
      action: "Buka",
    })

  const attendanceDays: AttendanceChartDay[] | null =
    d.teamAttendance?.map((x) => ({ ...x, label: day(x.date, "EEE d") })) ??
    null
  const teamTotal = d.teamToday
    ? d.teamToday.hadir + ABSENT.reduce((n, s) => n + d.teamToday![s], 0)
    : 0
  const hasStats =
    d.attendance || d.report || d.pendingRequests !== null || d.teamToday
  const hasRail = Boolean(d.report || d.reportMissing)
  const hasCharts =
    d.scoreChart || attendanceDays || d.workload || d.complaintWeeks

  const PLANNER = d.plannerWeek ? (
    <Panel
      title="Media Planner pekan ini"
      href="/planner"
      action="Buka planner"
      flush
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead icon={CalendarDaysIcon} className="w-44">
              Hari
            </TableHead>
            <TableHead icon={ClapperboardIcon}>Jadwal</TableHead>
            <TableHead icon={HashIcon} numeric className="w-24">
              Jumlah
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {d.plannerWeek.map((p) => {
            const today = p.date === d.today
            return (
              <TableRow
                key={p.date}
                aria-current={today ? "date" : undefined}
                className={today ? "bg-muted dark:bg-muted/50" : undefined}
              >
                <TableCell className="font-medium">
                  {day(p.date, "EEEE, d MMM")}
                  {today ? (
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      (hari ini)
                    </span>
                  ) : null}
                </TableCell>
                <TableCell
                  icon={ClapperboardIcon}
                  data-label="Jadwal"
                  className="max-w-0 whitespace-normal max-md:max-w-none"
                >
                  {p.entries.length === 0 ? (
                    <span className="text-muted-foreground">
                      Tidak ada jadwal
                    </span>
                  ) : (
                    <span className="flex min-w-0 flex-wrap gap-x-3 gap-y-1 max-md:justify-end">
                      {p.entries.slice(0, 3).map((e) => (
                        <Link
                          key={e.id}
                          href={`/planner/${e.id}`}
                          className="max-w-full truncate underline-offset-4 hover:underline"
                        >
                          {e.name}
                        </Link>
                      ))}
                      {p.entries.length > 3 ? (
                        <span className="text-muted-foreground">
                          +{p.entries.length - 3} lainnya
                        </span>
                      ) : null}
                    </span>
                  )}
                </TableCell>
                <TableCell icon={HashIcon} numeric data-label="Jumlah">
                  {p.entries.length}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </Panel>
  ) : null

  return (
    <div className="flex min-w-0 flex-col gap-6 p-4 sm:p-6">
      {akses === "ditolak" ? (
        <Alert variant="warning" className="max-w-xl">
          <ShieldAlertIcon />
          <AlertTitle>Halaman itu tidak tersedia untuk akun Anda</AlertTitle>
          <AlertDescription>
            Menu yang bisa Anda buka ada di sidebar. Bila perlu akses lain,
            minta Manajer menambah peran Anda.
          </AlertDescription>
        </Alert>
      ) : null}

      <header className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <h1 className="min-w-0 truncate text-2xl font-semibold tracking-tight">
          Halo, {user.name}
        </h1>
        <p className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
          {day(d.today, "EEEE, d MMMM yyyy")}
          {d.isHoliday ? <Badge variant="info-light">Hari libur</Badge> : null}
        </p>
      </header>

      {hasStats ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {d.attendance ? (
            <StatCard
              title="Absensi hari ini"
              href="/absensi"
              action="Isi absensi"
              value={STATUS_LABEL[d.attendance]}
              meta="Ubah bila izin atau sakit"
            />
          ) : null}
          {d.report ? (
            <StatCard
              title="Laporan harian"
              href="/laporan"
              action="Isi laporan"
              value={
                <>
                  {d.report.score.done}/{d.report.score.total}
                  <Badge variant={REPORT[d.report.state]?.tone ?? "outline"}>
                    {REPORT[d.report.state]?.label ?? d.report.state}
                  </Badge>
                </>
              }
              meta={`Rata-rata pekan ini ${
                d.report.average === null
                  ? "belum ada"
                  : formatPercent(d.report.average)
              }`}
            >
              <Progress
                value={
                  d.report.score.total
                    ? (d.report.score.done / d.report.score.total) * 100
                    : 0
                }
                aria-label="Tugas tuntas hari ini"
              />
            </StatCard>
          ) : null}
          {d.pendingRequests !== null ? (
            <StatCard
              title="Pengajuan SDM"
              href="/layanan/sdm/persetujuan"
              action="Tinjau"
              value={d.pendingRequests}
              meta="Menunggu persetujuan"
            />
          ) : null}
          {d.teamToday ? (
            <StatCard
              title="Kehadiran tim hari ini"
              href="/absensi/rekap"
              action="Rekap"
              value={
                <span>
                  {d.teamToday.hadir}
                  <span className="text-sm font-normal text-muted-foreground">
                    {" "}
                    dari {teamTotal} hadir
                  </span>
                </span>
              }
              meta={
                ABSENT.some((s) => d.teamToday![s] > 0)
                  ? ABSENT.filter((s) => d.teamToday![s] > 0)
                      .map((s) => `${STATUS_LABEL[s]} ${d.teamToday![s]}`)
                      .join(", ")
                  : "Semua hadir"
              }
            />
          ) : null}
        </div>
      ) : null}

      <div
        className={cn("grid items-start gap-4", hasRail && "xl:grid-cols-3")}
      >
        <div className="flex min-w-0 flex-col gap-4 xl:col-span-2">
          <Panel
            title="Perlu tindakan"
            description="Yang menunggu Anda hari ini"
          >
            {todo.length === 0 ? (
              <Empty className="p-4">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <CheckCircle2Icon />
                  </EmptyMedia>
                  <EmptyTitle>Semua beres</EmptyTitle>
                  <EmptyDescription>
                    Tidak ada yang menunggu Anda.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <ItemGroup className="gap-1">
                {todo.map((t) => (
                  <Item key={t.text} size="xs" variant="muted">
                    <ItemMedia
                      variant="icon"
                      className="text-warning-foreground"
                    >
                      <CircleAlertIcon />
                    </ItemMedia>
                    <ItemContent>
                      <ItemTitle>{t.text}</ItemTitle>
                    </ItemContent>
                    <ItemActions>
                      <Link href={t.href} className={linkButton()}>
                        {t.action}
                      </Link>
                    </ItemActions>
                  </Item>
                ))}
              </ItemGroup>
            )}
          </Panel>
          {PLANNER}
        </div>

        {hasRail ? (
          <Frame stacked>
            {d.report ? (
              <RailPanel
                title="Tugas dari Manajer"
                description="Aktif dan belum tuntas"
                href="/laporan"
                action="Laporan"
              >
                {d.managerTasks.length === 0 ? (
                  <Muted>Tidak ada tugas aktif.</Muted>
                ) : (
                  <ItemGroup>
                    {d.managerTasks.slice(0, 5).map((t) => (
                      <Item key={t.key} size="xs" className="px-0">
                        <ItemContent className="min-w-0">
                          <ItemTitle className="w-full truncate">
                            {t.title}
                          </ItemTitle>
                        </ItemContent>
                        {t.overdueDays > 0 ? (
                          <ItemActions>
                            <Badge variant="destructive-light">
                              Lewat {t.overdueDays} hr
                            </Badge>
                          </ItemActions>
                        ) : null}
                      </Item>
                    ))}
                  </ItemGroup>
                )}
              </RailPanel>
            ) : null}

            {d.reportMissing ? (
              <RailPanel
                title="Belum mengisi laporan"
                description="Hari ini"
                href="/laporan/tim"
                action="Laporan tim"
              >
                {d.reportMissing.length === 0 ? (
                  <Muted>Semua sudah mengisi.</Muted>
                ) : (
                  <ul className="flex flex-col gap-1.5 text-sm">
                    {d.reportMissing.map((n) => (
                      <li key={n} className="truncate">
                        {n}
                      </li>
                    ))}
                  </ul>
                )}
              </RailPanel>
            ) : null}
          </Frame>
        ) : null}
      </div>

      {hasCharts ? (
        <section aria-label="Tren" className="grid gap-4 lg:grid-cols-2">
          {d.scoreChart ? (
            <Panel
              title="Skor laporan saya"
              description="Rata-rata per pekan, 8 pekan terakhir"
            >
              <ScoreChart
                weeks={d.scoreChart.map((w) => ({
                  label: day(w.start, "d MMM"),
                  score: w.average,
                }))}
              />
            </Panel>
          ) : null}
          {attendanceDays ? (
            <Panel
              title="Kehadiran tim per hari"
              description="Dua pekan terakhir, hari kerja"
            >
              <AttendanceChart days={attendanceDays} />
            </Panel>
          ) : null}
          {d.workload ? (
            <Panel
              title="Beban kerja per orang"
              description="Penugasan planner pekan ini"
            >
              {d.workload.length === 0 ? (
                <Muted>Belum ada penugasan pekan ini.</Muted>
              ) : (
                <WorkloadChart people={d.workload} />
              )}
            </Panel>
          ) : null}
          {d.complaintWeeks ? (
            <Panel
              title="Pengaduan internet per pekan"
              description="Bulan ini"
              href="/layanan/internet/rekap"
              action="Rekap"
            >
              <WeekChart weeks={d.complaintWeeks} />
            </Panel>
          ) : null}
        </section>
      ) : null}
    </div>
  )
}
