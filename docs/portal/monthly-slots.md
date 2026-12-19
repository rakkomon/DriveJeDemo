# Monthly slots · Slot bulanan

School administrators use /portal/monthly-slots. The previous /portal/requests route redirects there. Run npm run portal:local -- --scenario metro-demo for fictional data.

Pentadbir sekolah menggunakan /portal/monthly-slots. Laluan lama /portal/requests menghala ke halaman ini. Jalankan npm run portal:local -- --scenario metro-demo untuk data contoh.

## Allocation · Kuota

Each school sets one total across packages for each starting month, from the current Malaysian month through the next five. Unset months are closed. A total equal to secured bookings plus live holds stops further bookings. Opening or increasing capacity requires reserving those places outside all other sales channels. The portal cannot sync walk-ins. Staff confirm the student's agreement before moving a secured booking. Existing lesson dates and class assignments stay unchanged.

Sekolah menetapkan satu kuota untuk semua pakej bagi bulan semasa di Malaysia dan lima bulan berikutnya. Bulan tanpa kuota belum dibuka. Tempahan baharu terhenti apabila jumlah slot yang disahkan dan ditahan mencapai kuota. Sekolah perlu mengasingkan slot daripada saluran lain apabila membuka atau menambah kuota. Portal tidak menyegerakkan tempahan di kaunter. Kakitangan mengesahkan persetujuan pelajar sebelum memindahkan tempahan yang disahkan. Tarikh latihan dan penempatan kelas kekal sama.

## Integration · Penyepaduan

This branch covers the portal only. Before a live rollout, connect student checkout, migrate earlier requests and retire the old decision endpoints together. No receipt files are stored by this dashboard. The school-scoped API includes learner names and must stay staff-only.

Cawangan ini hanya meliputi portal. Sebelum pelancaran, sambungkan aliran bayaran pelajar, pindahkan permohonan terdahulu dan hentikan API keputusan lama serentak. Papan pemuka ini tidak menyimpan fail resit. API sekolah mengandungi nama pelajar dan hanya untuk kakitangan.

- schools/{schoolId}/months/{YYYY-MM} → slots, revision, updatedAt, places[enrolmentId] = { status, holdExpiresAt? }
- enrolments/{enrolmentId} → schoolId, month, slotStatus, holdExpiresAt?, firstStagePaid
- held → 60 minutes / 60 minit
- secured → receipt submitted / resit dihantar
- firstStagePaid → payment recorded / bayaran direkodkan

Update the month and enrolment in the same Firestore transaction. Recheck capacity at write time and increment the month revision. Never revive an expired hold without reclaiming capacity.

Kemas kini bulan dan pendaftaran dalam transaksi Firestore yang sama. Semak semula kuota semasa menyimpan dan naikkan nombor semakan bulan. Slot yang tamat tempoh mesti ditempah semula.
