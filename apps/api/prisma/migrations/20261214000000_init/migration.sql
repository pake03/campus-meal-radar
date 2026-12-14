CREATE TYPE "UserRole" AS ENUM ('STUDENT', 'ADMIN');

CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'STUDENT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Canteen" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "openingNote" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Canteen_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Dish" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "tags" TEXT[] NOT NULL,
    "description" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Dish_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MenuEntry" (
    "id" TEXT NOT NULL,
    "canteenId" TEXT NOT NULL,
    "dishId" TEXT NOT NULL,
    "menuDate" DATE NOT NULL,
    "price" DECIMAL(7,2) NOT NULL,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "MenuEntry_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CrowdReport" (
    "id" TEXT NOT NULL,
    "canteenId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "waitMinutes" INTEGER NOT NULL,
    "queueLevel" INTEGER NOT NULL,
    "note" VARCHAR(120),
    "reportedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CrowdReport_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "Canteen_name_key" ON "Canteen"("name");
CREATE UNIQUE INDEX "Dish_name_key" ON "Dish"("name");
CREATE UNIQUE INDEX "MenuEntry_canteenId_dishId_menuDate_key" ON "MenuEntry"("canteenId", "dishId", "menuDate");
CREATE INDEX "MenuEntry_canteenId_menuDate_isAvailable_idx" ON "MenuEntry"("canteenId", "menuDate", "isAvailable");
CREATE INDEX "CrowdReport_canteenId_reportedAt_idx" ON "CrowdReport"("canteenId", "reportedAt");
CREATE INDEX "CrowdReport_userId_reportedAt_idx" ON "CrowdReport"("userId", "reportedAt");

ALTER TABLE "MenuEntry" ADD CONSTRAINT "MenuEntry_canteenId_fkey" FOREIGN KEY ("canteenId") REFERENCES "Canteen"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MenuEntry" ADD CONSTRAINT "MenuEntry_dishId_fkey" FOREIGN KEY ("dishId") REFERENCES "Dish"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CrowdReport" ADD CONSTRAINT "CrowdReport_canteenId_fkey" FOREIGN KEY ("canteenId") REFERENCES "Canteen"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CrowdReport" ADD CONSTRAINT "CrowdReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
