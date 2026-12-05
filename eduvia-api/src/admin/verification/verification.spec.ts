import { Test } from "@nestjs/testing";
import { HttpStatus } from "@nestjs/common";
import { VerificationService } from "./verification.service.js";
import { PrismaService } from "../../prisma.service.js";
import { UploadthingService } from "../../auth/register/uploadthing/uploadthing.service.js";

function makePrisma(overrides: any = {}) {
  const now = new Date("2026-12-05T00:00:00Z");
  const submission = {
    id: "sub_1",
    teacherProfileId: "tp_1",
    status: "MENUNGGU_PENINJAUAN",
    submittedAt: now,
    reviewerId: null,
    reviewedAt: null,
    teacherProfile: {
      id: "tp_1",
      userId: "u_1",
      user: { id: "u_1", name: "Budi", email: "budi@mail.com" },
      verificationStatus: "MENUNGGU_PENINJAUAN",
      verifiedAt: null,
    },
    documents: [],
  };
  const prisma = {
    verificationSubmission: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
      ...overrides.verificationSubmission,
    },
    teacherProfile: {
      update: vi.fn(),
      ...overrides.teacherProfile,
    },
    $transaction: vi.fn(async (arg) => {
      if (Array.isArray(arg)) {
        return Promise.all(arg);
      }
      return arg(prisma);
    }),
    ...overrides,
  };
  return { prisma, submission };
}

