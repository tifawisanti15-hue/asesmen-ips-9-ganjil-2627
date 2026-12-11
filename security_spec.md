# Spesifikasi Keamanan Firestore CERDAS IPS

## 1. Invarian Data
1. Semua dokumen (`users`, `assessments`, `students`, `submissions`) wajib milik guru yang terautentikasi (`email_verified == true`) atau admin aplikasi (`tifawisanti15@guru.smp.belajar.id`).
2. `assessments` hanya boleh dibuat dan diubah oleh `teacherUid == request.auth.uid`, dengan batas maksimal `mcQuestions.size() <= 45`, `essayQuestions.size() <= 10`, `mcMaxScore == 40`, `essayMaxScore == 30`, `totalMaxScore == 70`.
3. `students` hanya boleh dibaca, dibuat, diubah, atau dihapus oleh guru pemilik (`teacherUid == request.auth.uid`).
4. `submissions` wajib mereferensikan `assessmentId` dan `studentId` yang benar-benar ada (`exists()`) dan keduanya milik `request.auth.uid` sehingga mencegah data peserta didik tertukar atau yatim.
5. `mcScore` dibatasi `0 <= mcScore <= 40`, `essayScore` dibatasi `0 <= essayScore <= 30`, `totalScore` dibatasi `0 <= totalScore <= 70`, dan `finalGrade` dibatasi `0 <= finalGrade <= 100`.
6. Field `id`, `teacherUid`, dan `createdAt` bersifat imutabel setelah pembuatan dokumen; timestamp `createdAt` dan `updatedAt` wajib sama dengan `request.time`.

## 2. Daftar Uji Penetrasi ("Dirty Dozen" Payloads)
1. **Unauthenticated Read/Write**: Membaca/menulis `/students/{id}` tanpa `request.auth` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Membuat dokumen dengan `email_verified: false` -> `PERMISSION_DENIED`.
3. **Cross-Teacher Read (`get` & `list`)**: Guru B membaca `/submissions/{id}` milik Guru A -> `PERMISSION_DENIED`.
4. **Cross-Teacher Query Scraping (`list`)**: Guru B menjalankan query tanpa filter `where('teacherUid', '==', uidB)` -> `PERMISSION_DENIED`.
5. **Identity Spoofing on Create**: Guru B membuat `student` dengan `teacherUid: uidA` -> `PERMISSION_DENIED`.
6. **Shadow / Ghost Field Injection**: Mengirim `isAdmin: true` atau field tak terdaftar pada `students` -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Menggunakan ID dokumen > 128 karakter atau karakter ilegal (`../admin`) -> `PERMISSION_DENIED`.
8. **Score Inflation Attack**: Mengirim `mcScore: 99`, `essayScore: 50`, atau `finalGrade: 150` pada `submissions` -> `PERMISSION_DENIED`.
9. **Orphan Submission Injection**: Mengirim `submission` dengan `studentId` atau `assessmentId` yang tidak ada atau milik guru lain -> `PERMISSION_DENIED`.
10. **Immutable Field Mutation**: Mengubah `teacherUid`, `createdAt`, atau `studentId` saat `update` -> `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Mengirim `createdAt` atau `updatedAt` manual yang tidak sama dengan `request.time` -> `PERMISSION_DENIED`.
12. **PII Cross-Read on Users**: Guru B membaca `/users/{uidA}` yang memuat email/NIP Guru A -> `PERMISSION_DENIED`.
