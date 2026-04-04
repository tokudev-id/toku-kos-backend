import { MigrationInterface, QueryRunner } from "typeorm";

export class AddDepositAndPartialStatus1773735609548 implements MigrationInterface {
    name = 'AddDepositAndPartialStatus1773735609548'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "rent_contracts" ADD "deposit_amount" numeric(10,2) NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "rent_contracts" ADD "is_deposit_returned" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TYPE "public"."invoice_items_category_enum" RENAME TO "invoice_items_category_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."invoice_items_category_enum" AS ENUM('Sewa', 'Listrik', 'Air', 'Internet', 'Deposit', 'Lainnya')`);
        await queryRunner.query(`ALTER TABLE "invoice_items" ALTER COLUMN "category" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "invoice_items" ALTER COLUMN "category" TYPE "public"."invoice_items_category_enum" USING "category"::"text"::"public"."invoice_items_category_enum"`);
        await queryRunner.query(`ALTER TABLE "invoice_items" ALTER COLUMN "category" SET DEFAULT 'Lainnya'`);
        await queryRunner.query(`DROP TYPE "public"."invoice_items_category_enum_old"`);
        await queryRunner.query(`ALTER TYPE "public"."invoices_status_enum" RENAME TO "invoices_status_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."invoices_status_enum" AS ENUM('UNPAID', 'PARTIAL', 'PAID', 'VERIFICATION_PENDING')`);
        await queryRunner.query(`ALTER TABLE "invoices" ALTER COLUMN "status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "invoices" ALTER COLUMN "status" TYPE "public"."invoices_status_enum" USING "status"::"text"::"public"."invoices_status_enum"`);
        await queryRunner.query(`ALTER TABLE "invoices" ALTER COLUMN "status" SET DEFAULT 'UNPAID'`);
        await queryRunner.query(`DROP TYPE "public"."invoices_status_enum_old"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."invoices_status_enum_old" AS ENUM('UNPAID', 'PAID', 'VERIFICATION_PENDING')`);
        await queryRunner.query(`ALTER TABLE "invoices" ALTER COLUMN "status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "invoices" ALTER COLUMN "status" TYPE "public"."invoices_status_enum_old" USING "status"::"text"::"public"."invoices_status_enum_old"`);
        await queryRunner.query(`ALTER TABLE "invoices" ALTER COLUMN "status" SET DEFAULT 'UNPAID'`);
        await queryRunner.query(`DROP TYPE "public"."invoices_status_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."invoices_status_enum_old" RENAME TO "invoices_status_enum"`);
        await queryRunner.query(`CREATE TYPE "public"."invoice_items_category_enum_old" AS ENUM('Sewa', 'Listrik', 'Air', 'Internet', 'Lainnya')`);
        await queryRunner.query(`ALTER TABLE "invoice_items" ALTER COLUMN "category" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "invoice_items" ALTER COLUMN "category" TYPE "public"."invoice_items_category_enum_old" USING "category"::"text"::"public"."invoice_items_category_enum_old"`);
        await queryRunner.query(`ALTER TABLE "invoice_items" ALTER COLUMN "category" SET DEFAULT 'Lainnya'`);
        await queryRunner.query(`DROP TYPE "public"."invoice_items_category_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."invoice_items_category_enum_old" RENAME TO "invoice_items_category_enum"`);
        await queryRunner.query(`ALTER TABLE "rent_contracts" DROP COLUMN "is_deposit_returned"`);
        await queryRunner.query(`ALTER TABLE "rent_contracts" DROP COLUMN "deposit_amount"`);
    }

}
