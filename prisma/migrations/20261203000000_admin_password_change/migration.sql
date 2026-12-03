-- AlterTable
ALTER TABLE "Admin" ADD COLUMN "email" TEXT,
ADD COLUMN "tokenVersion" INTEGER NOT NULL DEFAULT 0;

UPDATE "Admin" SET "email" = 'admin@localhost' WHERE "email" IS NULL OR btrim("email") = '';

ALTER TABLE "Admin" ALTER COLUMN "email" SET NOT NULL;

-- CreateTable
CREATE TABLE "PendingPasswordChange" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "consumedAt" TIMESTAMP(3),

    CONSTRAINT "PendingPasswordChange_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PendingPasswordChange_tokenHash_key" ON "PendingPasswordChange"("tokenHash");

-- CreateIndex
CREATE INDEX "PendingPasswordChange_adminId_idx" ON "PendingPasswordChange"("adminId");

-- AddForeignKey
ALTER TABLE "PendingPasswordChange" ADD CONSTRAINT "PendingPasswordChange_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "Admin"("id") ON DELETE CASCADE ON UPDATE CASCADE;
