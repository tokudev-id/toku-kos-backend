import { MigrationInterface, QueryRunner } from 'typeorm';

export class ImplementSoftDelete1774200000000 implements MigrationInterface {
  name = 'ImplementSoftDelete1774200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "properties" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE "rooms" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE "residents" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE "maintenance_tickets" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE "inventory_templates" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE "room_inventory_items" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE "invoice_items" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE "expenses" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`);

    await queryRunner.query(`ALTER TABLE "residents" DROP CONSTRAINT IF EXISTS "UQ_32099ae5def7ea2c1f823d9761f"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "public"."IDX_residents_email_owner_active_unique"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_residents_email_owner_active_unique" ON "residents" ("email", "owner_id") WHERE "deleted_at" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "public"."IDX_residents_email_owner_active_unique"`);
    await queryRunner.query(
      `ALTER TABLE "residents" ADD CONSTRAINT "UQ_32099ae5def7ea2c1f823d9761f" UNIQUE ("email", "owner_id")`,
    );

    await queryRunner.query(`ALTER TABLE "payments" DROP COLUMN IF EXISTS "deleted_at"`);
    await queryRunner.query(`ALTER TABLE "expenses" DROP COLUMN IF EXISTS "deleted_at"`);
    await queryRunner.query(`ALTER TABLE "invoice_items" DROP COLUMN IF EXISTS "deleted_at"`);
    await queryRunner.query(`ALTER TABLE "invoices" DROP COLUMN IF EXISTS "deleted_at"`);
    await queryRunner.query(`ALTER TABLE "room_inventory_items" DROP COLUMN IF EXISTS "deleted_at"`);
    await queryRunner.query(`ALTER TABLE "inventory_templates" DROP COLUMN IF EXISTS "deleted_at"`);
    await queryRunner.query(`ALTER TABLE "maintenance_tickets" DROP COLUMN IF EXISTS "deleted_at"`);
    await queryRunner.query(`ALTER TABLE "media" DROP COLUMN IF EXISTS "deleted_at"`);
    await queryRunner.query(`ALTER TABLE "residents" DROP COLUMN IF EXISTS "deleted_at"`);
    await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN IF EXISTS "deleted_at"`);
    await queryRunner.query(`ALTER TABLE "properties" DROP COLUMN IF EXISTS "deleted_at"`);
  }
}
