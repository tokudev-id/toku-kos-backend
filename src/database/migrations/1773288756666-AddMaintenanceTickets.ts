import { MigrationInterface, QueryRunner } from "typeorm";

export class AddMaintenanceTickets1773288756666 implements MigrationInterface {
    name = 'AddMaintenanceTickets1773288756666'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."maintenance_tickets_status_enum" AS ENUM('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED')`);
        await queryRunner.query(`CREATE TYPE "public"."maintenance_tickets_priority_enum" AS ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT')`);
        await queryRunner.query(`CREATE TABLE "maintenance_tickets" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_id" uuid NOT NULL, "property_id" uuid NOT NULL, "room_id" uuid NOT NULL, "resident_id" uuid NOT NULL, "title" character varying NOT NULL, "description" text NOT NULL, "status" "public"."maintenance_tickets_status_enum" NOT NULL DEFAULT 'OPEN', "priority" "public"."maintenance_tickets_priority_enum" NOT NULL DEFAULT 'MEDIUM', "media_urls" jsonb NOT NULL DEFAULT '[]', "resolution_note" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_6864618af429f4de6b8aede5afa" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_110ea3b316a5efc427ed2bcc44" ON "maintenance_tickets" ("owner_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_cd98fd3d615afd92e57783c213" ON "maintenance_tickets" ("property_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_ea15ca98c3a10fa3c768dfb503" ON "maintenance_tickets" ("room_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_13399697b38a63038d0b460750" ON "maintenance_tickets" ("resident_id") `);
        await queryRunner.query(`ALTER TABLE "maintenance_tickets" ADD CONSTRAINT "FK_110ea3b316a5efc427ed2bcc443" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "maintenance_tickets" ADD CONSTRAINT "FK_cd98fd3d615afd92e57783c213a" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "maintenance_tickets" ADD CONSTRAINT "FK_ea15ca98c3a10fa3c768dfb5037" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "maintenance_tickets" ADD CONSTRAINT "FK_13399697b38a63038d0b4607502" FOREIGN KEY ("resident_id") REFERENCES "residents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "maintenance_tickets" DROP CONSTRAINT "FK_13399697b38a63038d0b4607502"`);
        await queryRunner.query(`ALTER TABLE "maintenance_tickets" DROP CONSTRAINT "FK_ea15ca98c3a10fa3c768dfb5037"`);
        await queryRunner.query(`ALTER TABLE "maintenance_tickets" DROP CONSTRAINT "FK_cd98fd3d615afd92e57783c213a"`);
        await queryRunner.query(`ALTER TABLE "maintenance_tickets" DROP CONSTRAINT "FK_110ea3b316a5efc427ed2bcc443"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_13399697b38a63038d0b460750"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ea15ca98c3a10fa3c768dfb503"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_cd98fd3d615afd92e57783c213"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_110ea3b316a5efc427ed2bcc44"`);
        await queryRunner.query(`DROP TABLE "maintenance_tickets"`);
        await queryRunner.query(`DROP TYPE "public"."maintenance_tickets_priority_enum"`);
        await queryRunner.query(`DROP TYPE "public"."maintenance_tickets_status_enum"`);
    }

}
