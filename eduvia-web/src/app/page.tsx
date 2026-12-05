import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink font-sans">
      {/* Top Navigation */}
      <nav className="sticky top-0 z-40 border-b border-hairline bg-canvas/95 backdrop-blur">
        <div className="max-w-[1280px] mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-xl font-bold text-ink-deep tracking-tight">EduVia</span>
          </Link>
          <div className="hidden md:flex items-center gap-6 text-sm font-medium">
            <Link href="/" className="text-primary hover:text-primary-deep">Beranda</Link>
            <Link href="/tutor/search" className="text-primary hover:text-primary-deep">Cari Tutor</Link>
            <Link href="/orders" className="text-ink hover:text-primary">Pesanan</Link>
            <Link href="/chat" className="text-ink hover:text-primary">Chat</Link>
            <Link href="/profile" className="text-ink hover:text-primary">Profil</Link>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-medium text-ink hover:text-primary">Masuk</Link>
            <Link href="/register" className="px-5 py-2.5 bg-primary text-on-primary rounded-full text-sm font-medium hover:bg-primary-deep transition-colors">Daftar</Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-20 px-4 max-w-[1280px] mx-auto text-center">
        <h1 className="text-[36px] font-semibold leading-1.28 text-ink-deep mb-6">
          Temukan tutor terbaik untuk perjalanan belajar anak.
        </h1>
        <p className="text-lg text-charcoal mb-10 max-w-2xl mx-auto">
          Platform pencarian dan pemesanan tutor privat untuk anak. Temukan tutor
          berdasarkan mata pelajaran, lokasi, jadwal, dan tarif dengan verifikasi
          terjamin.
        </p>

        {/* Search Bar */}
        <div className="max-w-lg mx-auto surface-soft rounded-full border border-hairline p-1 inline-flex items-center gap-2 shadow-sm">
          <input
            type="text"
            placeholder="Cari mata pelajaran atau nama tutor"
            className="flex-1 bg-transparent border-none px-4 py-2 text-sm text-ink outline-none placeholder-stone"
          />
          <input
            type="text"
            placeholder="Kota atau area"
            className="flex-1 bg-transparent border-none px-4 py-2 text-sm text-ink outline-none placeholder-stone"
          />
          <select className="bg-transparent border-none px-4 py-2 text-sm text-ink outline-none placeholder-stone">
            <option>Semua jenjang</option>
          </select>
          <button className="bg-primary text-on-primary px-6 py-2 rounded-full text-sm font-medium hover:bg-primary-deep transition-colors">
            Cari
          </button>
        </div>
      </section>

      {/* Popular Categories */}
      <section className="py-16 px-4 bg-surface-soft">
        <div className="max-w-[1280px] mx-auto">
          <h2 className="text-[28px] font-semibold text-ink-deep mb-10">Kategori Populer</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {["Matematika", "Bahasa Inggris", "IPA", "Calistung"].map((cat) => (
              <div key={cat} className="bg-white p-6 rounded-card border border-hairline-soft text-center hover:border-primary transition-colors">
                <span className="text-lg font-medium text-ink-deep">{cat}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 px-4 max-w-[1280px] mx-auto">
        <h2 className="text-[28px] font-semibold text-ink-deep text-center mb-10">Cara Kerja EduVia</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { step: "1", title: "Cari Tutor", desc: "Pilih mata pelajaran, lokasi, dan jenjang yang sesuai." },
            { step: "2", title: "Pilih Jadwal", desc: "Tentukan waktu sesi belajar sesuai ketersediaan tutor." },
            { step: "3", title: "Booking & Bayar", desc: "Konfirmasi pesanan dan lanjutkan pembayaran." },
          ].map((item) => (
            <div key={item.step} className="text-center p-6 rounded-card border border-hairline-soft bg-white">
              <div className="bg-primary text-on-primary w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-4 text-sm font-bold">
                {item.step}
              </div>
              <h3 className="text-[20px] font-semibold text-ink-deep mb-2">{item.title}</h3>
              <p className="text-sm text-charcoal">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-hairline bg-surface-soft py-10 px-4">
        <div className="max-w-[1280px] mx-auto text-center">
          <span className="text-xl font-bold text-ink-deep">EduVia</span>
          <p className="text-sm text-stone mt-2">Platform pencarian dan pemesanan tutor privat untuk anak.</p>
          <p className="text-xs text-disabled-text mt-4">&copy; 2026 EduVia. Hak cipta dilindungi.</p>
        </div>
      </footer>
    </div>
  );
}
