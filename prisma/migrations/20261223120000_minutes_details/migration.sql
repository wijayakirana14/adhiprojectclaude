-- Details for the minutes layout; notes made before this keep empty lists.
ALTER TABLE "JobResult" ADD COLUMN "participants" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "transcriptStarts" INTEGER[] DEFAULT ARRAY[]::INTEGER[];
