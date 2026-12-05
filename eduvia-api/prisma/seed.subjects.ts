import "dotenv/config";

const { PrismaClient } = await import('../src/generated/prisma/client.js');
const { PrismaPg } = await import('@prisma/adapter-pg');

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({ adapter });

const subjects = [
  { name: 'Matematika', code: 'MTH' },
  { name: 'Bahasa Inggris', code: 'ENG' },
  { name: 'Bahasa Indonesia', code: 'IND' },
  { name: 'IPA', code: 'SCI' },
  { name: 'IPS', code: 'SOC' },
  { name: 'Bahasa Arab', code: 'ARB' },
  { name: 'Informatika', code: 'INF' },
  { name: 'Sejarah', code: 'HIS' },
  { name: 'Geografi', code: 'GEO' },
  { name: 'Ekonomi', code: 'ECO' },
  { name: 'Seni Budaya', code: 'ART' },
  { name: 'Olahraga', code: 'PHE' },
];

async function main() {
  let inserted = 0;
  let skipped = 0;

  for (const s of subjects) {
    const existing = await prisma.subject.findFirst({
      where: { OR: [{ name: s.name }, { code: s.code }] },
    });

    if (existing) {
      skipped++;
      console.log(`Subjek sudah ada (lewati): ${s.name} (${s.code})`);
      continue;
    }

    await prisma.subject.create({
      data: {
        name: s.name,
        code: s.code,
        isActive: true,
      },
    });
    inserted++;
    console.log(`Subjek berhasil dibuat: ${s.name} (${s.code})`);
  }

  console.log(`\nSelesai: ${inserted} subjek baru, ${skipped} subjek dilewati (sudah ada).`);
}

main()
  .catch((e) => {
    console.error('Gagal menjalankan seed subjects:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
