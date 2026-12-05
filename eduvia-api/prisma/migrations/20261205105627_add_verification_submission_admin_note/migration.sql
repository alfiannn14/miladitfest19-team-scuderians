-- AlterTable
ALTER TABLE "TeacherProfile" ADD COLUMN     "verifiedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "VerificationSubmission" ADD COLUMN     "adminNote" TEXT;

-- CreateIndex
CREATE INDEX "RefreshToken_tokenHash_idx" ON "RefreshToken"("tokenHash");
