import "dotenv/config";
import bcrypt from 'bcrypt';

const { PrismaClient } = await import('../src/generated/prisma/client.js');
const { PrismaPg } = await import('@prisma/adapter-pg');

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  // 1. Admin (idempotent)
  const adminEmail = 'admin@eduvia.com';
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });
  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await prisma.user.create({
      data: {
        name: 'Administrator',
        email: adminEmail,
        password: hashedPassword,
        role: 'ADMIN',
        isActive: true,
      },
    });
    console.log('Admin berhasil dibuat:', adminEmail);
  } else {
    console.log('Admin sudah ada:', adminEmail);
  }

  // 2. Pengguna seeker (orang tua) contoh
  const seekers = [
    { name: 'Siti Rahayu', email: 'siti@mail.com', password: 'password123' },
    { name: 'Bambang Santoso', email: 'bambang@mail.com', password: 'password123' },
    { name: 'Dewi Lestari', email: 'dewi@mail.com', password: 'password123' },
  ];

  const createdSeekers = [];
  for (const s of seekers) {
    const existing = await prisma.user.findUnique({ where: { email: s.email } });
    let user = existing;
    if (!user) {
      const hashed = await bcrypt.hash(s.password, 10);
      user = await prisma.user.create({
        data: {
          name: s.name,
          email: s.email,
          password: hashed,
          role: 'PENCARI',
          isActive: true,
        },
      });
      console.log('Seeker dibuat:', s.email);
    }
    createdSeekers.push(user);
  }

  // 3. Pengguna pengajar contoh
  const teachers = [
    { name: 'Budi Setiawan', email: 'budi@mail.com', password: 'password123' },
    { name: 'Anisa Rahma', email: 'anisa@mail.com', password: 'password123' },
    { name: 'Rizal Firmansyah', email: 'rizal@mail.com', password: 'password123' },
  ];

  const createdTeachers = [];
  for (const t of teachers) {
    const existing = await prisma.user.findUnique({ where: { email: t.email } });
    let user = existing;
    if (!user) {
      const hashed = await bcrypt.hash(t.password, 10);
      user = await prisma.user.create({
        data: {
          name: t.name,
          email: t.email,
          password: hashed,
          role: 'PENGAJAR',
          isActive: true,
        },
      });
      console.log('Pengajar dibuat:', t.email);
    }
    createdTeachers.push(user);
  }

  // 4. Seed data bookings (idempotent berdasarkan kombinasi seeker+teacher+subject+scheduleAt)
  const bookings = [
    {
      seeker: createdSeekers[0],
      teacher: createdTeachers[0],
      status: 'PENDING',
      subject: 'Matematika',
      scheduleAt: new Date('2026-12-08T08:00:00+07:00'),
    },
    {
      seeker: createdSeekers[0],
      teacher: createdTeachers[1],
      status: 'CONFIRMED',
      subject: 'Bahasa Inggris',
      scheduleAt: new Date('2026-12-09T10:00:00+07:00'),
    },
    {
      seeker: createdSeekers[1],
      teacher: createdTeachers[0],
      status: 'COMPLETED',
      subject: 'Matematika',
      scheduleAt: new Date('2026-12-05T08:00:00+07:00'),
    },
    {
      seeker: createdSeekers[1],
      teacher: createdTeachers[2],
      status: 'CANCELLED',
      subject: 'IPA',
      scheduleAt: new Date('2026-12-06T14:00:00+07:00'),
    },
    {
      seeker: createdSeekers[2],
      teacher: createdTeachers[1],
      status: 'PENDING',
      subject: 'Bahasa Inggris',
      scheduleAt: new Date('2026-12-10T16:00:00+07:00'),
    },
    {
      seeker: createdSeekers[2],
      teacher: createdTeachers[2],
      status: 'CONFIRMED',
      subject: 'IPA',
      scheduleAt: new Date('2026-12-11T09:00:00+07:00'),
    },
    {
      seeker: createdSeekers[0],
      teacher: createdTeachers[2],
      status: 'PENDING',
      subject: 'IPA',
      scheduleAt: new Date('2026-12-12T11:00:00+07:00'),
    },
  ];

  let inserted = 0;
  for (const b of bookings) {
    const existing = await prisma.booking.findFirst({
      where: {
        seekerId: b.seeker.id,
        teacherId: b.teacher.id,
        subject: b.subject,
        scheduleAt: b.scheduleAt,
      },
    });
    if (!existing) {
      await prisma.booking.create({
        data: {
          seekerId: b.seeker.id,
          teacherId: b.teacher.id,
          status: b.status,
          subject: b.subject,
          scheduleAt: b.scheduleAt,
        },
      });
      inserted++;
    }
  }

  console.log(`Booking berhasil di-seed: ${inserted} data baru (${bookings.length} total referensi)`);
}

main()
  .catch((e) => {
    console.error('Gagal menjalankan seed bookings:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
