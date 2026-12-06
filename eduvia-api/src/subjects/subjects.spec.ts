import { Test } from '@nestjs/testing';
import { SubjectCatalogService } from './subjects.service.js';
import { PrismaService } from '../prisma.service.js';

async function createService(prisma: any) {
  const module = await Test.createTestingModule({
    providers: [
      SubjectCatalogService,
      { provide: PrismaService, useValue: prisma },
    ],
  }).compile();

  return module.get(SubjectCatalogService);
}

describe('SubjectCatalogService', () => {
  it('mengembalikan mata pelajaran aktif urut abjad', async () => {
    const prisma = {
      subject: {
        findMany: vi.fn().mockResolvedValue([
          { id: 's1', name: 'Bahasa Indonesia' },
          { id: 's2', name: 'Matematika' },
        ]),
      },
    };
    const service = await createService(prisma);

    const result = await service.listSubjects();

    expect(prisma.subject.findMany).toHaveBeenCalledWith({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
    expect(result).toEqual({
      data: [
        { id: 's1', name: 'Bahasa Indonesia' },
        { id: 's2', name: 'Matematika' },
      ],
    });
  });
});
