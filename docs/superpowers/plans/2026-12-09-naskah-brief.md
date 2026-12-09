# Rencana: Naskah & Brief di kartu konten

Tanggal: 9 Des 2026. Isi sudah disetujui pengguna (aturan kunci sama dengan caption);
sesi eksekusi dipilih: sesi baru. Rekomendasi model: Sonnet, effort sedang.

Keadaan awal: `@editorcn/note-page` sudah terpasang dan belum di-commit (registry di kedua
`components.json`, 53 file di `packages/ui/src/components/{block-editor,extensions,templates}`,
dependensi Tiptap, `packages/ui/tsconfig.json` memakai `moduleResolution: Bundler`, dan demo
`apps/admin/app/(app)/galeri/_demo-editor.tsx`).

## Tujuan

Setiap kartu konten (`/konten/[id]`) punya satu dokumen "Naskah & Brief": script footage
(timestamp per adegan), brief testimoni, dan sejenisnya. Ditulis dengan `NotePage`
(`@workspace/ui/components/templates/note-page`, sudah terpasang dan ada di galeri).

## Keputusan

1. **Satu dokumen per kartu**, disimpan di kolom baru `content_card.script jsonb` (nullable).
   Isinya objek `Note` dari NotePage: `{ title: string, content: JSONContent }`. Tidak ada tabel
   atau modul baru.
2. **Aturan kunci sama dengan caption** (disetujui): hanya bisa diubah dengan izin `kanban.isi`
   di tahap Ide/Draft (`canEditContent`). Sejak Review, dokumen tampil baca-saja.
3. **Simpan manual dengan tombol** "Simpan naskah", seperti caption, aktif hanya kalau ada
   perubahan. Tidak memakai autosave. Peringatan sebelum meninggalkan halaman tidak dibuat.
4. **Template awal** saat dokumen kosong: "Script footage", "Brief testimoni", atau "Kosong".
   Template berupa JSON konstan; memilih template mengisi editor, belum menyimpan.
   - Script footage: judul "Script footage"; heading H2 per adegan `00:00–00:05 · Opening`,
     di bawahnya bullet Visual / Audio / Teks layar; dua adegan contoh.
   - Brief testimoni: judul "Brief testimoni"; H2 Tujuan, Narasumber, Pertanyaan (task list),
     Pesan kunci, Catatan teknis (lokasi, durasi, kebutuhan alat).
5. **Baca-saja** lewat `BlockEditor` dengan editor `editable: false` dan `NOTE_EXTENSIONS`,
   tanpa slash menu dan bubble menu. Tidak menambah dependensi.
6. **Teks antarmuka bawaan editor** (label slash menu, "words") dibiarkan berbahasa Inggris,
   karena mengubahnya berarti mengedit file hasil CLI. Placeholder dan judul diganti lewat props.

## Perubahan per file

### Database
- `packages/db/src/schema/planner.ts`: tambah `script: jsonb("script").$type<ContentScript>()`
  di `contentCard`. Tipe `ContentScript = { title: string; content: JSONContent }`; impor tipe
  `JSONContent` dari `@tiptap/core` hanya kalau `packages/db` boleh bergantung padanya.
  Kalau tidak, pakai `{ title: string; content: Record<string, unknown> }`.
- `pnpm --filter @workspace/db db:generate` menghasilkan migrasi `0012_*.sql`
  (`ALTER TABLE content_card ADD COLUMN script jsonb`). Periksa isinya sebelum migrate.

### Logika (`apps/admin/lib/kanban/`)
- `rules.ts`: `scriptSchema` (zod) dengan `title` string trim maks 200 karakter, `content`
  objek dengan `type: "doc"` dan `content` array opsional (passthrough), serta batas ukuran
  `JSON.stringify` ≤ 200 KB (pesan galat bahasa Indonesia). Dokumen tanpa teks dan tanpa judul
  disimpan sebagai `null`.
- `mutations.ts`: `saveScript(cardId, script, actor)`, mengikuti pola `saveCaption`
  (`lockCard`, `canEditContent`, `parse`, `update`).
- `types.ts` dan `queries.ts`: tambah `script: ContentScript | null` di data kartu.
- `script-templates.ts` (baru, data saja): dua template JSON di atas.

### Aksi
- `apps/admin/app/(app)/konten/actions.ts`: `saveScriptAction = action((user, cardId, script) => saveScript(...))`.

### UI
- `packages/ui/src/components/domain/script-editor.tsx` (baru, pembungkus):
  - `ScriptEditor`: `NotePage` dengan placeholder bahasa Indonesia, `key` untuk mengganti
    template, dan meneruskan `onChange`.
  - `ScriptViewer`: `useEditor({ editable: false, extensions: NOTE_EXTENSIONS, immediatelyRender: false })`
    di dalam `BlockEditor`, dibungkus `Suspense` seperti NotePage.
  - Pemilih template memakai `ToggleGroup` atau `Button` dari galeri.
- `apps/admin/app/(app)/konten/[id]/_script.tsx` (baru): state dirty, tombol simpan, toast
  "Naskah disimpan", dan `FieldError` untuk galat server. Dimuat dengan `next/dynamic`
  agar bundle Tiptap tidak membebani halaman lain.
- `apps/admin/app/(app)/konten/[id]/page.tsx`: `Frame` baru "Naskah & Brief" di kolom kiri,
  antara "Konten" (media) dan "Caption", dengan label "Terkunci sejak Review" seperti caption.
  Kalau tidak bisa diedit dan kosong, tampilkan "Belum ada naskah atau brief."
- Galeri (`_demo-editor.tsx`): ganti demo dengan `ScriptEditor` (pemilih template) dan
  `ScriptViewer` (baca-saja).

Wajib saat eksekusi: skill `frontend-design:frontend-design` sebelum menulis UI dan
`web-design-guidelines` pada hasilnya. Komponen yang dipakai hanya yang ada di galeri.

## Tes
- `rules.test.ts`: `scriptSchema` menerima template, menolak `type` selain `doc`, menolak
  dokumen lebih dari 200 KB, dan mengubah dokumen kosong menjadi `null`.
- `kanban.db.test.ts`: `saveScript` menyimpan di Draft, ditolak sejak Review, dan ditolak
  tanpa `kanban.isi`.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`.
- Cek di Chrome: pilih template, ubah, simpan, refresh (isi tetap), kartu tahap Review tampil
  baca-saja, mode gelap, dan lebar layar HP.

## Di luar cakupan
Riwayat versi naskah, komentar per blok, kolaborasi realtime, ekspor PDF/Word, tabel, unggah
gambar di dalam naskah, notifikasi saat naskah berubah, dan pencarian isi naskah.
