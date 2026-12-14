import { sql } from 'drizzle-orm';
import { db, sql as connection } from './index.js';
import { academies, academyUsers, bookings, instructors, monthlySlots } from './schema.js';
import { getRollingMonths, monthToDateString } from '../lib/months.js';
import { hashPassword } from '../lib/passwords.js';
import { monthSchema } from '../lib/validation.js';

const DEMO_ADMIN_PASSWORD = 'DriveJeDemo!2026';

type AcademySeed = typeof academies.$inferInsert;
type InstructorSeed = typeof instructors.$inferInsert;
type SlotSeed = typeof monthlySlots.$inferInsert;
type BookingSeed = typeof bookings.$inferInsert;

const academySeeds: AcademySeed[] = [
  {
    name: 'Memandu Cemerlang Academy',
    city: 'PJ',
    state: 'Selangor',
    description: 'Synthetic academy profile for the DriveJe demonstration prototype.',
    licenseTypes: ['PDL', 'CDL'],
    heroImage: '/assets/heroes/academy-1.svg',
    badgeTag: 'popular',
    isVerified: true,
    priceMinSen: 120000,
    priceMaxSen: 165000,
    ratingAvg: '4.8',
    ratingCount: 324,
    passRatePct: 92,
    yearsOperating: 18,
    studentsTrained: 14200,
    daysToFirstLesson: 7,
  },
  {
    name: 'Sinar Maju Driving School',
    city: 'Kuala Lumpur',
    state: 'Wilayah Persekutuan',
    description: 'Synthetic academy profile with fictional instructors and display statistics.',
    licenseTypes: ['PDL', 'CDL'],
    heroImage: '/assets/heroes/academy-2.svg',
    badgeTag: 'top_rated',
    isVerified: true,
    priceMinSen: 110000,
    priceMaxSen: 150000,
    ratingAvg: '4.6',
    ratingCount: 412,
    passRatePct: 90,
    yearsOperating: 22,
    studentsTrained: 21800,
    daysToFirstLesson: 5,
  },
  {
    name: 'Bestari Motor Academy',
    city: 'Puchong',
    state: 'Selangor',
    description: 'Synthetic PDL and motorcycle training profile for demonstration use.',
    licenseTypes: ['PDL', 'Moto'],
    heroImage: '/assets/heroes/academy-3.svg',
    badgeTag: 'best_price',
    isVerified: true,
    priceMinSen: 85000,
    priceMaxSen: 130000,
    ratingAvg: '4.5',
    ratingCount: 208,
    passRatePct: 88,
    yearsOperating: 12,
    studentsTrained: 8600,
    daysToFirstLesson: 9,
  },
  {
    name: 'Selatan Driving Academy',
    city: 'Johor Bahru',
    state: 'Johor',
    description: 'Synthetic southern-region academy used only for prototype testing.',
    licenseTypes: ['PDL', 'CDL'],
    heroImage: '/assets/heroes/academy-4.svg',
    badgeTag: null,
    isVerified: false,
    priceMinSen: 98000,
    priceMaxSen: 142000,
    ratingAvg: '4.4',
    ratingCount: 176,
    passRatePct: 86,
    yearsOperating: 10,
    studentsTrained: 7200,
    daysToFirstLesson: 11,
  },
  {
    name: 'Mutiara Jaya Driving School',
    city: 'George Town',
    state: 'Pulau Pinang',
    description: 'Synthetic island-city driving academy with fictional display data.',
    licenseTypes: ['PDL', 'Moto'],
    heroImage: '/assets/heroes/academy-5.svg',
    badgeTag: 'popular',
    isVerified: true,
    priceMinSen: 92000,
    priceMaxSen: 138000,
    ratingAvg: '4.7',
    ratingCount: 265,
    passRatePct: 91,
    yearsOperating: 15,
    studentsTrained: 11300,
    daysToFirstLesson: 6,
  },
  {
    name: 'Timur Cemerlang Academy',
    city: 'Kuantan',
    state: 'Pahang',
    description: 'Synthetic east-coast academy for monthly-slot demonstration scenarios.',
    licenseTypes: ['PDL', 'CDL'],
    heroImage: '/assets/heroes/academy-6.svg',
    badgeTag: null,
    isVerified: true,
    priceMinSen: 89000,
    priceMaxSen: 126000,
    ratingAvg: '4.3',
    ratingCount: 119,
    passRatePct: 84,
    yearsOperating: 8,
    studentsTrained: 5100,
    daysToFirstLesson: 13,
  },
  {
    name: 'Borneo Roadcraft Academy',
    city: 'Kota Kinabalu',
    state: 'Sabah',
    description: 'Synthetic multi-licence academy profile with local placeholder artwork.',
    licenseTypes: ['PDL', 'CDL', 'Moto'],
    heroImage: '/assets/heroes/academy-7.svg',
    badgeTag: 'top_rated',
    isVerified: true,
    priceMinSen: 105000,
    priceMaxSen: 158000,
    ratingAvg: '4.8',
    ratingCount: 301,
    passRatePct: 93,
    yearsOperating: 17,
    studentsTrained: 13700,
    daysToFirstLesson: 8,
  },
  {
    name: 'Utara SafeDrive Academy',
    city: 'Alor Setar',
    state: 'Kedah',
    description: 'Synthetic northern-region academy created for the DriveJe demo.',
    licenseTypes: ['PDL'],
    heroImage: '/assets/heroes/academy-8.svg',
    badgeTag: 'best_price',
    isVerified: false,
    priceMinSen: 78000,
    priceMaxSen: 115000,
    ratingAvg: '4.2',
    ratingCount: 94,
    passRatePct: 82,
    yearsOperating: 6,
    studentsTrained: 3900,
    daysToFirstLesson: 14,
  },
];

