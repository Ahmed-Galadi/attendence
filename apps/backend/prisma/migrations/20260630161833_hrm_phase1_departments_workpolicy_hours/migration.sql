-- AlterTable
ALTER TABLE "AttendanceRecord" ADD COLUMN     "earlyDeparture" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "workedMinutes" INTEGER;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "departmentId" TEXT,
ADD COLUMN     "managerId" TEXT;

-- CreateTable
CREATE TABLE "Department" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkPolicy" (
    "id" TEXT NOT NULL,
    "brandId" TEXT,
    "workdayStartMin" INTEGER NOT NULL DEFAULT 540,
    "lateAfterMin" INTEGER NOT NULL DEFAULT 570,
    "workdayEndMin" INTEGER NOT NULL DEFAULT 1020,
    "standardMinutes" INTEGER NOT NULL DEFAULT 480,
    "workdays" INTEGER[] DEFAULT ARRAY[1, 2, 3, 4, 5]::INTEGER[],
    "annualLeaveDays" INTEGER NOT NULL DEFAULT 22,
    "sickDays" INTEGER NOT NULL DEFAULT 10,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WorkPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Department_brandId_idx" ON "Department"("brandId");

-- CreateIndex
CREATE UNIQUE INDEX "Department_brandId_name_key" ON "Department"("brandId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "WorkPolicy_brandId_key" ON "WorkPolicy"("brandId");

-- CreateIndex
CREATE INDEX "User_departmentId_idx" ON "User"("departmentId");

-- CreateIndex
CREATE INDEX "User_managerId_idx" ON "User"("managerId");

-- CreateIndex
CREATE INDEX "User_brandId_idx" ON "User"("brandId");

-- AddForeignKey
ALTER TABLE "Department" ADD CONSTRAINT "Department_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkPolicy" ADD CONSTRAINT "WorkPolicy_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
