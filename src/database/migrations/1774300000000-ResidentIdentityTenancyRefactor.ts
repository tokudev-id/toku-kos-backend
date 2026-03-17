import { MigrationInterface, QueryRunner } from 'typeorm';

export class ResidentIdentityTenancyRefactor1774300000000 implements MigrationInterface {
  name = 'ResidentIdentityTenancyRefactor1774300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "resident_profiles" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "email" character varying NOT NULL,
        "full_name" character varying NOT NULL,
        "phone_number" character varying,
        "identity_card_url" character varying,
        "password_hash" character varying,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_resident_profiles_email" UNIQUE ("email"),
        CONSTRAINT "PK_resident_profiles_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`ALTER TABLE "residents" ADD COLUMN IF NOT EXISTS "profile_id" uuid`);

    await queryRunner.query(`
      INSERT INTO "resident_profiles" (
        "email", "full_name", "phone_number", "identity_card_url", "password_hash", "created_at", "updated_at"
      )
      SELECT DISTINCT ON (r.email)
        r.email,
        r.full_name,
        r.phone_number,
        r.identity_card_url,
        r.password_hash,
        r.created_at,
        now()
      FROM "residents" r
      WHERE r.email IS NOT NULL
      ON CONFLICT ("email") DO NOTHING
    `);

    await queryRunner.query(`
      UPDATE "residents" r
      SET "profile_id" = p.id
      FROM "resident_profiles" p
      WHERE r.email = p.email AND r.profile_id IS NULL
    `);

    await queryRunner.query(`
      INSERT INTO "resident_profiles" ("email", "full_name", "created_at", "updated_at")
      SELECT
        CONCAT('resident+', r.id::text, '@generated.local') AS email,
        COALESCE(r.full_name, 'Resident') AS full_name,
        now(),
        now()
      FROM "residents" r
      WHERE r.profile_id IS NULL
    `);

    await queryRunner.query(`
      UPDATE "residents" r
      SET "profile_id" = p.id
      FROM "resident_profiles" p
      WHERE r.profile_id IS NULL AND p.email = CONCAT('resident+', r.id::text, '@generated.local')
    `);

    await queryRunner.query(`ALTER TABLE "residents" ALTER COLUMN "profile_id" SET NOT NULL`);

    await queryRunner.query(`
      ALTER TABLE "residents"
      ADD CONSTRAINT "FK_residents_profile_id"
      FOREIGN KEY ("profile_id") REFERENCES "resident_profiles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
    `);

    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_residents_email_owner_active_unique"`);
    await queryRunner.query(`ALTER TABLE "residents" RENAME TO "resident_tenancies"`);

    await queryRunner.query(`ALTER TABLE "resident_tenancies" DROP COLUMN IF EXISTS "email"`);
    await queryRunner.query(`ALTER TABLE "resident_tenancies" DROP COLUMN IF EXISTS "password_hash"`);
    await queryRunner.query(`ALTER TABLE "resident_tenancies" DROP COLUMN IF EXISTS "full_name"`);
    await queryRunner.query(`ALTER TABLE "resident_tenancies" DROP COLUMN IF EXISTS "phone_number"`);
    await queryRunner.query(`ALTER TABLE "resident_tenancies" DROP COLUMN IF EXISTS "identity_card_url"`);

    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_tenancies_profile_owner_active_unique"
      ON "resident_tenancies" ("profile_id", "owner_id")
      WHERE "deleted_at" IS NULL
    `);

    await queryRunner.query(`ALTER TABLE "rent_contracts" RENAME COLUMN "resident_id" TO "tenancy_id"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_a37347ec054cbbb3b005670c4e"`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_rent_contracts_tenancy_id" ON "rent_contracts" ("tenancy_id")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_rent_contracts_tenancy_id"`);
    await queryRunner.query(`ALTER TABLE "rent_contracts" RENAME COLUMN "tenancy_id" TO "resident_id"`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_a37347ec054cbbb3b005670c4e" ON "rent_contracts" ("resident_id")`);

    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_tenancies_profile_owner_active_unique"`);

    await queryRunner.query(`ALTER TABLE "resident_tenancies" ADD COLUMN IF NOT EXISTS "email" character varying`);
    await queryRunner.query(`ALTER TABLE "resident_tenancies" ADD COLUMN IF NOT EXISTS "password_hash" character varying`);
    await queryRunner.query(`ALTER TABLE "resident_tenancies" ADD COLUMN IF NOT EXISTS "full_name" character varying`);
    await queryRunner.query(`ALTER TABLE "resident_tenancies" ADD COLUMN IF NOT EXISTS "phone_number" character varying`);
    await queryRunner.query(`ALTER TABLE "resident_tenancies" ADD COLUMN IF NOT EXISTS "identity_card_url" character varying`);

    await queryRunner.query(`
      UPDATE "resident_tenancies" t
      SET
        email = p.email,
        password_hash = p.password_hash,
        full_name = p.full_name,
        phone_number = p.phone_number,
        identity_card_url = p.identity_card_url
      FROM "resident_profiles" p
      WHERE t.profile_id = p.id
    `);

    await queryRunner.query(`ALTER TABLE "resident_tenancies" RENAME TO "residents"`);
    await queryRunner.query(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_residents_email_owner_active_unique" ON "residents" ("email", "owner_id") WHERE "deleted_at" IS NULL`);

    await queryRunner.query(`ALTER TABLE "residents" DROP CONSTRAINT IF EXISTS "FK_residents_profile_id"`);
    await queryRunner.query(`ALTER TABLE "residents" DROP COLUMN IF EXISTS "profile_id"`);

    await queryRunner.query(`DROP TABLE IF EXISTS "resident_profiles"`);
  }
}
