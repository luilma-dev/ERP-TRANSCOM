-- AlterEnum
ALTER TYPE "Permission" ADD VALUE 'CATALOGS_READ';
ALTER TYPE "Permission" ADD VALUE 'CATALOGS_WRITE';
ALTER TYPE "Permission" ADD VALUE 'FINANCE_READ';
ALTER TYPE "Permission" ADD VALUE 'FINANCE_WRITE';
ALTER TYPE "Permission" ADD VALUE 'FINANCE_PAYMENTS_WRITE';
ALTER TYPE "Permission" ADD VALUE 'FINANCE_REVERSAL_WRITE';
ALTER TYPE "Permission" ADD VALUE 'FINANCE_CANCEL_WRITE';
ALTER TYPE "Permission" ADD VALUE 'FINANCE_REPORTS_READ';
ALTER TYPE "Permission" ADD VALUE 'FINANCE_REPORTS_EXPORT';

-- CreateEnum
CREATE TYPE "FinancialAccountKind" AS ENUM ('BANK', 'CASH');

-- CreateTable
CREATE TABLE "Supplier" (
    "id" UUID NOT NULL,
    "displayName" TEXT NOT NULL,
    "legalName" TEXT,
    "taxId" TEXT,
    "notes" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Category" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "parentId" UUID,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinancialAccount" (
    "id" UUID NOT NULL,
    "label" TEXT NOT NULL,
    "kind" "FinancialAccountKind" NOT NULL,
    "bankName" TEXT,
    "accountCode" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "FinancialAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentMethod" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "PaymentMethod_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vehicle" (
    "id" UUID NOT NULL,
    "plate" TEXT NOT NULL,
    "label" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Vehicle_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Supplier_taxId_key" ON "Supplier"("taxId");
CREATE INDEX "Supplier_active_displayName_idx" ON "Supplier"("active", "displayName");

-- CreateIndex
CREATE INDEX "Category_parentId_idx" ON "Category"("parentId");
CREATE INDEX "Category_active_name_idx" ON "Category"("active", "name");
CREATE UNIQUE INDEX "Category_parent_name_key" ON "Category"(
    COALESCE("parentId", '00000000-0000-0000-0000-000000000000'::uuid),
    lower(trim("name"))
);

-- CreateIndex
CREATE INDEX "FinancialAccount_active_kind_label_idx" ON "FinancialAccount"("active", "kind", "label");
CREATE UNIQUE INDEX "FinancialAccount_label_key" ON "FinancialAccount"(lower(trim("label")));

-- CreateIndex
CREATE INDEX "PaymentMethod_active_name_idx" ON "PaymentMethod"("active", "name");
CREATE UNIQUE INDEX "PaymentMethod_name_key" ON "PaymentMethod"(lower(trim("name")));

-- CreateIndex
CREATE UNIQUE INDEX "Vehicle_plate_key" ON "Vehicle"("plate");
CREATE INDEX "Vehicle_active_plate_idx" ON "Vehicle"("active", "plate");

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_parentId_fkey"
    FOREIGN KEY ("parentId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Seed initial independent payment methods confirmed in Bloco 1
INSERT INTO "PaymentMethod" ("id", "name", "active", "version", "createdAt", "updatedAt")
VALUES
    (gen_random_uuid(), 'Boleto', true, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Pix', true, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Transferência bancária', true, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Débito automático', true, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Cartão de crédito', true, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Cartão de débito', true, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Dinheiro em espécie', true, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
