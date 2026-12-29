// Statements here must match what the app does (PRD §11, §12, §17). Change them together,
// including when the AI or email provider changes, and update PRIVACY_UPDATED.
import type { Locale } from "@/lib/i18n/config";

export const PRIVACY_UPDATED = "2026-12-29";

interface Policy {
  title: string;
  updated: string;
  intro: string;
  sections: { title: string; items?: [string, string][]; body?: string[] }[];
  contactTitle: string;
  contactBody: string;
  contactMissing: string;
}

export const privacy: Record<Locale, Policy> = {
  id: {
    title: "Kebijakan privasi",
    updated: "Terakhir diperbarui:",
    intro:
      "RecordCraft mengubah rekaman rapat menjadi transkrip, ringkasan, peta pikiran, dan daftar tugas. Halaman ini menjelaskan data apa yang kami simpan, siapa yang ikut memprosesnya, dan cara meminta penghapusannya.",
    sections: [
      {
        title: "Data yang kami simpan",
        items: [
          ["Akun", "alamat email Anda, waktu akun dibuat, dan waktu terakhir masuk."],
          ["Rekaman", "file audio yang Anda unggah, beserta nama, ukuran, dan durasinya."],
          ["Hasil", "transkrip, ringkasan, peta pikiran, dan daftar tugas yang dibuat dari rekaman."],
          ["Catatan layanan", "jumlah pemakaian, status pemrosesan, dan riwayat email yang kami kirim kepada Anda."],
          ["Paket", "paket yang pernah aktif, harga, masa berlaku, pemakaian kuota, dan catatan singkat tentang pembayarannya."],
          ["Chat bantuan", "pesan yang Anda kirim di chat bantuan beserta balasannya."],
        ],
      },
      {
        title: "Masuk dengan Google",
        body: [
          "Jika Anda memilih masuk dengan Google, kami hanya meminta alamat email akun tersebut dan memakainya untuk mengenali akun RecordCraft Anda. Kami tidak meminta akses ke Gmail, Drive, Kalender, atau kontak Anda, dan tidak menyimpan token akses Google.",
          "Data dari Google tidak kami jual, tidak dipakai untuk iklan, dan tidak dikirim ke penyedia AI.",
        ],
      },
      {
        title: "Cara kami memakai data",
        body: [
          "Data dipakai untuk memproses rekaman, menampilkan hasilnya kepada Anda, mengirim email masuk dan pemberitahuan, serta menjaga layanan tetap berjalan. Kami tidak menjual data Anda dan tidak menampilkan iklan.",
        ],
      },
      {
        title: "Pihak yang ikut memproses data",
        items: [
          ["Groq", "menerima audio untuk ditranskripsi."],
          ["SumoPod AI", "menerima teks transkrip untuk membuat ringkasan, peta pikiran, dan daftar tugas, lalu meneruskannya ke penyedia model AI yang kami pilih."],
          ["n8n", "saat Anda memakai chat bantuan, meneruskan pesan, alamat email, dan paket Anda. Isi rekaman dan catatan Anda tidak ikut dikirim."],
          ["SumoPod AI (chat bantuan)", "menerima isi percakapan dan nama paket untuk menyusun jawaban, lalu meneruskannya ke penyedia model AI yang kami pilih. Alamat email Anda tidak kami sertakan."],
          ["Telegram", "hanya saat percakapan diteruskan ke tim kami, menerima pesan, alamat email, dan paket Anda, serta balasan dari tim."],
          ["Resend", "mengirim email kami, sehingga menerima alamat email Anda dan isi email, termasuk judul catatan atau nama file."],
          ["Google", "hanya jika Anda memilih masuk dengan Google."],
          ["Penyedia server", "aplikasi dan datanya berada di server sewaan di Jakarta, Indonesia."],
        ],
        body: [
          "Sebagian penyedia ini dapat memproses data di luar Indonesia. Penyimpanan data di pihak mereka mengikuti kebijakan privasi masing-masing.",
        ],
      },
      {
        title: "Siapa yang bisa melihat catatan Anda",
        body: [
          "Di dalam aplikasi, catatan hanya bisa dibuka dari akun Anda. Panel admin menampilkan data pemrosesan, seperti email, nama file, dan status, tetapi tidak menampilkan isi catatan.",
          "Percakapan di chat bantuan dibaca oleh tim kami saat diteruskan kepada mereka.",
          "Pengelola server secara teknis memiliki akses ke tempat data disimpan. Akses itu hanya dipakai untuk pemeliharaan, perbaikan masalah, backup, atau memenuhi permintaan Anda.",
        ],
      },
      {
        title: "Lama penyimpanan dan backup",
        body: [
          "Rekaman dan hasilnya disimpan sampai Anda menghapus catatannya di aplikasi atau meminta penghapusan. Tidak ada penghapusan otomatis. Setelah catatan dihapus, kami tetap menyimpan angka pemakaian, seperti durasi audio, dan riwayat email, tanpa isi catatan. Percakapan chat bantuan disimpan sampai Anda meminta penghapusannya.",
          "Kami membuat backup harian dan menyimpan tujuh backup terbaru di server, serta dapat menyimpan salinan terpisah untuk pemulihan. Data yang dihapus dapat tetap ada di backup sampai backup tersebut diganti atau dihapus.",
        ],
      },
      {
        title: "Permintaan Anda",
        body: [
          "Anda dapat menghapus catatan sendiri di aplikasi. Untuk salinan, perbaikan, atau penghapusan akun dan data lainnya, hubungi kontak di bawah. Kirimkan dari alamat email yang dipakai di RecordCraft supaya kami bisa memastikan pemiliknya.",
        ],
      },
      {
        title: "Rekaman yang memuat orang lain",
        body: ["Rekaman rapat biasanya memuat suara orang lain. Pastikan Anda berhak merekam dan mengunggahnya, dan para peserta sudah mengetahuinya."],
      },
      {
        title: "Keamanan",
        body: [
          "Koneksi ke situs dienkripsi dengan HTTPS. Kode dan tautan masuk hanya berlaku sekali selama 10 menit. Tidak ada sistem yang sepenuhnya bebas risiko, jadi pertimbangkan hal ini sebelum mengunggah rekaman yang sangat rahasia.",
        ],
      },
      {
        title: "Cookie",
        body: [
          "Kami memakai cookie untuk menjaga Anda tetap masuk (hingga 30 hari), mengamankan proses masuk dengan Google, dan mengingat pilihan bahasa. Pilihan tema disimpan di browser Anda. Kami tidak memakai cookie iklan atau pelacakan.",
        ],
      },
      {
        title: "Perubahan kebijakan",
        body: ["Jika kebijakan ini berubah, versi terbaru dan tanggalnya akan ditampilkan di halaman ini."],
      },
    ],
    contactTitle: "Kontak",
    contactBody: "Untuk pertanyaan atau permintaan tentang data Anda, hubungi pengelola RecordCraft di",
    contactMissing: "Alamat kontak belum diatur oleh pengelola layanan ini.",
  },
  en: {
    title: "Privacy policy",
    updated: "Last updated:",
    intro:
      "RecordCraft turns meeting recordings into a transcript, a summary, a mind map and action items. This page explains what data we store, who else processes it, and how to ask for it to be deleted.",
    sections: [
      {
        title: "Data we store",
        items: [
          ["Account", "your email address, when the account was created and when you last signed in."],
          ["Recordings", "the audio files you upload, with their name, size and duration."],
          ["Results", "the transcript, summary, mind map and action items made from each recording."],
          ["Service records", "usage totals, processing status and a history of the emails we send you."],
          ["Plans", "the plans you have had, with their price, period, quota use and a short note about the payment."],
          ["Help chat", "the messages you send in the help chat and the replies to them."],
        ],
      },
      {
        title: "Signing in with Google",
        body: [
          "If you choose to sign in with Google, we ask only for that account's email address and use it to recognise your RecordCraft account. We don't ask for access to your Gmail, Drive, Calendar or contacts, and we don't store Google access tokens.",
          "We don't sell data received from Google, use it for advertising, or send it to AI providers.",
        ],
      },
      {
        title: "How we use data",
        body: [
          "We use data to process recordings, show you the results, send sign-in and notification emails, and keep the service running. We don't sell your data or show ads.",
        ],
      },
      {
        title: "Who else processes data",
        items: [
          ["Groq", "receives the audio to transcribe it."],
          ["SumoPod AI", "receives the transcript text to create the summary, mind map and action items, and passes it to the AI model provider we choose."],
          ["n8n", "when you use the help chat, passes on your message, email address and plan. The content of your recordings and notes is not sent."],
          ["SumoPod AI (help chat)", "receives the conversation and the plan name to write an answer, and passes them to the AI model provider we choose. We don't include your email address."],
          ["Telegram", "only when a conversation is passed to our team, receives your message, email address and plan, and the team's replies."],
          ["Resend", "delivers our emails, so it receives your email address and the email's content, including note titles or file names."],
          ["Google", "only if you choose to sign in with Google."],
          ["Server provider", "the app and its data are on a rented server in Jakarta, Indonesia."],
        ],
        body: ["Some of these providers may process data outside Indonesia. How long they keep it is governed by their own privacy policies."],
      },
      {
        title: "Who can see your notes",
        body: [
          "Inside the app, notes can only be opened from your account. The admin panel shows processing data, such as email address, file name and status, but not the content of notes.",
          "Our team reads help chat conversations that are passed on to them.",
          "The people who run the server technically have access to where the data is stored. That access is used only for maintenance, fixing problems, backups, or carrying out your requests.",
        ],
      },
      {
        title: "Retention and backups",
        body: [
          "Recordings and results are kept until you delete the note in the app or ask us to delete it. There is no automatic deletion. After a note is deleted we still keep usage figures, such as audio length, and the email history, without the note's content. Help chat conversations are kept until you ask us to delete them.",
          "We make a daily backup and keep the seven most recent on the server, and may keep a separate copy for recovery. Deleted data can remain in a backup until that backup is replaced or deleted.",
        ],
      },
      {
        title: "Your requests",
        body: [
          "You can delete notes yourself in the app. For a copy, a correction, or the deletion of your account and other data, use the contact below. Please write from the address you use with RecordCraft so we can confirm the data is yours.",
        ],
      },
      {
        title: "Recordings that include other people",
        body: ["Meeting recordings usually include other people's voices. Make sure you are allowed to record and upload them, and that the participants know."],
      },
      {
        title: "Security",
        body: [
          "Connections to the site are encrypted with HTTPS. Sign-in codes and links work once and expire after 10 minutes. No system is entirely free of risk, so consider this before uploading highly confidential recordings.",
        ],
      },
      {
        title: "Cookies",
        body: [
          "We use cookies to keep you signed in (for up to 30 days), to secure Google sign-in, and to remember your language. Your theme choice is stored in your browser. We don't use advertising or tracking cookies.",
        ],
      },
      {
        title: "Changes to this policy",
        body: ["If this policy changes, the latest version and its date will appear on this page."],
      },
    ],
    contactTitle: "Contact",
    contactBody: "For questions or requests about your data, contact the operator of RecordCraft at",
    contactMissing: "The operator of this service hasn't set a contact address yet.",
  },
};
