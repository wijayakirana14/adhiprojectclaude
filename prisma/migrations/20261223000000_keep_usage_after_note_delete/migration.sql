-- Usage totals must survive when a user deletes a note.
ALTER TABLE "UsageEntry" DROP CONSTRAINT "UsageEntry_jobId_fkey";
ALTER TABLE "UsageEntry" ALTER COLUMN "jobId" DROP NOT NULL;
ALTER TABLE "UsageEntry" ADD CONSTRAINT "UsageEntry_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE SET NULL ON UPDATE CASCADE;
