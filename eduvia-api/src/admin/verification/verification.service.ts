import {
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma.service.js";
import { VerificationError } from "./verification.exception.js";
import type {
  ListVerificationQueueQuery,
  AdminSubmissionListResponse,
  SubmissionListItem,
  AdminSubmissionDetailResponse,
} from "./dto/index.js";
import type {
  ApproveSubmissionRequest,
  RejectSubmissionRequest,
} from "./dto/index.js";
import { HttpStatus } from "@nestjs/common";
import { UploadthingService } from "../../auth/register/uploadthing/uploadthing.service.js";

interface SignedUrlResponse {
  url: string;
  expiresIn: number;
}

const DEFAULT_LIMIT = 10;
const DEFAULT_PAGE = 1;

@Injectable()
export class VerificationService {
  private readonly logger = new Logger(VerificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadthing: UploadthingService,
  ) {}

  async listSubmissions(query: ListVerificationQueueQuery): Promise<AdminSubmissionListResponse> {
    const { status = "MENUNGGU_PENINJAUAN", sort = "submittedAt:asc", page = String(DEFAULT_PAGE), limit = String(DEFAULT_LIMIT) } = query;
    const take = Math.max(1, Math.min(parseInt(limit, 10) || DEFAULT_LIMIT, 100));
    const skip = (Math.max(1, parseInt(page, 10) || DEFAULT_PAGE) - 1) * take;
    const [orderField, orderDir] = sort.split(":") as [string, "asc" | "desc"];
    const [submissions, total] = await this.prisma.$transaction([
      this.prisma.verificationSubmission.findMany({
        where: { status },
        include: { teacherProfile: { include: { user: true } }, documents: true },
        orderBy: { [orderField]: orderDir },
        skip,
        take,
      }),
      this.prisma.verificationSubmission.count({ where: { status } }),
    ]);
    const data: SubmissionListItem[] = submissions.map((s) => ({
      id: s.id,
      teacherProfileId: s.teacherProfileId,
      teacherName: s.teacherProfile.user.name,
      teacherEmail: s.teacherProfile.user.email,
      status: s.status,
      submittedAt: s.submittedAt.toISOString(),
      documents: s.documents.map((d) => ({ id: d.id, type: d.type as "IJAZAH" | "SERTIFIKAT", fileName: d.fileName, mimeType: d.mimeType, sizeBytes: d.sizeBytes })),
    }));
    return { data, meta: { page: Math.max(1, parseInt(page, 10) || DEFAULT_PAGE), limit: take, total } };
  }

  async getSubmissionForReview(id: string): Promise<AdminSubmissionDetailResponse> {
    const submission = await this.prisma.verificationSubmission.findUnique({
      where: { id },
      include: { teacherProfile: { include: { user: true } }, documents: true },
    });
    if (!submission) {
      throw new NotFoundException({ statusCode: 404, code: "NOT_FOUND", message: "Pengajuan verifikasi tidak ditemukan" });
    }
    return {
      id: submission.id,
      teacherProfileId: submission.teacherProfileId,
      teacherName: submission.teacherProfile.user.name,
      teacherEmail: submission.teacherProfile.user.email,
      status: submission.status,
      submittedAt: submission.submittedAt.toISOString(),
      reviewerId: submission.reviewerId ?? null,
      reviewedAt: submission.reviewedAt?.toISOString() ?? null,
      verifiedAt: submission.teacherProfile.verifiedAt?.toISOString() ?? null,
      adminNote: submission.adminNote ?? null,
      documents: submission.documents.map((d) => ({ id: d.id, type: d.type as "IJAZAH" | "SERTIFIKAT", fileName: d.fileName, mimeType: d.mimeType, sizeBytes: d.sizeBytes })),
    };
  }

  async approveSubmission(id: string, body: ApproveSubmissionRequest, reviewerId: string): Promise<AdminSubmissionDetailResponse> {
    if (!body.checks || !body.checks.checkReadable || !body.checks.checkNameMatches || !body.checks.checkSubjectMatches) {
      throw new VerificationError("CHECKLIST_INCOMPLETE", "Semua checklist harus dicentang sebelum menyetujui pengajuan");
    }
    return this.prisma.$transaction(async (tx) => {
      const submission = await tx.verificationSubmission.findUnique({ where: { id }, include: { teacherProfile: { include: { user: true } }, documents: true } });
      if (!submission) {
        throw new NotFoundException({ statusCode: 404, code: "NOT_FOUND", message: "Pengajuan verifikasi tidak ditemukan" });
      }
      if (submission.status !== "MENUNGGU_PENINJAUAN") {
        throw new VerificationError("SUBMISSION_ALREADY_REVIEWED", "Pengajuan telah ditinjau sebelumnya", HttpStatus.CONFLICT);
      }
      const now = new Date();
      const updated = await tx.verificationSubmission.update({
        where: { id },
        data: { status: "TERVERIFIKASI", reviewerId, reviewedAt: now },
        include: { teacherProfile: { include: { user: true } }, documents: true },
      });
      await tx.teacherProfile.update({ where: { id: submission.teacherProfileId }, data: { verificationStatus: "TERVERIFIKASI", verifiedAt: now } });
      return this.mapToDetailResponse(updated);
    });
  }

  async rejectSubmission(id: string, body: RejectSubmissionRequest, reviewerId: string): Promise<AdminSubmissionDetailResponse> {
    const adminNote = body.adminNote?.trim();
    if (!adminNote || adminNote.length < 10) {
      throw new VerificationError("NOTE_REQUIRED", "Catatan penolakan wajib diisi minimal 10 karakter");
    }
    return this.prisma.$transaction(async (tx) => {
      const submission = await tx.verificationSubmission.findUnique({ where: { id }, include: { teacherProfile: { include: { user: true } }, documents: true } });
      if (!submission) {
        throw new NotFoundException({ statusCode: 404, code: "NOT_FOUND", message: "Pengajuan verifikasi tidak ditemukan" });
      }
      if (submission.status !== "MENUNGGU_PENINJAUAN") {
        throw new VerificationError("SUBMISSION_ALREADY_REVIEWED", "Pengajuan telah ditinjau sebelumnya", HttpStatus.CONFLICT);
      }
      const now = new Date();
      const updated = await tx.verificationSubmission.update({
        where: { id },
        data: { status: "PERLU_PERBAIKAN", reviewerId, reviewedAt: now, adminNote },
        include: { teacherProfile: { include: { user: true } }, documents: true },
      });
      await tx.teacherProfile.update({ where: { id: submission.teacherProfileId }, data: { verificationStatus: "PERLU_PERBAIKAN", verifiedAt: null } });
      return this.mapToDetailResponse(updated);
    });
  }

  private mapToDetailResponse(submission: any): AdminSubmissionDetailResponse {
    return {
      id: submission.id,
      teacherProfileId: submission.teacherProfileId,
      teacherName: submission.teacherProfile.user.name,
      teacherEmail: submission.teacherProfile.user.email,
      status: submission.status,
      submittedAt: submission.submittedAt.toISOString(),
      reviewerId: submission.reviewerId ?? null,
      reviewedAt: submission.reviewedAt?.toISOString() ?? null,
      verifiedAt: submission.teacherProfile.verifiedAt?.toISOString() ?? null,
      adminNote: submission.adminNote ?? null,
      documents: submission.documents.map((d: any) => ({ id: d.id, type: d.type as "IJAZAH" | "SERTIFIKAT", fileName: d.fileName, mimeType: d.mimeType, sizeBytes: d.sizeBytes })),
    };
  }

  async getDocumentSignedUrl(submissionId: string, documentId: string): Promise<SignedUrlResponse> {
    const document = await this.prisma.verificationDocument.findUnique({
      where: { id: documentId },
    });
    if (!document || document.submissionId !== submissionId) {
      throw new NotFoundException({
        statusCode: 404,
        code: "NOT_FOUND",
        message: "Dokumen tidak ditemukan",
      });
    }

    const signedUrl = await this.uploadthing.getSignedUrl(document.fileKey);
    return signedUrl;
  }
}
