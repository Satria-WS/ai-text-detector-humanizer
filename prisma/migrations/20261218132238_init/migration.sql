-- CreateTable
CREATE TABLE "DetectionRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "inputType" TEXT NOT NULL,
    "fileName" TEXT,
    "wordCount" INTEGER NOT NULL,
    "score" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "confidence" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "signalsJson" TEXT NOT NULL,
    "flaggedParagraphsJson" TEXT NOT NULL,
    "statsJson" TEXT NOT NULL,
    "excerptPreview" TEXT NOT NULL,
    "analysisMethod" TEXT NOT NULL,
    "modelUsed" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "HumanizationRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceDetectionId" TEXT,
    "inputType" TEXT NOT NULL,
    "fileName" TEXT,
    "language" TEXT NOT NULL,
    "tone" TEXT NOT NULL,
    "intensity" TEXT NOT NULL,
    "changesJson" TEXT NOT NULL,
    "warningsJson" TEXT NOT NULL,
    "beforeStatsJson" TEXT NOT NULL,
    "afterStatsJson" TEXT NOT NULL,
    "inputPreview" TEXT NOT NULL,
    "outputPreview" TEXT NOT NULL,
    "modelUsed" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "HumanizationRecord_sourceDetectionId_fkey" FOREIGN KEY ("sourceDetectionId") REFERENCES "DetectionRecord" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "DetectionRecord_createdAt_idx" ON "DetectionRecord"("createdAt");

-- CreateIndex
CREATE INDEX "HumanizationRecord_createdAt_idx" ON "HumanizationRecord"("createdAt");

-- CreateIndex
CREATE INDEX "HumanizationRecord_sourceDetectionId_idx" ON "HumanizationRecord"("sourceDetectionId");
