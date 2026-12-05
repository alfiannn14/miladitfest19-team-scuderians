-- AlterEnum
ALTER TYPE "VerificationStatus" ADD VALUE 'PERLU_PERBAIKAN';

-- AlterTable
ALTER TABLE "VerificationSubmission" ADD COLUMN "reviewerId" TEXT,
ALTER TABLE "VerificationSubmission" ADD COLUMN "reviewedAt" TIMESTAMP(3);

-- AddForeignKey
ALTER TABLE "VerificationSubmission" ADD CONSTRAINT "VerificationSubmission_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
