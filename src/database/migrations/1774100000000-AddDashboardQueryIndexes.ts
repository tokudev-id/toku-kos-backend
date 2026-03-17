import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDashboardQueryIndexes1774100000000 implements MigrationInterface {
  name = 'AddDashboardQueryIndexes1774100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_properties_owner_id" ON "properties" ("owner_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_rooms_property_id" ON "rooms" ("property_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_invoices_owner_id" ON "invoices" ("owner_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_payments_invoice_id" ON "payments" ("invoice_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_expenses_owner_id" ON "expenses" ("owner_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_payments_paid_at" ON "payments" ("payment_date", "created_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_invoices_status_due_date" ON "invoices" ("status", "due_date")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_invoices_status_due_date"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_payments_paid_at"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_expenses_owner_id"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_payments_invoice_id"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_invoices_owner_id"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_rooms_property_id"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_properties_owner_id"`,
    );
  }
}
