import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding candidates...');

  // President candidates
  const presidentCandidates = [
    { name: 'Mahamudur Rahman Mahim', position: 'president' },
    { name: 'Shosi Rani', position: 'president' },
    { name: 'Ihotashab Imtiaz', position: 'president' },
  ];

  // Secretary candidates
  const secretaryCandidates = [
    { name: 'Ridrom Ghosh', position: 'secretary' },
    { name: 'Kamrunnahar Jannat', position: 'secretary' },
  ];

  for (const candidate of [...presidentCandidates, ...secretaryCandidates]) {
    await prisma.candidate.upsert({
      where: { id: 0 }, // won't match, forces create
      update: {},
      create: candidate,
    }).catch(async () => {
      // If upsert fails, just create
      const existing = await prisma.candidate.findFirst({
        where: { name: candidate.name, position: candidate.position },
      });
      if (!existing) {
        await prisma.candidate.create({ data: candidate });
      }
    });
  }

  // Simpler approach: just ensure candidates exist
  for (const candidate of [...presidentCandidates, ...secretaryCandidates]) {
    const existing = await prisma.candidate.findFirst({
      where: { name: candidate.name, position: candidate.position },
    });
    if (!existing) {
      await prisma.candidate.create({ data: candidate });
      console.log(`Created candidate: ${candidate.name} (${candidate.position})`);
    } else {
      console.log(`Candidate already exists: ${candidate.name} (${candidate.position})`);
    }
  }

  console.log('Seeding complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
