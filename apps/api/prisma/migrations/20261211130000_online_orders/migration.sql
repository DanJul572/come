-- Fitur 16 (docs/features/16-pemesanan-online.md): online orders paid through Midtrans.

-- CreateEnum
CREATE TYPE "invitation_source" AS ENUM ('ADMIN', 'ONLINE');

-- CreateEnum
CREATE TYPE "order_status" AS ENUM ('PENDING', 'PAID', 'EXPIRED', 'FAILED', 'CANCELLED', 'REFUNDED');

-- AlterEnum
ALTER TYPE "payment_method" ADD VALUE 'ONLINE';

-- AlterTable
ALTER TABLE "invitations" ADD COLUMN     "source" "invitation_source" NOT NULL DEFAULT 'ADMIN';

-- AlterTable
ALTER TABLE "payments" ADD COLUMN     "order_id" UUID;

-- CreateTable
CREATE TABLE "orders" (
    "id" UUID NOT NULL,
    "code" VARCHAR(32) NOT NULL,
    "token" VARCHAR(32) NOT NULL,
    "template_slug" VARCHAR(50) NOT NULL,
    "amount" INTEGER NOT NULL,
    "customer_name" VARCHAR(100) NOT NULL,
    "customer_phone" VARCHAR(20) NOT NULL,
    "customer_email" VARCHAR(150),
    "status" "order_status" NOT NULL DEFAULT 'PENDING',
    "payment_type" VARCHAR(30),
    "gateway_transaction_id" VARCHAR(64),
    "snap_token" VARCHAR(64),
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "paid_at" TIMESTAMPTZ(6),
    "invitation_id" UUID,
    "last_notification" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "orders_code_key" ON "orders"("code");

-- CreateIndex
CREATE UNIQUE INDEX "orders_token_key" ON "orders"("token");

-- CreateIndex
CREATE UNIQUE INDEX "orders_invitation_id_key" ON "orders"("invitation_id");

-- CreateIndex
CREATE INDEX "orders_status_idx" ON "orders"("status");

-- CreateIndex
CREATE INDEX "orders_created_at_idx" ON "orders"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "payments_order_id_key" ON "payments"("order_id");

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_template_slug_fkey" FOREIGN KEY ("template_slug") REFERENCES "templates"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_invitation_id_fkey" FOREIGN KEY ("invitation_id") REFERENCES "invitations"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Rule 3: an order always costs something (a catalog template has a price).
ALTER TABLE "orders" ADD CONSTRAINT "orders_amount_positive" CHECK ("amount" > 0);
