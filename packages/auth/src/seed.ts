// Seed idempoten: akun Manajer awal + contoh data Setting (hanya bila tabelnya kosong).
// Jalankan: pnpm --filter @workspace/auth db:seed  (membaca .env di root repo)
import { db } from "@workspace/db/client"
import { and, count, eq, inArray, not } from "@workspace/db/orm"
import {
  building,
  channel,
  taskType,
  unit,
  user,
  userRole,
} from "@workspace/db/schema"

import { createAccount, transferManager } from "./accounts"
import { usernameSchema } from "./rules"

/**
 * Jadikan username Simtama ID ini satu-satunya Manajer: akun dibuat bila belum ada (tertaut saat
 * login SSO pertama), lalu peran Manajer dipindahkan ke sana dari akun lain mana pun.
 */
async function seedManager() {
  const rawUsername = process.env.SEED_MANAGER_USERNAME
  if (!rawUsername) {
    console.log(
      "Lewati akun Manajer: SEED_MANAGER_USERNAME belum diisi di .env"
    )
    return
  }
  const username = usernameSchema.parse(rawUsername)
  const [exists] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.username, username))
  const id =
    exists?.id ??
    (
      await createAccount({
        username,
        name: "Manajer",
        roles: [],
        bidang: ["it", "media"],
        unitId: null,
      })
    ).id
  await transferManager(id, { allowUnlinked: true })
  console.log(
    `Manajer sekarang "${username}"${exists ? "" : " (akun baru; masuk dengan Simtama ID ber-username sama)"}; peran Manajer akun lain dilepas.`
  )
}

/**
 * Daftar Developer (semua izin) = persis username di SEED_DEVELOPER_USERNAME (dipisah koma): akun
 * dibuat bila belum ada, peran Developer akun di luar daftar dilepas.
 * Kosong = dilewati (akun Developer yang ada tidak diubah).
 */
async function seedDevelopers() {
  const raw = process.env.SEED_DEVELOPER_USERNAME?.trim()
  if (!raw) {
    console.log("Lewati akun Developer: SEED_DEVELOPER_USERNAME belum diisi di .env")
    return
  }
  // Validasi semua dulu agar satu username salah tidak menghasilkan daftar setengah jadi.
  const usernames = [
    ...new Set(
      raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => usernameSchema.parse(s))
    ),
  ]
  // Isian seperti "," tanpa nama: perlakukan sebagai kosong, jangan cabut semua Developer.
  if (usernames.length === 0) {
    console.log("Lewati akun Developer: SEED_DEVELOPER_USERNAME tidak berisi username")
    return
  }
  const ids: string[] = []
  for (const username of usernames) {
    const [exists] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.username, username))
    ids.push(
      exists?.id ??
        (
          await createAccount({
            username,
            name: "Developer",
            roles: [],
            bidang: ["it", "media"],
            unitId: null,
          })
        ).id
    )
    if (!exists)
      console.log(`Akun baru "${username}"; masuk dengan Simtama ID ber-username sama.`)
  }
  await db.transaction(async (tx) => {
    await tx
      .delete(userRole)
      .where(
        and(eq(userRole.role, "developer"), not(inArray(userRole.userId, ids)))
      )
    await tx
      .insert(userRole)
      .values(ids.map((userId) => ({ userId, role: "developer" as const })))
      .onConflictDoNothing()
  })
  console.log(
    `Developer sekarang: ${usernames.map((u) => `"${u}"`).join(", ")}; peran Developer akun lain dilepas.`
  )
}

async function seedIfEmpty<T extends { name: string }>(
  label: string,
  table: typeof unit | typeof building | typeof taskType | typeof channel,
  rows: T[]
) {
  const [{ n }] = await db.select({ n: count() }).from(table)
  if (n > 0) return console.log(`${label}: sudah berisi ${n}, dilewati.`)
  await db.insert(table).values(rows)
  console.log(`${label}: ${rows.length} contoh ditambahkan.`)
}

async function main() {
  await seedManager()
  await seedDevelopers()
  await seedIfEmpty(
    "Daftar penugasan",
    taskType,
    ["Take footage", "Editing", "Caption", "Dokumentasi", "Desain"].map(
      (name) => ({ name })
    )
  )
  await seedIfEmpty("Kanal", channel, [
    { name: "YouTube", requiresLink: true },
    { name: "Instagram", requiresLink: true },
    { name: "Facebook", requiresLink: false },
    { name: "WA Grup", requiresLink: false },
    { name: "TV Display", requiresLink: false },
  ])
  await seedIfEmpty(
    "Gedung",
    building,
    ["Gedung A", "Gedung B", "Gedung C", "Aula"].map((name) => ({ name }))
  )
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error)
    process.exit(1)
  })
