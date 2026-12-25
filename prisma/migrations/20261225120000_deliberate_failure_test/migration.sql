-- Deliberately invalid: tests that a failed migration stops the deploy (PRD section 15). Removed right after the test.
ALTER TABLE "DeliberateFailureTest" ADD COLUMN "x" TEXT;
