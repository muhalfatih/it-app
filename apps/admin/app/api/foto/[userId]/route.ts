import { NextResponse } from "next/server"

import { pegawaiIdFor } from "@workspace/auth/accounts"
import { authorize } from "@workspace/auth/authorize"
import { getCurrentUser } from "@workspace/auth/session"
import { fetchStaffPhoto, type StaffPhoto } from "@workspace/auth/simtama-api"

// Foto pegawai diteruskan dari Simtama, tidak disimpan di aplikasi ini. Id pegawai tidak sampai
// ke browser. Tanpa foto: 404, dan Avatar menampilkan inisial.
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ userId: string }> }
) {
  if (authorize(await getCurrentUser()) === "unauthenticated")
    return new NextResponse(null, { status: 401 })

  const { userId } = await ctx.params
  let photo: StaffPhoto | null = null
  try {
    const pegawaiId = await pegawaiIdFor(userId)
    photo = pegawaiId ? await fetchStaffPhoto(pegawaiId) : null
  } catch (error) {
    console.warn(JSON.stringify({ evt: "foto.failed", message: String(error) }))
  }
  if (!photo)
    return new NextResponse(null, {
      status: 404,
      headers: { "Cache-Control": "private, max-age=3600" },
    })
  return new NextResponse(photo.bytes, {
    headers: {
      "Content-Type": photo.type,
      // Setelah sehari, foto lama tetap tampil seminggu sambil versi baru diambil di belakang.
      "Cache-Control": "private, max-age=86400, stale-while-revalidate=604800",
    },
  })
}
