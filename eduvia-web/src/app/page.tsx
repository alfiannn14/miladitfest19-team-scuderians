import Link from "next/link";
import { Navbar } from "@/components/navbar";
import Footer from "@/components/footer";
import { ROUTES } from "@/lib/routes";

const CATEGORIES = [
  "Matematika",
  "Bahasa Inggris",
  "IPA",
  "Bahasa Indonesia",
  "Calistung",
  "Fisika",
  "Kimia",
  "Ekonomi",
];

const FEATURES = [
  {
    title: "Pengajar Terverifikasi",
    desc: "Setiap pengajar melewati proses verifikasi dokumen dan identitas.",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    ),
  },
  {
    title: "Tarif Transparan",
    desc: "Lihat tarif per jam dan estimasi biaya sebelum memesan.",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    ),
  },
  {
    title: "Jadwal Fleksibel",
    desc: "Pilih tanggal dan jam sesi sesuai ketersediaan pengajar.",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
      />
    ),
  },
  {
    title: "Dekat dengan Anda",
    desc: "Sistem memilihkan pengajar terdekat sesuai lokasi Anda.",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M17.657 16.657L13.414 12.414m-6.828 4.243L10.586 12.9m.05-8.95a7.5 7.5 0 100 15 7.5 7.5 0 000-15z"
      />
    ),
  },
];

const STEPS = [
  { step: "1", title: "Cari Pengajar", desc: "Pilih mata pelajaran, jenjang, dan aktifkan lokasi Anda." },
  { step: "2", title: "Pilih Jadwal", desc: "Tentukan waktu sesi belajar sesuai ketersediaan pengajar." },
  { step: "3", title: "Kirim Permintaan", desc: "Konfirmasi pesanan dan tunggu persetujuan pengajar." },
];

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-hairline bg-gradient-to-b from-primary-soft to-canvas">
          <div className="mx-auto max-w-[1280px] px-4 py-20 md:py-28">
            <div className="mx-auto max-w-3xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-hairline bg-surface px-3 py-1 text-xs font-semibold text-primary shadow-elevation-1">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                Pengajar terverifikasi untuk anak Anda
              </span>
              <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight text-ink-deep md:text-5xl">
                Temukan pengajar terbaik untuk perjalanan belajar anak.
              </h1>
              <p className="mx-auto mt-5 max-w-2xl text-lg text-steel">
                Platform pencarian dan pemesanan sesi belajar privat dengan pengajar
                terverifikasi. Pilih mata pelajaran, jenjang, dan lokasi Anda — sistem
                memilihkan pengajar terdekat yang sesuai.
              </p>

              {/* Search preview */}
              <div className="mx-auto mt-9 max-w-2xl rounded-panel border border-hairline bg-surface p-2 shadow-elevation-2">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="flex flex-1 items-center gap-2 rounded-lg px-3 py-2.5 text-left">
                    <Icon>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                      />
                    </Icon>
                    <span className="text-sm text-stone">
                      Cari mata pelajaran atau nama pengajar
                    </span>
                  </div>
                  <Link
                    href={ROUTES.pencari.cari}
                    className="inline-flex h-12 items-center justify-center rounded-full bg-primary px-7 text-sm font-semibold text-on-primary shadow-elevation-1 transition-colors hover:bg-primary-deep"
                  >
                    Cari Pengajar
                  </Link>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-steel">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" /> Verifikasi dokumen
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" /> Tanpa biaya tersembunyi
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" /> Jadwal fleksibel
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-[1280px] px-4 py-16 md:py-20">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="rounded-card border border-hairline-soft bg-surface p-6 shadow-elevation-1 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-elevation-2"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <Icon>{f.icon}</Icon>
                </div>
                <h3 className="mt-4 text-base font-semibold text-ink-deep">{f.title}</h3>
                <p className="mt-2 text-sm text-steel">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Categories */}
        <section className="border-y border-hairline bg-surface">
          <div className="mx-auto max-w-[1280px] px-4 py-16 md:py-20">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight text-ink-deep">
                Kategori Mata Pelajaran
              </h2>
              <p className="mt-3 text-steel">
                Temukan pengajar untuk kebutuhan belajar anak, dari SD hingga SMA/SMK.
              </p>
            </div>
            <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {CATEGORIES.map((cat) => (
                <Link
                  key={cat}
                  href={ROUTES.pencari.cari}
                  className="flex items-center justify-center rounded-card border border-hairline bg-canvas px-4 py-5 text-center text-sm font-medium text-ink transition-colors hover:border-primary hover:text-primary"
                >
                  {cat}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-[1280px] px-4 py-16 md:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-ink-deep">
              Cara Kerja EduVia
            </h2>
            <p className="mt-3 text-steel">
              Tiga langkah sederhana untuk memulai sesi belajar.
            </p>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="relative rounded-card border border-hairline-soft bg-surface p-7 text-center shadow-elevation-1"
              >
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-primary text-sm font-bold text-on-primary">
                  {item.step}
                </div>
                <h3 className="mt-4 text-lg font-semibold text-ink-deep">{item.title}</h3>
                <p className="mt-2 text-sm text-steel">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Verified CTA band */}
        <section className="mx-auto max-w-[1280px] px-4 pb-20">
          <div className="overflow-hidden rounded-feature bg-ink-deep px-6 py-12 md:px-12 md:py-16">
            <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
              <div className="max-w-xl">
                <h2 className="text-2xl font-bold text-white md:text-3xl">
                  Belajar lebih percaya diri bersama pengajar terverifikasi.
                </h2>
                <p className="mt-3 text-sm text-disabled-text md:text-base">
                  Ribuan orang tua menemukan pengajar yang tepat melalui EduVia setiap
                  bulan. Mulai pencarian Anda sekarang.
                </p>
              </div>
              <Link
                href={ROUTES.pencari.cari}
                className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-primary px-7 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-deep"
              >
                Cari Pengajar
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}