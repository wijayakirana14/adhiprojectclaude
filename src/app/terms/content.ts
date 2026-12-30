// Statements here must match what the app does (PRD §5, §8). The owner decided on 2026-12-30 that purchases are not refunded.
import type { LegalDocument } from "@/components/LegalView";
import type { Locale } from "@/lib/i18n/config";

export const TERMS_UPDATED = "2026-12-30";

export const terms: Record<Locale, LegalDocument> = {
  id: {
    title: "Syarat layanan",
    updated: "Terakhir diperbarui:",
    intro:
      "Syarat ini berlaku saat Anda memakai RecordCraft, layanan web yang mengubah rekaman rapat menjadi transkrip, ringkasan, peta pikiran, dan daftar tugas. Dengan memakai layanan atau membeli paket, Anda menyetujui syarat ini.",
    sections: [
      {
        title: "Akun",
        body: ["Anda masuk dengan alamat email atau akun Google. Jaga akses ke email Anda, karena siapa pun yang bisa membukanya juga bisa masuk ke akun RecordCraft Anda."],
      },
      {
        title: "Paket dan pembayaran",
        body: [
          "Setiap akun mendapat kuota gratis setiap bulan. Paket berbayar menambah jam rekaman yang bisa diproses. Harga, jumlah jam, dan masa berlakunya tercantum di halaman Harga.",
          "Paket dibayar sekali di awal dan aktif setelah pembayaran kami terima. Tidak ada perpanjangan atau tagihan otomatis. Perubahan harga tidak memengaruhi paket yang sudah dibeli.",
          "Kuota yang belum dipakai hangus saat masa berlaku paket berakhir. Catatan yang sudah jadi tetap bisa dibuka.",
        ],
      },
      {
        id: "refund",
        title: "Pengembalian dana",
        body: [
          "Pembelian paket bersifat final. Kami tidak memberikan pengembalian dana, termasuk untuk kuota yang belum dipakai atau paket yang masa berlakunya sudah berakhir. Cobalah kuota gratis sebelum membeli.",
          "Rekaman yang gagal diproses tidak memotong kuota. Jika pembayaran Anda sudah berhasil tetapi paketnya belum aktif, hubungi kami supaya paketnya kami aktifkan.",
          "Ketentuan ini tidak mengurangi hak Anda sebagai konsumen menurut hukum yang berlaku di Indonesia.",
        ],
      },
      {
        title: "Rekaman Anda",
        body: [
          "Rekaman dan catatan tetap milik Anda. Anda mengizinkan kami memprosesnya hanya untuk menjalankan layanan, seperti dijelaskan di kebijakan privasi.",
          "Pastikan Anda berhak merekam dan mengunggah rekaman tersebut, dan para peserta sudah mengetahuinya.",
        ],
      },
      {
        title: "Hasil dari AI",
        body: ["Transkrip, ringkasan, peta pikiran, dan daftar tugas dibuat oleh AI dan bisa mengandung kesalahan. Periksa hasilnya sebelum dipakai untuk keputusan penting atau dokumen resmi."],
      },
      {
        title: "Pemakaian yang dilarang",
        body: ["Jangan memakai layanan untuk melanggar hukum, mengunggah rekaman tanpa hak, mencoba membuka data pengguna lain, atau mengganggu jalannya layanan. Kami dapat membatasi akun yang melanggar."],
      },
      {
        title: "Ketersediaan layanan",
        body: ["Kami berusaha menjaga layanan tetap berjalan, tetapi tidak menjamin layanan selalu tersedia tanpa gangguan. Unduh catatan yang penting dan simpan salinan rekaman Anda sendiri."],
      },
      {
        title: "Perubahan dan hukum yang berlaku",
        body: ["Jika syarat ini berubah, versi terbaru dan tanggalnya akan tampil di halaman ini. Syarat ini mengikuti hukum Indonesia."],
      },
    ],
    contactTitle: "Kontak",
    contactBody: "Untuk pertanyaan tentang paket, pembayaran, atau syarat ini, hubungi pengelola RecordCraft di",
    contactMissing: "Pengelola layanan ini belum mencantumkan alamat kontak.",
  },
  en: {
    title: "Terms of service",
    updated: "Last updated:",
    intro:
      "These terms apply when you use RecordCraft, a web service that turns meeting recordings into transcripts, summaries, mind maps and task lists. By using the service or buying a plan, you agree to them.",
    sections: [
      {
        title: "Your account",
        body: ["You sign in with an email address or a Google account. Protect access to your email, because anyone who can open it can also sign in to your RecordCraft account."],
      },
      {
        title: "Plans and payment",
        body: [
          "Every account gets a free quota each month. Paid plans add recording time. The Pricing page lists the price, hours and validity of each plan.",
          "Plans are paid once, in advance, and start once we receive your payment. Nothing renews or is charged automatically. Price changes don't affect plans you have already bought.",
          "Unused quota is lost when the plan ends. Finished notes stay available.",
        ],
      },
      {
        id: "refund",
        title: "Refunds",
        body: [
          "Plan purchases are final. We don't give refunds, including for unused quota or plans that have ended. Please try the free quota before you buy.",
          "Recordings that fail don't use any quota. If your payment went through but your plan isn't active, contact us and we will activate it.",
          "This doesn't limit your rights as a consumer under the laws that apply in Indonesia.",
        ],
      },
      {
        title: "Your recordings",
        body: [
          "Your recordings and notes remain yours. You allow us to process them only to run the service, as described in the privacy policy.",
          "Make sure you are allowed to record and upload them, and that the participants know.",
        ],
      },
      {
        title: "AI results",
        body: ["Transcripts, summaries, mind maps and task lists are made by AI and can contain mistakes. Check them before using them for important decisions or official documents."],
      },
      {
        title: "What isn't allowed",
        body: ["Don't use the service to break the law, upload recordings you have no right to, try to open other users' data, or disrupt the service. We may restrict accounts that do."],
      },
      {
        title: "Availability",
        body: ["We work to keep the service running but can't promise it will always be available without interruption. Download important notes and keep your own copy of your recordings."],
      },
      {
        title: "Changes and governing law",
        body: ["If these terms change, the latest version and its date will appear on this page. These terms follow the laws of Indonesia."],
      },
    ],
    contactTitle: "Contact",
    contactBody: "For questions about plans, payments or these terms, contact the operator of RecordCraft at",
    contactMissing: "The operator of this service hasn't set a contact address yet.",
  },
};