describe("VerificationService", () => {
  let service: any;
  let prisma: any;
  let submission: any;

  beforeEach(async () => {
    const { prisma: p, submission: s } = makePrisma();
    prisma = p;
    submission = s;
    const uploadthing = {
      getSignedUrl: vi.fn(async (key: string) => ({ url: `https://ut.example.com/s/${key}`, expiresIn: 900 })),
      deleteFiles: vi.fn(),
    };
    const module = await Test.createTestingModule({
      providers: [
        VerificationService,
        { provide: PrismaService, useValue: p },
        { provide: UploadthingService, useValue: uploadthing },
      ],
    }).compile();
    service = module.get(VerificationService);
  });

  describe("approveSubmission", () => {
    it("menolak dengan CHECKLIST_INCOMPLETE saat tidak semua checks true", async () => {
      await expect(
        service.approveSubmission("sub_1", { checks: { checkReadable: true, checkNameMatches: false, checkSubjectMatches: true } }, "admin_1"),
      ).rejects.toMatchObject({ code: "CHECKLIST_INCOMPLETE", status: HttpStatus.UNPROCESSABLE_ENTITY });
    });

    it("menolak dengan SUBMISSION_ALREADY_REVIEWED saat status bukan MENUNGGU_PENINJAUAN", async () => {
      prisma.verificationSubmission.findUnique.mockResolvedValue({ ...submission, status: "TERVERIFIKASI" });
      await expect(
        service.approveSubmission("sub_1", { checks: { checkReadable: true, checkNameMatches: true, checkSubjectMatches: true } }, "admin_1"),
      ).rejects.toMatchObject({ code: "SUBMISSION_ALREADY_REVIEWED", status: HttpStatus.CONFLICT });
    });

    it("menolak dengan NOT_FOUND saat submission tidak ada", async () => {
      prisma.verificationSubmission.findUnique.mockResolvedValue(null);
      await expect(
        service.approveSubmission("sub_missing", { checks: { checkReadable: true, checkNameMatches: true, checkSubjectMatches: true } }, "admin_1"),
      ).rejects.toMatchObject({ response: { code: "NOT_FOUND", statusCode: HttpStatus.NOT_FOUND }, status: HttpStatus.NOT_FOUND });
    });

    it("menyetujui pengajuan dan mengupdate submission serta teacher profile", async () => {
      prisma.verificationSubmission.findUnique.mockResolvedValue(submission);
      const updatedSubmission = { ...submission, status: "TERVERIFIKASI", reviewerId: "admin_1", reviewedAt: new Date() };
      prisma.verificationSubmission.update.mockResolvedValue(updatedSubmission);
      prisma.teacherProfile.update.mockResolvedValue({});
      const result = await service.approveSubmission("sub_1", { checks: { checkReadable: true, checkNameMatches: true, checkSubjectMatches: true } }, "admin_1");
      expect(result.status).toBe("TERVERIFIKASI");
      expect(result.reviewerId).toBe("admin_1");
      expect(result.reviewedAt).toBeDefined();
      expect(prisma.teacherProfile.update).toHaveBeenCalledWith({
        where: { id: "tp_1" },
        data: { verificationStatus: "TERVERIFIKASI", verifiedAt: expect.any(Date) },
      });
    });
  });

  describe("rejectSubmission", () => {
    it("menolak dengan NOTE_REQUIRED saat adminNote kosong", async () => {
      await expect(
        service.rejectSubmission("sub_1", { adminNote: "", checks: { checkReadable: false, checkNameMatches: true, checkSubjectMatches: true } }, "admin_1"),
      ).rejects.toMatchObject({ code: "NOTE_REQUIRED", status: HttpStatus.UNPROCESSABLE_ENTITY });
    });

    it("menolak dengan NOTE_REQUIRED saat adminNote kurang dari 10 karakter", async () => {
      await expect(
        service.rejectSubmission("sub_1", { adminNote: "pendek", checks: { checkReadable: false, checkNameMatches: true, checkSubjectMatches: true } }, "admin_1"),
      ).rejects.toMatchObject({ code: "NOTE_REQUIRED", status: HttpStatus.UNPROCESSABLE_ENTITY });
    });

    it("menolak dengan SUBMISSION_ALREADY_REVIEWED saat status bukan MENUNGGU_PENINJAUAN", async () => {
      prisma.verificationSubmission.findUnique.mockResolvedValue({ ...submission, status: "DITOLAK" });
      await expect(
        service.rejectSubmission("sub_1", { adminNote: "Catatan penolakan yang cukup panjang untuk validasi", checks: { checkReadable: false, checkNameMatches: true, checkSubjectMatches: true } }, "admin_1"),
      ).rejects.toMatchObject({ code: "SUBMISSION_ALREADY_REVIEWED", status: HttpStatus.CONFLICT });
    });

    it("menolak pengajuan dan mengupdate submission serta teacher profile", async () => {
      prisma.verificationSubmission.findUnique.mockResolvedValue(submission);
      const updatedSubmission = { ...submission, status: "PERLU_PERBAIKAN" };
      prisma.verificationSubmission.update.mockResolvedValue(updatedSubmission);
      prisma.teacherProfile.update.mockResolvedValue({});
      const result = await service.rejectSubmission("sub_1", { adminNote: "Foto ijazah buram, mohon unggah ulang.", checks: { checkReadable: false, checkNameMatches: true, checkSubjectMatches: true } }, "admin_1");
      expect(result.status).toBe("PERLU_PERBAIKAN");
      expect(result.reviewedAt).toBeNull();
      expect(prisma.teacherProfile.update).toHaveBeenCalledWith({
        where: { id: "tp_1" },
        data: { verificationStatus: "PERLU_PERBAIKAN", verifiedAt: null },
      });
    });
  });

  describe("getSubmissionForReview", () => {
    it("mengembalikan detail submission", async () => {
      prisma.verificationSubmission.findUnique.mockResolvedValue(submission);
      const result = await service.getSubmissionForReview("sub_1");
      expect(result.id).toBe("sub_1");
      expect(result.teacherName).toBe("Budi");
      expect(result.teacherEmail).toBe("budi@mail.com");
      expect(result.status).toBe("MENUNGGU_PENINJAUAN");
    });

    it("melempar NOT_FOUND saat submission tidak ada", async () => {
      prisma.verificationSubmission.findUnique.mockResolvedValue(null);
      await expect(service.getSubmissionForReview("sub_missing")).rejects.toMatchObject({ response: { code: "NOT_FOUND", statusCode: HttpStatus.NOT_FOUND }, status: HttpStatus.NOT_FOUND });
    });
  });

  describe("listSubmissions", () => {
    it("mengembalikan daftar dengan pagination default", async () => {
      prisma.verificationSubmission.findMany.mockResolvedValue([submission]);
      prisma.verificationSubmission.count.mockResolvedValue(1);
      const result = await service.listSubmissions({});
      expect(result.data).toHaveLength(1);
      expect(result.data[0].id).toBe("sub_1");
      expect(result.meta).toEqual({ page: 1, limit: 10, total: 1 });
      expect(prisma.verificationSubmission.findMany).toHaveBeenCalledWith({
        where: { status: "MENUNGGU_PENINJAUAN" },
        include: { teacherProfile: { include: { user: true } }, documents: true },
        orderBy: { submittedAt: "asc" },
        skip: 0,
        take: 10,
      });
    });

    it("mengfilter berdasarkan status dan mengurutkan desc", async () => {
      prisma.verificationSubmission.findMany.mockResolvedValue([]);
      prisma.verificationSubmission.count.mockResolvedValue(0);
      await service.listSubmissions({ status: "TERVERIFIKASI", sort: "submittedAt:desc", page: "2", limit: "5" });
      expect(prisma.verificationSubmission.findMany).toHaveBeenCalledWith({
        where: { status: "TERVERIFIKASI" },
        include: { teacherProfile: { include: { user: true } }, documents: true },
        orderBy: { submittedAt: "desc" },
        skip: 5,
        take: 5,
      });
      expect(prisma.verificationSubmission.count).toHaveBeenCalledWith({ where: { status: "TERVERIFIKASI" } });
    });
  });
});
