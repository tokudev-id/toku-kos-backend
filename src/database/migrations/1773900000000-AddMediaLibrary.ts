import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMediaLibrary1773900000000 implements MigrationInterface {
  name = 'AddMediaLibrary1773900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TYPE "public"."media_type_enum" AS ENUM('GENERAL', 'ROOM_PHOTO', 'PROPERTY_PHOTO', 'PAYMENT_PROOF')`);
    await queryRunner.query(`CREATE TABLE "media" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_id" uuid NOT NULL, "url" character varying NOT NULL, "public_id" character varying, "original_name" character varying, "mime_type" character varying, "file_size" integer, "type" "public"."media_type_enum" NOT NULL DEFAULT 'GENERAL', "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_0e5d7d27a675f708b08500d75e0" PRIMARY KEY ("id"))`);
    await queryRunner.query(`CREATE INDEX "IDX_dfdf899f2f5f79cc83f3f2ca14" ON "media" ("owner_id") `);

    await queryRunner.query(`CREATE TABLE "room_media" ("roomsId" uuid NOT NULL, "mediaId" uuid NOT NULL, CONSTRAINT "PK_31977f9f2add9327f2f86464220" PRIMARY KEY ("roomsId", "mediaId"))`);
    await queryRunner.query(`CREATE INDEX "IDX_152bf8a4a66f3ecbb89feea393" ON "room_media" ("roomsId") `);
    await queryRunner.query(`CREATE INDEX "IDX_71950353a41ee8cd41f17f02f6" ON "room_media" ("mediaId") `);

    await queryRunner.query(`ALTER TABLE "media" ADD CONSTRAINT "FK_dfdf899f2f5f79cc83f3f2ca140" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "room_media" ADD CONSTRAINT "FK_152bf8a4a66f3ecbb89feea3939" FOREIGN KEY ("roomsId") REFERENCES "rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    await queryRunner.query(`ALTER TABLE "room_media" ADD CONSTRAINT "FK_71950353a41ee8cd41f17f02f69" FOREIGN KEY ("mediaId") REFERENCES "media"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "room_media" DROP CONSTRAINT "FK_71950353a41ee8cd41f17f02f69"`);
    await queryRunner.query(`ALTER TABLE "room_media" DROP CONSTRAINT "FK_152bf8a4a66f3ecbb89feea3939"`);
    await queryRunner.query(`ALTER TABLE "media" DROP CONSTRAINT "FK_dfdf899f2f5f79cc83f3f2ca140"`);

    await queryRunner.query(`DROP INDEX "public"."IDX_71950353a41ee8cd41f17f02f6"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_152bf8a4a66f3ecbb89feea393"`);
    await queryRunner.query(`DROP TABLE "room_media"`);

    await queryRunner.query(`DROP INDEX "public"."IDX_dfdf899f2f5f79cc83f3f2ca14"`);
    await queryRunner.query(`DROP TABLE "media"`);
    await queryRunner.query(`DROP TYPE "public"."media_type_enum"`);
  }
}
