import { Test } from "@nestjs/testing";
import { HttpStatus } from "@nestjs/common";
import { AuthService } from "./auth.service.js";
import { AuthController } from "./auth.controller.js";
import { PrismaService } from "../prisma.service.js";

const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

function makePrisma(overrides: { prisma?: Record<string, any> } = {}) {
  const prisma = {
    user: { findUnique: vi.fn(), create: vi.fn() },
    refreshToken: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn(), delete: vi.fn() },
    ...overrides.prisma,
  };
  return { prisma };
}

describe("AuthService", () => {
  let service: AuthService;
  let prisma: any;

  beforeEach(async () => {
    vi.spyOn(bcrypt, "hash").mockResolvedValue("hashed_token");
    vi.spyOn(bcrypt, "compare").mockResolvedValue(true);
    vi.spyOn(jwt, "sign").mockReturnValue("fake_access_token");

    const { prisma: p } = makePrisma();
    prisma = p;

    const module = await Test.createTestingModule({
      providers: [AuthService, { provide: PrismaService, useValue: p }],
    }).compile();

    service = module.get(AuthService);
  });

  const baseUser = {
    id: "clx9u1",
    name: "Ratna",
    email: "ratna@mail.com",
    password: "hashed_password",
    role: "PENCARI",
    isActive: true,
    createdAt: new Date("2026-11-23T05:00:00Z"),
  };

  describe("login", () => {
    it("berhasil login PENCARI dan mengembalikan AuthSessionResponse", async () => {
      prisma.user.findUnique.mockResolvedValue(baseUser);
      prisma.refreshToken.create.mockResolvedValue({ id: "rt_1" });

      const res = await service.login("ratna@mail.com", "rahasia123");

      expect(res.data.user.email).toBe("ratna@mail.com");
      expect(res.data.user.role).toBe("PENCARI");
      expect(res.data.accessToken).toBe("fake_access_token");
      expect(res.data.refreshToken).toBeDefined();
      expect(res.data.expiresIn).toBe(900);
      expect(res.data.teacherProfile).toBeUndefined();
    });

    it("menolak kredensial salah dengan INVALID_CREDENTIALS (401)", async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      vi.spyOn(bcrypt, "compare").mockResolvedValue(false);

      await expect(service.login("ratna@mail.com", "wrong")).rejects.toMatchObject({
        code: "INVALID_CREDENTIALS",
        status: HttpStatus.UNAUTHORIZED,
      });
    });

    it("menolak akun nonaktif dengan ACCOUNT_INACTIVE (403)", async () => {
      prisma.user.findUnique.mockResolvedValue({ ...baseUser, isActive: false });
      vi.spyOn(bcrypt, "compare").mockResolvedValue(true);

      await expect(service.login("ratna@mail.com", "rahasia123")).rejects.toMatchObject({
        code: "ACCOUNT_INACTIVE",
        status: HttpStatus.FORBIDDEN,
      });
    });

    it("sertakan teacherProfile untuk PENGAJAR", async () => {
      const pengajar = { ...baseUser, role: "PENGAJAR", teacherProfile: { id: "tp_1", verificationStatus: "TERVERIFIKASI" } };
      prisma.user.findUnique.mockResolvedValue(pengajar);
      prisma.refreshToken.create.mockResolvedValue({ id: "rt_1" });

      const res = await service.login("rizky@mail.com", "rahasia123");

      expect(res.data.teacherProfile).toMatchObject({
        id: "tp_1",
        verificationStatus: "TERVERIFIKASI",
      });
    });

    it("mengizinkan login PENGAJAR yang belum terverifikasi (akses terbatas)", async () => {
      const pengajarBelumTerveifikasi = { ...baseUser, role: "PENGAJAR", teacherProfile: { id: "tp_2", verificationStatus: "MENUNGGU_PENINJAUAN" } };
      prisma.user.findUnique.mockResolvedValue(pengajarBelumTerveifikasi);
      prisma.refreshToken.create.mockResolvedValue({ id: "rt_1" });
      vi.spyOn(bcrypt, "compare").mockResolvedValue(true);

      const res = await service.login("belum@mail.com", "rahasia123");

      expect(res.data.teacherProfile).toMatchObject({
        id: "tp_2",
        verificationStatus: "MENUNGGU_PENINJAUAN",
      });
    });
  });

  describe("refresh (rotation + reuse detection)", () => {
    it("berhasil merefresh dan memutar token", async () => {
      const existingToken = { id: "rt_old", userId: baseUser.id, tokenHash: "hashed_token", expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), revoked: false };
      prisma.refreshToken.findUnique.mockResolvedValue(existingToken);
      prisma.user.findUnique.mockResolvedValue(baseUser);
      prisma.refreshToken.delete.mockResolvedValue(existingToken);
      prisma.refreshToken.create.mockResolvedValue({ id: "rt_new" });

      const res = await service.refresh("some_refresh_token");

      expect(res.accessToken).toBe("fake_access_token");
      expect(res.refreshToken).toBeDefined();
      expect(res.expiresIn).toBe(900);
      expect(prisma.refreshToken.delete).toHaveBeenCalledWith({ where: { id: "rt_old" } });
      expect(prisma.refreshToken.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ userId: baseUser.id }) }));
    });

    it("mengembalikan 401 INVALID_TOKEN untuk token yang tidak dikenal", async () => {
      prisma.refreshToken.findUnique.mockResolvedValue(null);
      await expect(service.refresh("unknown_token")).rejects.toMatchObject({ code: "INVALID_TOKEN", status: HttpStatus.UNAUTHORIZED });
    });

    it("mendeteksi reuse: token yang sudah dicabut -> 401 dan cabut semua sesi user", async () => {
      const revokedToken = { id: "rt_revoked", userId: baseUser.id, tokenHash: "hashed_token", expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), revoked: true };
      prisma.refreshToken.findUnique.mockResolvedValue(revokedToken);
      prisma.refreshToken.updateMany.mockResolvedValue({ count: 2 });
      await expect(service.refresh("reused_token")).rejects.toMatchObject({ code: "INVALID_TOKEN", status: HttpStatus.UNAUTHORIZED });
      expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({ where: { userId: baseUser.id, revoked: false }, data: { revoked: true } });
    });

    it("mengembalikan 401 untuk token kedaluwarsa", async () => {
      const expiredToken = { id: "rt_expired", userId: baseUser.id, tokenHash: "hashed_token", expiresAt: new Date("2020-01-01"), revoked: false };
      prisma.refreshToken.findUnique.mockResolvedValue(expiredToken);
      await expect(service.refresh("expired_token")).rejects.toMatchObject({ code: "INVALID_TOKEN", status: HttpStatus.UNAUTHORIZED });
    });
  });

  describe("logout (idempotent)", () => {
    it("mencabut token yang valid", async () => {
      const existing = { id: "rt_1", userId: baseUser.id, tokenHash: "hashed_token", revoked: false };
      prisma.refreshToken.findUnique.mockResolvedValue(existing);
      prisma.refreshToken.update.mockResolvedValue(existing);
      await expect(service.logout("valid_token")).resolves.toBeUndefined();
      expect(prisma.refreshToken.update).toHaveBeenCalledWith({ where: { id: "rt_1" }, data: { revoked: true } });
    });

    it("idempotent: token tidak ditemukan tetap 204", async () => {
      prisma.refreshToken.findUnique.mockResolvedValue(null);
      await expect(service.logout("invalid_token")).resolves.toBeUndefined();
      expect(prisma.refreshToken.update).not.toHaveBeenCalled();
    });

    it("idempotent: token sudah dicabut tetap 204", async () => {
      const revoked = { id: "rt_1", userId: "other_user", tokenHash: "hashed_token", revoked: true };
      prisma.refreshToken.findUnique.mockResolvedValue(revoked);
      await expect(service.logout("someone_elses_token")).resolves.toBeUndefined();
      expect(prisma.refreshToken.update).not.toHaveBeenCalled();
    });
  });

  describe("me", () => {
    it("mengembalikan data user tanpa teacherProfile untuk PENCARI", async () => {
      prisma.user.findUnique.mockResolvedValue(baseUser);
      const res = await service.me(baseUser.id);
      expect(res.user.id).toBe(baseUser.id);
      expect(res.user.role).toBe("PENCARI");
      expect(res.teacherProfile).toBeUndefined();
    });

    it("sertakan teacherProfile untuk PENGAJAR", async () => {
      const pengajar = { ...baseUser, role: "PENGAJAR", teacherProfile: { id: "tp_1", verificationStatus: "TERVERIFIKASI" } };
      prisma.user.findUnique.mockResolvedValue(pengajar);
      const res = await service.me(baseUser.id);
      expect(res.teacherProfile).toMatchObject({ id: "tp_1", verificationStatus: "TERVERIFIKASI" });
    });

    it("sertakan verificationSubmission (tanpa fileKey) untuk PENGAJAR yang sudah mengajukan", async () => {
      const now = new Date("2026-12-05T08:00:00Z");
      const pengajar = {
        ...baseUser,
        role: "PENGAJAR",
        teacherProfile: {
          id: "tp_1",
          verificationStatus: "PERLU_PERBAIKAN",
          verificationSubmission: {
            id: "sub_1",
            status: "PERLU_PERBAIKAN",
            submittedAt: now,
            reviewedAt: now,
            adminNote: "Foto ijazah buram, mohon unggah ulang.",
            documents: [
              { id: "d_1", type: "IJAZAH", fileName: "ijazah.pdf", mimeType: "application/pdf", sizeBytes: 12345, fileKey: "key_1" },
            ],
          },
        },
      };
      prisma.user.findUnique.mockResolvedValue(pengajar);
      const res = await service.me(baseUser.id);

      expect(res.verificationSubmission).toMatchObject({
        id: "sub_1",
        status: "PERLU_PERBAIKAN",
        submittedAt: now.toISOString(),
        reviewedAt: now.toISOString(),
        adminNote: "Foto ijazah buram, mohon unggah ulang.",
      });
      expect(res.verificationSubmission.documents).toHaveLength(1);
      expect(res.verificationSubmission.documents[0]).toMatchObject({
        id: "d_1",
        type: "IJAZAH",
        fileName: "ijazah.pdf",
        mimeType: "application/pdf",
        sizeBytes: 12345,
      });
      // Tidak boleh mengirim fileKey / signed URL melalui /auth/me
      expect(res.verificationSubmission.documents[0].fileKey).toBeUndefined();
    });

    it("verificationSubmission undefined untuk PENGAJAR yang belum ada submission", async () => {
      const pengajar = { ...baseUser, role: "PENGAJAR", teacherProfile: { id: "tp_1", verificationStatus: "MENUNGGU_PENINJAUAN", verificationSubmission: null } };
      prisma.user.findUnique.mockResolvedValue(pengajar);
      const res = await service.me(baseUser.id);
      expect(res.verificationSubmission).toBeUndefined();
    });

    it("verificationSubmission undefined untuk PENCARI", async () => {
      prisma.user.findUnique.mockResolvedValue(baseUser);
      const res = await service.me(baseUser.id);
      expect(res.verificationSubmission).toBeUndefined();
    });

    it("mengembalikan 404 jika user tidak ditemukan", async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.me("unknown")).rejects.toMatchObject({ code: "USER_NOT_FOUND", status: HttpStatus.NOT_FOUND });
    });
  });
});

