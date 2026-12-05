import { Test } from '@nestjs/testing';
import { HttpStatus } from '@nestjs/common';
import { RegisterService } from './register.service.js';
import { UploadthingService } from './uploadthing/uploadthing.service.js';
import { PrismaService } from '../../prisma.service.js';

function makePrisma(overrides: Record<string, any> = {}) {
  const _tx: Record<string, any> = {
    user: { create: vi.fn() },
    teacherProfile: { create: vi.fn() },
    verificationSubmission: { create: vi.fn() },
    verificationDocument: { createManyAndReturn: vi.fn() },
    ...overrides.tx,
  };

  const prisma: Record<string, any> = {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    teacherProfile: { create: vi.fn() },
    verificationSubmission: { create: vi.fn() },
    verificationDocument: { createManyAndReturn: vi.fn() },
    refreshToken: { create: vi.fn() },
    $transaction: vi.fn(async (_fn: Function) => _fn(_tx)),
    ...overrides.prisma,
  };
  return { prisma };
}

function makeUploadthing(overrides: Record<string, any> = {}) {
  return {
    uploadFile: vi.fn(async (buffer: Buffer, fileName: string) => ({
      key: `ut_${fileName}`,
      url: `https://ut.example.com/f/${fileName}`,
      name: fileName,
      size: buffer.length,
    })),
    deleteFiles: vi.fn(async () => ({ success: true, deletedCount: 0 })),
    ...overrides,
  } as any;
}

function pdfBuffer(name = 'ijazah.pdf') {
  return Buffer.concat([
    Buffer.from('%PDF-1.4\n%'),
    Buffer.alloc(1000),
    Buffer.from(name, 'utf8'),
  ]);
}

function jpgBuffer(name = 'sertifikat.jpg') {
  return Buffer.concat([
    Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
    Buffer.alloc(1000),
    Buffer.from(name, 'utf8'),
  ]);
}

function txtBuffer() {
  return Buffer.from('ini bukan pdf atau jpg');
}

