import {
  PrismaClient,
  Role,
  ChatRoomType,
  LeaveType,
  LeaveStatus,
  AttendanceStatus,
} from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // ── Groups ────────────────────────────────────────────────
  const brandAlpha = await prisma.brand.upsert({
    where: { name: 'Alpha Corp' },
    update: {},
    create: { name: 'Alpha Corp', description: 'Main operations group' },
  });

  const brandBeta = await prisma.brand.upsert({
    where: { name: 'Beta Studios' },
    update: {},
    create: { name: 'Beta Studios', description: 'Creative and design group' },
  });

  // ── Hash helper ───────────────────────────────────────────
  const hash = (p: string) => bcrypt.hash(p, 12);
  const [adminPasswordHash, managerPasswordHash, employeePasswordHash] = await Promise.all([
    hash('Admin1234!'),
    hash('Manager1234!'),
    hash('Employee1234!'),
  ]);

  // ── Tier 1 — Global Admin ─────────────────────────────────
  await prisma.user.upsert({
    where: { email: 'admin@platform.dev' },
    update: { passwordHash: adminPasswordHash },
    create: {
      email: 'admin@platform.dev',
      passwordHash: adminPasswordHash,
      firstName: 'Global',
      lastName: 'Admin',
      role: Role.TIER1_GLOBAL_ADMIN,
      jobTitle: 'Platform Administrator',
    },
  });

  // ── Tier 2 — Group Admins ────────────────────────────────
  const managerAlpha = await prisma.user.upsert({
    where: { email: 'manager@alpha.dev' },
    update: { passwordHash: managerPasswordHash },
    create: {
      email: 'manager@alpha.dev',
      passwordHash: managerPasswordHash,
      firstName: 'Sarah',
      lastName: 'Mitchell',
      role: Role.TIER2_BRAND_MANAGER,
      jobTitle: 'Head of HR',
      brandId: brandAlpha.id,
    },
  });

  const managerBeta = await prisma.user.upsert({
    where: { email: 'manager@beta.dev' },
    update: { passwordHash: managerPasswordHash },
    create: {
      email: 'manager@beta.dev',
      passwordHash: managerPasswordHash,
      firstName: 'James',
      lastName: 'Porter',
      role: Role.TIER2_BRAND_MANAGER,
      jobTitle: 'Group Admin',
      brandId: brandBeta.id,
    },
  });

  // ── Tier 3 — Standard Employees (Alpha Corp) ─────────────
  await prisma.user.upsert({
    where: { email: 'alice@alpha.dev' },
    update: { passwordHash: employeePasswordHash },
    create: {
      email: 'alice@alpha.dev',
      passwordHash: employeePasswordHash,
      firstName: 'Alice',
      lastName: 'Johnson',
      role: Role.TIER3_EMPLOYEE,
      jobTitle: 'Software Developer',
      brandId: brandAlpha.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'bob@alpha.dev' },
    update: { passwordHash: employeePasswordHash },
    create: {
      email: 'bob@alpha.dev',
      passwordHash: employeePasswordHash,
      firstName: 'Bob',
      lastName: 'Chen',
      role: Role.TIER3_EMPLOYEE,
      jobTitle: 'Sales Representative',
      brandId: brandAlpha.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'charlie@alpha.dev' },
    update: { passwordHash: employeePasswordHash },
    create: {
      email: 'charlie@alpha.dev',
      passwordHash: employeePasswordHash,
      firstName: 'Charlie',
      lastName: 'Davis',
      role: Role.TIER3_EMPLOYEE,
      jobTitle: 'DevOps Engineer',
      brandId: brandAlpha.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'diana@alpha.dev' },
    update: { passwordHash: employeePasswordHash },
    create: {
      email: 'diana@alpha.dev',
      passwordHash: employeePasswordHash,
      firstName: 'Diana',
      lastName: 'Evans',
      role: Role.TIER3_EMPLOYEE,
      jobTitle: 'Marketing Specialist',
      brandId: brandAlpha.id,
    },
  });

  // ── Tier 3 — Standard Employees (Beta Studios) ────────────
  await prisma.user.upsert({
    where: { email: 'carol@beta.dev' },
    update: { passwordHash: employeePasswordHash },
    create: {
      email: 'carol@beta.dev',
      passwordHash: employeePasswordHash,
      firstName: 'Carol',
      lastName: 'Davis',
      role: Role.TIER3_EMPLOYEE,
      jobTitle: 'UI Designer',
      brandId: brandBeta.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'frank@beta.dev' },
    update: { passwordHash: employeePasswordHash },
    create: {
      email: 'frank@beta.dev',
      passwordHash: employeePasswordHash,
      firstName: 'Frank',
      lastName: 'Garcia',
      role: Role.TIER3_EMPLOYEE,
      jobTitle: 'Backend Developer',
      brandId: brandBeta.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'grace@beta.dev' },
    update: { passwordHash: employeePasswordHash },
    create: {
      email: 'grace@beta.dev',
      passwordHash: employeePasswordHash,
      firstName: 'Grace',
      lastName: 'Kim',
      role: Role.TIER3_EMPLOYEE,
      jobTitle: 'Product Designer',
      brandId: brandBeta.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'henry@beta.dev' },
    update: { passwordHash: employeePasswordHash },
    create: {
      email: 'henry@beta.dev',
      passwordHash: employeePasswordHash,
      firstName: 'Henry',
      lastName: 'Martinez',
      role: Role.TIER3_EMPLOYEE,
      jobTitle: 'QA Engineer',
      brandId: brandBeta.id,
    },
  });

  // ── Default chat rooms for Alpha Corp ─────────────────────
  const alphaAnnouncements = await prisma.chatRoom.upsert({
    where: { id: `announce-${brandAlpha.id}` },
    update: {},
    create: {
      id: `announce-${brandAlpha.id}`,
      name: 'Announcements',
      type: ChatRoomType.ANNOUNCEMENT,
      isDefault: true,
      brandId: brandAlpha.id,
    },
  });

  const alphaGeneral = await prisma.chatRoom.upsert({
    where: { id: `general-${brandAlpha.id}` },
    update: {},
    create: {
      id: `general-${brandAlpha.id}`,
      name: 'General',
      type: ChatRoomType.GENERAL,
      isDefault: true,
      brandId: brandAlpha.id,
    },
  });

  // ── Default chat rooms for Beta Studios ───────────────────
  const betaAnnouncements = await prisma.chatRoom.upsert({
    where: { id: `announce-${brandBeta.id}` },
    update: {},
    create: {
      id: `announce-${brandBeta.id}`,
      name: 'Announcements',
      type: ChatRoomType.ANNOUNCEMENT,
      isDefault: true,
      brandId: brandBeta.id,
    },
  });

  const betaGeneral = await prisma.chatRoom.upsert({
    where: { id: `general-${brandBeta.id}` },
    update: {},
    create: {
      id: `general-${brandBeta.id}`,
      name: 'General',
      type: ChatRoomType.GENERAL,
      isDefault: true,
      brandId: brandBeta.id,
    },
  });

  // ── Get all employees for each group ────────────────────
  const alphaEmployees = await prisma.user.findMany({
    where: { brandId: brandAlpha.id },
    select: { id: true },
  });

  const betaEmployees = await prisma.user.findMany({
    where: { brandId: brandBeta.id },
    select: { id: true },
  });

  // ── Add all group users to their group's chat rooms ──────
  for (const user of alphaEmployees) {
    for (const room of [alphaAnnouncements, alphaGeneral]) {
      await prisma.chatRoomMember.upsert({
        where: { chatRoomId_userId: { chatRoomId: room.id, userId: user.id } },
        update: {},
        create: { chatRoomId: room.id, userId: user.id },
      });
    }
  }

  for (const user of betaEmployees) {
    for (const room of [betaAnnouncements, betaGeneral]) {
      await prisma.chatRoomMember.upsert({
        where: { chatRoomId_userId: { chatRoomId: room.id, userId: user.id } },
        update: {},
        create: { chatRoomId: room.id, userId: user.id },
      });
    }
  }

  // ── Sample welcome messages ────────────────────────────────
  const alphaMessage = await prisma.message.findFirst({
    where: { chatRoomId: alphaAnnouncements.id },
  });
  if (!alphaMessage) {
    await prisma.message.create({
      data: {
        content: '🎉 Welcome to Alpha Corp! This channel is for official announcements.',
        chatRoomId: alphaAnnouncements.id,
        senderId: managerAlpha.id,
      },
    });
  }

  const betaMessage = await prisma.message.findFirst({
    where: { chatRoomId: betaAnnouncements.id },
  });
  if (!betaMessage) {
    await prisma.message.create({
      data: {
        content: '🎨 Welcome to Beta Studios! This channel is for official announcements.',
        chatRoomId: betaAnnouncements.id,
        senderId: managerBeta.id,
      },
    });
  }

  // ── Global Work Policy ────────────────────────────────────
  // A single global default (09:00–17:00, 8h, Mon–Fri, 22 leave days).
  const existingPolicy = await prisma.workPolicy.findFirst({ where: { brandId: null } });
  if (!existingPolicy) {
    await prisma.workPolicy.create({ data: {} });
  }

  // ── Departments ───────────────────────────────────────────
  const deptDefs: { brandId: string; names: string[] }[] = [
    { brandId: brandAlpha.id, names: ['Engineering', 'Sales', 'Marketing'] },
    { brandId: brandBeta.id, names: ['Design', 'Engineering', 'Quality'] },
  ];
  const deptByKey = new Map<string, string>(); // `${brandId}:${name}` -> id
  for (const def of deptDefs) {
    for (const name of def.names) {
      const dept = await prisma.department.upsert({
        where: { brandId_name: { brandId: def.brandId, name } },
        update: {},
        create: { name, brandId: def.brandId },
      });
      deptByKey.set(`${def.brandId}:${name}`, dept.id);
    }
  }

  // Map a job title to a department name within a group.
  const deptForJob = (brandId: string, jobTitle: string | null): string | undefined => {
    const t = (jobTitle ?? '').toLowerCase();
    const has = (n: string) => deptByKey.get(`${brandId}:${n}`);
    if (/(design|ui|product)/.test(t)) return has('Design') ?? has('Engineering');
    if (/(qa|quality)/.test(t)) return has('Quality') ?? has('Engineering');
    if (/sales/.test(t)) return has('Sales');
    if (/marketing/.test(t)) return has('Marketing');
    if (/(developer|devops|engineer|backend)/.test(t)) return has('Engineering');
    return has('Engineering') ?? has('Design');
  };

  // ── Assign departments + manager hierarchy + ensure active ─
  const brandManagerId: Record<string, string> = {
    [brandAlpha.id]: managerAlpha.id,
    [brandBeta.id]: managerBeta.id,
  };
  const employees = await prisma.user.findMany({
    where: { role: Role.TIER3_EMPLOYEE, brandId: { not: null } },
  });
  for (const emp of employees) {
    await prisma.user.update({
      where: { id: emp.id },
      data: {
        isActive: true, // heal any account locked by the old leave-approval bug
        departmentId: deptForJob(emp.brandId!, emp.jobTitle),
        managerId: brandManagerId[emp.brandId!],
      },
    });
  }
  // Department heads sit in their group's first department.
  await prisma.user.update({
    where: { id: managerAlpha.id },
    data: { isActive: true, departmentId: deptByKey.get(`${brandAlpha.id}:Sales`) },
  });
  await prisma.user.update({
    where: { id: managerBeta.id },
    data: { isActive: true, departmentId: deptByKey.get(`${brandBeta.id}:Design`) },
  });

  // ── Attendance history + leave (reset & regenerate demo data) ─
  // Dates use UTC-midnight of the calendar day to match the app's date key
  // (see lib/workhours.ts) — avoids @db.Date off-by-one bugs.
  {
    const randInt = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));
    const dayKey = (d: Date) => new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const atMinutes = (day: Date, minutes: number) => new Date(day.getTime() + minutes * 60000);

    const today = dayKey(new Date());
    const allWorkers = await prisma.user.findMany({
      where: { role: { not: Role.TIER1_GLOBAL_ADMIN } },
      select: { id: true },
    });

    // Reset demo data so dashboards are always coherent on (re)seed.
    await prisma.attendanceRecord.deleteMany({});
    await prisma.leaveRequest.deleteMany({});

    // ── Leave requests first, so attendance can skip approved-leave days ──
    const mkDate = (offsetDays: number) => new Date(today.getTime() + offsetDays * 86400000);
    const alice = await prisma.user.findUnique({ where: { email: 'alice@alpha.dev' } });
    const bob = await prisma.user.findUnique({ where: { email: 'bob@alpha.dev' } });
    const grace = await prisma.user.findUnique({ where: { email: 'grace@beta.dev' } });
    const henry = await prisma.user.findUnique({ where: { email: 'henry@beta.dev' } });

    const leaves = [
      // On leave today
      grace && {
        userId: grace.id, brandId: grace.brandId!, type: LeaveType.VACATION,
        status: LeaveStatus.APPROVED, startDate: mkDate(-1), endDate: mkDate(2),
        reason: 'Family trip', reviewedBy: managerBeta.id, reviewedAt: new Date(),
      },
      // Upcoming approved
      alice && {
        userId: alice.id, brandId: alice.brandId!, type: LeaveType.VACATION,
        status: LeaveStatus.APPROVED, startDate: mkDate(10), endDate: mkDate(14),
        reason: 'Annual vacation', reviewedBy: managerAlpha.id, reviewedAt: new Date(),
      },
      // Pending requests (awaiting review)
      bob && {
        userId: bob.id, brandId: bob.brandId!, type: LeaveType.SICK,
        status: LeaveStatus.PENDING, startDate: mkDate(3), endDate: mkDate(4),
        reason: 'Medical appointment',
      },
      henry && {
        userId: henry.id, brandId: henry.brandId!, type: LeaveType.PERSONAL,
        status: LeaveStatus.PENDING, startDate: mkDate(5), endDate: mkDate(5),
        reason: 'Personal matters',
      },
    ].filter(Boolean) as Parameters<typeof prisma.leaveRequest.create>[0]['data'][];

    for (const data of leaves) {
      await prisma.leaveRequest.create({ data });
    }
    console.log('Seeded demo leave requests.');

    // Days a user is on APPROVED leave — keep attendance out of these.
    const onLeaveDays = new Set<string>();
    for (const l of leaves) {
      if (l.status !== LeaveStatus.APPROVED) continue;
      for (let t = (l.startDate as Date).getTime(); t <= (l.endDate as Date).getTime(); t += 86400000) {
        onLeaveDays.add(`${l.userId}:${t}`);
      }
    }

    // ── 21 calendar days of attendance history (weekdays only, ~88% present) ──
    for (let back = 21; back >= 0; back--) {
      const day = new Date(today.getTime() - back * 86400000);
      const dow = day.getUTCDay();
      if (dow === 0 || dow === 6) continue; // skip weekends

      for (const w of allWorkers) {
        if (onLeaveDays.has(`${w.id}:${day.getTime()}`)) continue; // on leave → not present
        const present = Math.random() < 0.88;
        if (!present) continue; // no record => counts as absent

        const inMin = randInt(505, 595); // 08:25–09:55
        const status = inMin > 570 ? AttendanceStatus.LATE : AttendanceStatus.PRESENT;

        // Today: ~40% still on the clock (no checkout) so "present now" is live.
        const stillIn = back === 0 && Math.random() < 0.4;
        const outMin = randInt(990, 1140); // 16:30–19:00
        const checkIn = atMinutes(day, inMin);
        const checkOut = stillIn ? null : atMinutes(day, outMin);
        const workedMinutes = checkOut ? outMin - inMin : null;
        const earlyDeparture = checkOut ? outMin < 1020 : false;

        await prisma.attendanceRecord.create({
          data: { userId: w.id, date: day, checkIn, checkOut, status, workedMinutes, earlyDeparture },
        });
      }
    }
    console.log('Seeded attendance history.');
  }

  console.log('Seed complete.');
  console.log('');
  console.log('━━━ Test Accounts ━━━');
  console.log('');
  console.log('  🌐 Tier 1 — Global Admin');
  console.log('     admin@platform.dev   / Admin1234!');
  console.log('');
  console.log('  🏢 Alpha Corp — Group Admin');
  console.log('     manager@alpha.dev    / Manager1234!');
  console.log('');
  console.log('  🏢 Alpha Corp — Employees');
  console.log('     alice@alpha.dev      / Employee1234!   (Software Developer)');
  console.log('     bob@alpha.dev        / Employee1234!   (Sales Representative)');
  console.log('     charlie@alpha.dev    / Employee1234!   (DevOps Engineer)');
  console.log('     diana@alpha.dev      / Employee1234!   (Marketing Specialist)');
  console.log('');
  console.log('  🎨 Beta Studios — Group Admin');
  console.log('     manager@beta.dev     / Manager1234!');
  console.log('');
  console.log('  🎨 Beta Studios — Employees');
  console.log('     carol@beta.dev       / Employee1234!   (UI Designer)');
  console.log('     frank@beta.dev       / Employee1234!   (Backend Developer)');
  console.log('     grace@beta.dev       / Employee1234!   (Product Designer)');
  console.log('     henry@beta.dev       / Employee1234!   (QA Engineer)');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
