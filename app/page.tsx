export default function Home() {
  return (
    <div className="flex flex-col min-h-full">
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-black/80 backdrop-blur-sm border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <span className="text-xl font-bold tracking-tight flex items-center gap-2">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
            BengkelKu
          </span>
          <nav className="flex items-center gap-6 text-sm font-medium">
            <a href="#services" className="hidden sm:block text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">Layanan</a>
            <a href="#about" className="hidden sm:block text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">Tentang</a>
            <a href="#contact" className="hidden sm:block text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">Kontak</a>
            <a href="/login" className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-1.5 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">Masuk</a>
            <a href="/signup" className="rounded-lg bg-orange-600 px-4 py-1.5 text-white hover:bg-orange-700 transition-colors">Daftar</a>
          </nav>
        </div>
      </header>

      <section className="relative flex flex-col items-center justify-center min-h-[90vh] px-4 text-center">
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-orange-50 to-white dark:from-orange-950/20 dark:to-black" />
        <div className="max-w-3xl mx-auto py-20">
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-extrabold tracking-tight leading-tight">
            Bengkel <span className="text-orange-600 dark:text-orange-400">Terpercaya</span>
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-zinc-600 dark:text-zinc-400 max-w-xl mx-auto leading-relaxed">
            Servis & perawatan kendaraan profesional dengan teknisi berpengalaman. 
            Harga transparan, hasil maksimal.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href="#contact"
              className="inline-flex h-12 items-center justify-center rounded-full bg-orange-600 px-8 text-sm font-semibold text-white shadow-sm hover:bg-orange-700 transition-colors"
            >
              Hubungi Kami
            </a>
            <a
              href="#services"
              className="inline-flex h-12 items-center justify-center rounded-full border border-zinc-300 dark:border-zinc-700 px-8 text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              Lihat Layanan
            </a>
          </div>
        </div>
      </section>

      <section id="services" className="py-24 px-4 bg-white dark:bg-black">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-center">Layanan Kami</h2>
          <p className="mt-4 text-zinc-500 dark:text-zinc-400 text-center max-w-lg mx-auto">
            Dari perawatan rutin hingga perbaikan besar, kami siap membantu.
          </p>
          <div className="mt-16 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { title: "Servis Rutin", desc: "Ganti oli, filter, busi, dan tune-up berkala untuk performa optimal." },
              { title: "Perbaikan Mesin", desc: "Diagnosa & perbaikan mesin bensin dan diesel dengan alat modern." },
              { title: "Kelistrikan", desc: "Perbaikan sistem kelistrikan, aki, alternator, starter, dan AC." },
              { title: "Kaki-kaki", desc: "Shockbreaker, ball joint, tie rod, dan spooring balancing." },
              { title: "Body & Cat", desc: "Perbaikan body, cat, dan anti karat untuk tampilan kendaraan." },
              { title: "Ganti Ban", desc: "Ban baru, vulkanisir, rotasi ban, dan tekanan angin." },
            ].map((service, i) => (
              <div
                key={i}
                className="group rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 hover:border-orange-300 dark:hover:border-orange-700 hover:shadow-sm transition-all"
              >
                <h3 className="text-lg font-semibold">{service.title}</h3>
                <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  {service.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="py-24 px-4 bg-zinc-50 dark:bg-zinc-900">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Kenapa Memilih Kami?</h2>
            <div className="mt-8 space-y-6">
              {[
                { title: "Teknisi Bersertifikat", desc: "Tim kami terdiri dari mekanik berpengalaman dengan sertifikasi resmi." },
                { title: "Garansi Servis", desc: "Setiap perbaikan dilindungi garansi untuk ketenangan Anda." },
                { title: "Harga Transparan", desc: "Biaya servis jelas tanpa biaya tersembunyi." },
                { title: "Alat Modern", desc: "Peralatan diagnostik terkini untuk hasil yang akurat." },
              ].map((item, i) => (
                <div key={i} className="flex gap-4">
                  <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 dark:bg-orange-900 text-orange-600 dark:text-orange-300">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  </span>
                  <div>
                    <h3 className="font-semibold">{item.title}</h3>
                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-orange-100 to-orange-50 dark:from-orange-950/30 dark:to-zinc-800 aspect-[4/3] flex items-center justify-center text-zinc-400 dark:text-zinc-600">
            <span className="text-4xl font-bold tracking-tight text-orange-300 dark:text-orange-700">BengkelKu</span>
          </div>
        </div>
      </section>

      <section id="contact" className="py-24 px-4 bg-white dark:bg-black">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Hubungi Kami</h2>
          <p className="mt-4 text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
            Punya pertanyaan atau ingin booking servis? Hubungi kami sekarang.
          </p>
          <div className="mt-10 grid sm:grid-cols-3 gap-6 text-left">
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Telepon</p>
              <p className="mt-2 text-lg font-semibold">(021) 1234-5678</p>
            </div>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Alamat</p>
              <p className="mt-2 text-sm leading-relaxed">
                Jl. Raya Bengkel No. 123<br />
                Jakarta, Indonesia
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Jam Buka</p>
              <p className="mt-2 text-sm leading-relaxed">
                Senin - Sabtu: 08:00 - 18:00<br />
                Minggu: 09:00 - 15:00
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-zinc-200 dark:border-zinc-800 py-8 px-4">
        <div className="max-w-6xl mx-auto text-center text-sm text-zinc-400">
          &copy; {new Date().getFullYear()} BengkelKu. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