const instructorNames = [
  'Encik Roslan',
  'Puan Siti',
  'Mr Chong',
  'Cik Aina',
  'Encik Kumar',
  'Puan Lim',
];

async function seed(): Promise<void> {
  const months = getRollingMonths().map((month) => monthSchema.parse(month));
  const passwordHashes = await Promise.all(academySeeds.map(() => hashPassword(DEMO_ADMIN_PASSWORD)));

  const counts = await db.transaction(async (tx) => {
    await tx.execute(sql`
      TRUNCATE TABLE bookings, sessions, academy_users, instructors, monthly_slots, academies
      RESTART IDENTITY CASCADE
    `);

    const insertedAcademies = await tx.insert(academies).values(
      academySeeds.map((academy, index) => ({
        ...academy,
        createdAt: new Date(Date.now() - (academySeeds.length - index) * 86_400_000),
      })),
    ).returning({ id: academies.id });

    const instructorValues: InstructorSeed[] = [];
    const slotValues: SlotSeed[] = [];
    const userValues: (typeof academyUsers.$inferInsert)[] = [];
    const bookingValues: BookingSeed[] = [];

    insertedAcademies.forEach((academy, academyIndex) => {
      for (let instructorIndex = 0; instructorIndex < 3; instructorIndex += 1) {
        instructorValues.push({
          academyId: academy.id,
          name: instructorNames[(academyIndex + instructorIndex) % instructorNames.length] ?? 'Synthetic Instructor',
          initials: `S${academyIndex + 1}${instructorIndex + 1}`,
          ratingAvg: ['4.9', '4.8', '4.7'][instructorIndex] ?? '4.7',
          ratingCount: 70 + academyIndex * 10 + instructorIndex * 7,
          years: 6 + instructorIndex * 3,
          languages: instructorIndex === 0 ? ['BM', 'English'] : instructorIndex === 1 ? ['BM'] : ['English', 'Mandarin'],
          sortOrder: instructorIndex,
        });
      }

      months.forEach((month, monthIndex) => {
        const scenario = (monthIndex + academyIndex) % 6;
        if (scenario === 3) return;

        const capacity = scenario === 1 ? 2 : scenario === 2 ? 0 : scenario === 4 ? 8 : scenario === 5 ? 12 : 10;
        slotValues.push({
          academyId: academy.id,
          month: monthToDateString(month),
          capacity,
        });

        if (scenario === 1) {
          for (let bookingIndex = 0; bookingIndex < 2; bookingIndex += 1) {
            const sequence = academyIndex * 2 + bookingIndex + 1;
            bookingValues.push({
              academyId: academy.id,
              month: monthToDateString(month),
              studentName: `Synthetic Student ${String(sequence).padStart(3, '0')}`,
              phone: `+60120000${String(sequence).padStart(3, '0')}`,
              email: `student${String(sequence).padStart(3, '0')}@example.test`,
              licenseType: academySeeds[academyIndex]?.licenseTypes?.[0] ?? 'PDL',
              transmission: bookingIndex === 0 ? 'AUTO' : 'MANUAL',
              status: bookingIndex === 0 ? 'pending' : 'confirmed',
            });
          }
        }
      });

      userValues.push({
        academyId: academy.id,
        email: `admin${academyIndex + 1}@driveje.test`,
        passwordHash: passwordHashes[academyIndex] ?? '',
      });
    });

    await tx.insert(instructors).values(instructorValues);
    await tx.insert(monthlySlots).values(slotValues);
    await tx.insert(academyUsers).values(userValues);
    await tx.insert(bookings).values(bookingValues);

    return {
      academies: insertedAcademies.length,
      instructors: instructorValues.length,
      monthlySlots: slotValues.length,
      bookings: bookingValues.length,
      academyUsers: userValues.length,
      sessions: 0,
    };
  });

  console.log(JSON.stringify({
    event: 'seed_completed',
    counts,
    rollingMonths: months,
    passwordAlgorithm: 'argon2id',
  }));
}

try {
  await seed();
} catch (error) {
  const errorType = error instanceof Error ? error.name : 'UnknownError';
  const errorCode = typeof error === 'object' && error !== null && 'code' in error
    ? String(error.code)
    : undefined;
  console.error(JSON.stringify({ event: 'seed_failed', errorType, errorCode }));
  process.exitCode = 1;
} finally {
  await connection.end();
}