describe('RegisterService', () => {
  let service: RegisterService;
  let prisma: any;
  let uploadthing: any;

  beforeEach(async () => {
    const { prisma: p } = makePrisma();
    prisma = p;
    uploadthing = makeUploadthing();

    const module = await Test.createTestingModule({
      providers: [
        RegisterService,
        { provide: PrismaService, useValue: p },
        { provide: UploadthingService, useValue: uploadthing },
      ],
    }).compile();

    service = module.get(RegisterService);
  });

  const basePencariBody = {
    name: 'Ratna',
    email: 'ratna@mail.com',
    password: 'rahasia123',
    role: 'PENCARI',
  };

  describe('role validation', () => {
    it('menolak role ADMIN dengan ROLE_NOT_ALLOWED', async () => {
      await expect(
        service.register({ body: { ...basePencariBody, role: 'ADMIN' }, files: { ijazah: [], sertifikat: [] }, contentType: 'application/json' }),
      ).rejects.toMatchObject({ code: 'ROLE_NOT_ALLOWED', status: HttpStatus.UNPROCESSABLE_ENTITY });
    });

    it('menolak role yang tidak dikenal dengan ROLE_NOT_ALLOWED', async () => {
      await expect(
        service.register({ body: { ...basePencariBody, role: 'SUPERADMIN' }, files: { ijazah: [], sertifikat: [] }, contentType: 'application/json' }),
      ).rejects.toMatchObject({ code: 'ROLE_NOT_ALLOWED' });
    });
  });

  describe('PENCARI (JSON)', () => {
    it('berhasil mendaftarkan PENCARI', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({
        id: 'clx9u1',
        name: 'Ratna',
        email: 'ratna@mail.com',
        role: 'PENCARI',
        isActive: true,
        createdAt: new Date('2026-11-23T05:00:00Z'),
      });

      const res = await service.register({
        body: basePencariBody,
        files: { ijazah: [], sertifikat: [] },
        contentType: 'application/json',
      });

      expect(res.data.user.role).toBe('PENCARI');
      expect(res.data.accessToken).toBeDefined();
      expect(res.data.refreshToken).toBeDefined();
      expect(res.data.expiresIn).toBe(900);
      expect(res.data.teacherProfile).toBeUndefined();
      expect(res.data.verificationSubmission).toBeUndefined();
      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ role: 'PENCARI', isActive: true }),
        }),
      );
    });

    it('menolak PENCARI yang mengirim teacherType dengan VALIDATION_ERROR', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(
        service.register({
          body: { ...basePencariBody, teacherType: 'UMUM' },
          files: { ijazah: [], sertifikat: [] },
          contentType: 'application/json',
        }),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    });

    it('menolak PENCARI yang mengirim ijazah dengan VALIDATION_ERROR', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(
        service.register({
          body: { ...basePencariBody, ijazah: 'dummy' },
          files: { ijazah: [], sertifikat: [] },
          contentType: 'application/json',
        }),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    });
  });

  describe('email duplicate', () => {
    it('mengembalikan EMAIL_ALREADY_USED (409) untuk email yang sudah ada', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'existing' });
      await expect(
        service.register({ body: basePencariBody, files: { ijazah: [], sertifikat: [] }, contentType: 'application/json' }),
      ).rejects.toMatchObject({ code: 'EMAIL_ALREADY_USED', status: HttpStatus.CONFLICT });
    });
  });

  describe('PENGAJAR (multipart)', () => {
    const basePengajarBody = {
      name: 'Rizky Pratama, S.Pd',
      email: 'rizky@mail.com',
      password: 'rahasia123',
      role: 'PENGAJAR',
    };

    beforeEach(() => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.$transaction.mockImplementation(async (_fn: Function) => {
        const tx = {
          user: { create: vi.fn().mockResolvedValue({
            id: 'clx9u2', name: 'Rizky Pratama, S.Pd', email: 'rizky@mail.com',
            role: 'PENGAJAR', isActive: true,
            createdAt: new Date('2026-11-23T05:05:00Z'),
          }) },
          teacherProfile: { create: vi.fn().mockResolvedValue({ id: 'clx9t1', verificationStatus: 'MENUNGGU_PENINJAUAN' }) },
          verificationSubmission: { create: vi.fn().mockResolvedValue({ id: 'clx9v1', status: 'MENUNGGU_PENINJAUAN', submittedAt: new Date('2026-11-23T05:05:00Z') }) },
          verificationDocument: { createManyAndReturn: vi.fn().mockResolvedValue([]) },
        };
        return _fn(tx);
      });
    });

    it('berhasil mendaftarkan PENGAJAR dengan 1 ijazah + 2 sertifikat', async () => {
      const ijazah = { fieldname: 'ijazah', originalname: 'ijazah.pdf', mimetype: 'application/pdf', size: 1048576, buffer: pdfBuffer('ijazah.pdf') };
      const s1 = { fieldname: 'sertifikat', originalname: 's1.pdf', mimetype: 'application/pdf', size: 524288, buffer: pdfBuffer('s1.pdf') };
      const s2Jpg = { fieldname: 'sertifikat', originalname: 's2.jpg', mimetype: 'image/jpeg', size: 786432, buffer: jpgBuffer('s2.jpg') };

      prisma.$transaction.mockImplementation(async (_fn: Function) => {
        const tx = {
          user: { create: vi.fn().mockResolvedValue({
            id: 'clx9u2', name: 'Rizky Pratama, S.Pd', email: 'rizky@mail.com',
            role: 'PENGAJAR', isActive: true,
            createdAt: new Date('2026-11-23T05:05:00Z'),
          }) },
          teacherProfile: { create: vi.fn().mockResolvedValue({ id: 'clx9t1', verificationStatus: 'MENUNGGU_PENINJAUAN' }) },
          verificationSubmission: { create: vi.fn().mockResolvedValue({ id: 'clx9v1', status: 'MENUNGGU_PENINJAUAN', submittedAt: new Date('2026-11-23T05:05:00Z') }) },
          verificationDocument: { createManyAndReturn: vi.fn().mockResolvedValue([
            { id: 'clx9d1', type: 'IJAZAH', fileName: 'ijazah.pdf', mimeType: 'application/pdf', sizeBytes: 1048576 },
            { id: 'clx9d2', type: 'SERTIFIKAT', fileName: 's1.pdf', mimeType: 'application/pdf', sizeBytes: 524288 },
            { id: 'clx9d3', type: 'SERTIFIKAT', fileName: 's2.jpg', mimeType: 'image/jpeg', sizeBytes: 786432 },
          ]) },
        };
        return _fn(tx);
      });

      const res = await service.register({
        body: basePengajarBody,
        files: { ijazah: [ijazah], sertifikat: [s1, s2Jpg] },
        contentType: 'multipart/form-data; boundary=something',
      });

      expect(res.data.user.role).toBe('PENGAJAR');
      expect(res.data.teacherProfile?.verificationStatus).toBe('MENUNGGU_PENINJAUAN');
      expect(res.data.verificationSubmission?.status).toBe('MENUNGGU_PENINJAUAN');
      expect(res.data.verificationSubmission?.documents).toHaveLength(3);
      expect(uploadthing.uploadFile).toHaveBeenCalledTimes(3);
    });

    it('menolak PENGAJAR tanpa ijazah dengan IJAZAH_REQUIRED', async () => {
      await expect(
        service.register({
          body: basePengajarBody,
          files: { ijazah: [], sertifikat: [] },
          contentType: 'multipart/form-data; boundary=something',
        }),
      ).rejects.toMatchObject({ code: 'IJAZAH_REQUIRED' });
    });

    it('menolak PENGAJAR yang mengirim JSON (bukan multipart) dengan IJAZAH_REQUIRED', async () => {
      await expect(
        service.register({
          body: basePengajarBody,
          files: { ijazah: [], sertifikat: [] },
          contentType: 'application/json',
        }),
      ).rejects.toMatchObject({ code: 'IJAZAH_REQUIRED' });
    });

    it('menolak lebih dari 1 ijazah dengan VALIDATION_ERROR', async () => {
      const ijazahFiles = [
        { fieldname: 'ijazah', originalname: 'a.pdf', mimetype: 'application/pdf', size: 100, buffer: pdfBuffer('a.pdf') },
        { fieldname: 'ijazah', originalname: 'b.pdf', mimetype: 'application/pdf', size: 100, buffer: pdfBuffer('b.pdf') },
      ];
      await expect(
        service.register({
          body: basePengajarBody,
          files: { ijazah: ijazahFiles, sertifikat: [] },
          contentType: 'multipart/form-data; boundary=something',
        }),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    });

    it('menolak lebih dari 5 sertifikat dengan VALIDATION_ERROR', async () => {
      const sertifikat = Array.from({ length: 6 }, (_, i) => ({
        fieldname: 'sertifikat',
        originalname: `s${i}.pdf`,
        mimetype: 'application/pdf',
        size: 100,
        buffer: pdfBuffer(`s${i}.pdf`),
      }));
      const ijazah = { fieldname: 'ijazah', originalname: 'i.pdf', mimetype: 'application/pdf', size: 100, buffer: pdfBuffer() };
      await expect(
        service.register({
          body: basePengajarBody,
          files: { ijazah: [ijazah], sertifikat },
          contentType: 'multipart/form-data; boundary=something',
        }),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    });

    it('menolak file terlalu besar dengan FILE_TOO_LARGE', async () => {
      const ijazah = { fieldname: 'ijazah', originalname: 'big.pdf', mimetype: 'application/pdf', size: 6 * 1024 * 1024, buffer: Buffer.concat([Buffer.from('%PDF-1.4'), Buffer.alloc(6 * 1024 * 1024)]) };
      await expect(
        service.register({
          body: basePengajarBody,
          files: { ijazah: [ijazah], sertifikat: [] },
          contentType: 'multipart/form-data; boundary=something',
        }),
      ).rejects.toMatchObject({ code: 'FILE_TOO_LARGE' });
    });

    it('menolak file bukan PDF/JPG dengan UNSUPPORTED_FILE_TYPE', async () => {
      const ijazah = { fieldname: 'ijazah', originalname: 'doc.txt', mimetype: 'text/plain', size: 100, buffer: txtBuffer() };
      await expect(
        service.register({
          body: basePengajarBody,
          files: { ijazah: [ijazah], sertifikat: [] },
          contentType: 'multipart/form-data; boundary=something',
        }),
      ).rejects.toMatchObject({ code: 'UNSUPPORTED_FILE_TYPE' });
    });

    it('menghapus file yang sudah diunggah jika transaksi gagal (rollback)', async () => {
      prisma.$transaction.mockImplementation(async (_fn: Function) => {
        throw new Error('db error');
      });
      const ijazah = { fieldname: 'ijazah', originalname: 'i.pdf', mimetype: 'application/pdf', size: 100, buffer: pdfBuffer() };

      await expect(
        service.register({
          body: basePengajarBody,
          files: { ijazah: [ijazah], sertifikat: [] },
          contentType: 'multipart/form-data; boundary=something',
        }),
      ).rejects.toThrow('db error');

      expect(uploadthing.deleteFiles).toHaveBeenCalledWith(['ut_i.pdf']);
    });
  });
});