describe("AuthController", () => {
  let controller: AuthController;
  let authService: any;

  beforeEach(async () => {
    authService = { login: vi.fn(), refresh: vi.fn(), logout: vi.fn(), me: vi.fn() };
    const module = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();
    controller = module.get(AuthController);
  });

  it("login mendelegasikan ke service", async () => {
    authService.login.mockResolvedValue({ data: { user: { email: "ratna@mail.com" } } });
    const res = await controller.login({ email: "ratna@mail.com", password: "rahasia123" });
    expect(res.data.user.email).toBe("ratna@mail.com");
    expect(authService.login).toHaveBeenCalledWith("ratna@mail.com", "rahasia123");
  });

  it("logout selalu 204 idempotent", async () => {
    authService.logout.mockResolvedValue(undefined);
    const res = await controller.logout({ refreshToken: "any_token" });
    expect(res).toBeUndefined();
    expect(authService.logout).toHaveBeenCalledWith("any_token");
  });

  it("me menggunakan userId dari req.user", async () => {
    authService.me.mockResolvedValue({ user: { id: "u1" } });
    const res = await controller.me({ user: { userId: "u1", role: "PENCARI" } } as any);
    expect(res.user.id).toBe("u1");
    expect(authService.me).toHaveBeenCalledWith("u1");
  });
});
