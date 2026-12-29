-- Optional second endpoint for the text model; empty means the transcription provider serves both.
ALTER TABLE "AiProviderConfig" ADD COLUMN "textBaseUrl" TEXT,
ADD COLUMN "textApiKeyEncrypted" TEXT,
ADD COLUMN "textApiKeyMask" TEXT;
