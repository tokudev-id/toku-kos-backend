import { MigrationInterface, QueryRunner } from 'typeorm';

export class AlignPropertyDescriptionAndLocationNullability1773800000000 implements MigrationInterface {
  name = 'AlignPropertyDescriptionAndLocationNullability1773800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "properties" ADD "description" text`);
    await queryRunner.query(`UPDATE "properties" SET "description" = "notes" WHERE "description" IS NULL AND "notes" IS NOT NULL`);

    await queryRunner.query(`ALTER TABLE "properties" ALTER COLUMN "city" DROP NOT NULL`);
    await queryRunner.query(`ALTER TABLE "properties" ALTER COLUMN "province" DROP NOT NULL`);
    await queryRunner.query(`ALTER TABLE "properties" ALTER COLUMN "zip_code" DROP NOT NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE "properties" SET "city" = '' WHERE "city" IS NULL`);
    await queryRunner.query(`UPDATE "properties" SET "province" = '' WHERE "province" IS NULL`);
    await queryRunner.query(`UPDATE "properties" SET "zip_code" = '' WHERE "zip_code" IS NULL`);

    await queryRunner.query(`ALTER TABLE "properties" ALTER COLUMN "zip_code" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "properties" ALTER COLUMN "province" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "properties" ALTER COLUMN "city" SET NOT NULL`);

    await queryRunner.query(`ALTER TABLE "properties" DROP COLUMN "description"`);
  }
}
