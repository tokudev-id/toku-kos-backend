import { MigrationInterface, QueryRunner } from "typeorm";

export class MultiTenantResidentIndex1773285701885 implements MigrationInterface {
    name = 'MultiTenantResidentIndex1773285701885'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "owners" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying NOT NULL, "password_hash" character varying NOT NULL, "full_name" character varying NOT NULL, "phone_number" character varying, "company_name" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_df4ef717018c5dc7bd3f4ab0de5" UNIQUE ("email"), CONSTRAINT "PK_42838282f2e6b216301a70b02d6" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_df4ef717018c5dc7bd3f4ab0de" ON "owners" ("email") `);
        await queryRunner.query(`CREATE TABLE "subscription_plans" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "price_per_month" numeric(10,2) NOT NULL, "price_per_year" numeric(10,2) NOT NULL, "max_properties" integer NOT NULL, "max_rooms" integer NOT NULL, "has_wa_integration" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_9ab8fe6918451ab3d0a4fb6bb0c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."subscriptions_status_enum" AS ENUM('TRIAL', 'ACTIVE', 'PAST_DUE', 'CANCELLED')`);
        await queryRunner.query(`CREATE TABLE "subscriptions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_id" uuid NOT NULL, "plan_id" uuid NOT NULL, "status" "public"."subscriptions_status_enum" NOT NULL DEFAULT 'TRIAL', "current_period_start" date NOT NULL, "current_period_end" date NOT NULL, "cancel_at_period_end" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_a87248d73155605cf782be9ee5e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."subscription_bills_status_enum" AS ENUM('PENDING', 'PAST_DUE', 'PAID', 'FAILED')`);
        await queryRunner.query(`CREATE TABLE "subscription_bills" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "subscription_id" uuid NOT NULL, "invoice_number" character varying NOT NULL, "amount" numeric(10,2) NOT NULL, "status" "public"."subscription_bills_status_enum" NOT NULL DEFAULT 'PENDING', "due_date" date NOT NULL, "payment_gateway_url" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_14ce9497069c8fb43be4f4db449" UNIQUE ("invoice_number"), CONSTRAINT "PK_cf6bc7b0b4cd6fb0ea63d3d4989" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "properties" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_id" uuid NOT NULL, "name" character varying NOT NULL, "address" text NOT NULL, "city" character varying NOT NULL, "province" character varying NOT NULL, "zip_code" character varying NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_2d83bfa0b9fcd45dee1785af44d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_797b76e2d11a5bf755127d1aa6" ON "properties" ("owner_id") `);
        await queryRunner.query(`CREATE TYPE "public"."rooms_type_enum" AS ENUM('STANDARD', 'DELUXE', 'SUITE')`);
        await queryRunner.query(`CREATE TYPE "public"."rooms_status_enum" AS ENUM('AVAILABLE', 'OCCUPIED', 'MAINTENANCE')`);
        await queryRunner.query(`CREATE TABLE "rooms" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "property_id" uuid NOT NULL, "room_code" character varying NOT NULL, "type" "public"."rooms_type_enum" NOT NULL DEFAULT 'STANDARD', "price_per_month" numeric(10,2) NOT NULL, "price_per_year" numeric(10,2) NOT NULL, "status" "public"."rooms_status_enum" NOT NULL DEFAULT 'AVAILABLE', "facilities" jsonb NOT NULL DEFAULT '[]', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_0368a2d7c215f2d0458a54933f2" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_f3a3e21cdec3d9f8069edf6f52" ON "rooms" ("property_id") `);
        await queryRunner.query(`CREATE TABLE "residents" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_id" uuid NOT NULL, "email" character varying, "password_hash" character varying, "full_name" character varying NOT NULL, "phone_number" character varying, "identity_card_url" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_32099ae5def7ea2c1f823d9761f" UNIQUE ("email", "owner_id"), CONSTRAINT "PK_4c8d0413ee0e9a4ebbf500f7365" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_b7d589634aada3607b731472db" ON "residents" ("owner_id") `);
        await queryRunner.query(`CREATE TYPE "public"."rent_contracts_status_enum" AS ENUM('ACTIVE', 'TERMINATED', 'COMPLETED')`);
        await queryRunner.query(`CREATE TABLE "rent_contracts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "resident_id" uuid NOT NULL, "room_id" uuid NOT NULL, "start_date" date NOT NULL, "end_date" date NOT NULL, "agreed_price_per_month" numeric(10,2) NOT NULL, "status" "public"."rent_contracts_status_enum" NOT NULL DEFAULT 'ACTIVE', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_8fa8e085cca895d4fb3e8e53d2e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_a37347ec054cbbb3b005670c4e" ON "rent_contracts" ("resident_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_d8384225cb545bd97877fda418" ON "rent_contracts" ("room_id") `);
        await queryRunner.query(`CREATE TYPE "public"."invoices_status_enum" AS ENUM('UNPAID', 'PAID', 'VERIFICATION_PENDING')`);
        await queryRunner.query(`CREATE TABLE "invoices" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_id" uuid NOT NULL, "contract_id" uuid NOT NULL, "invoice_number" character varying NOT NULL, "total_amount" numeric(10,2) NOT NULL, "status" "public"."invoices_status_enum" NOT NULL DEFAULT 'UNPAID', "due_date" date NOT NULL, "paid_date" date, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_d8f8d3788694e1b3f96c42c36fb" UNIQUE ("invoice_number"), CONSTRAINT "PK_668cef7c22a427fd822cc1be3ce" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_c1241c6a1e1d92428d4b730c6c" ON "invoices" ("owner_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_2a1393659dc4aa043ed203c888" ON "invoices" ("contract_id") `);
        await queryRunner.query(`CREATE TYPE "public"."payments_payment_method_enum" AS ENUM('MANUAL_TRANSFER', 'CASH')`);
        await queryRunner.query(`CREATE TYPE "public"."payments_status_enum" AS ENUM('PENDING_VERIFICATION', 'VERIFIED', 'REJECTED')`);
        await queryRunner.query(`CREATE TABLE "payments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "invoice_id" uuid NOT NULL, "amount" numeric(10,2) NOT NULL, "payment_method" "public"."payments_payment_method_enum" NOT NULL DEFAULT 'MANUAL_TRANSFER', "proof_image_url" character varying, "status" "public"."payments_status_enum" NOT NULL DEFAULT 'PENDING_VERIFICATION', "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_197ab7af18c93fbb0c9b28b4a59" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_563a5e248518c623eebd987d43" ON "payments" ("invoice_id") `);
        await queryRunner.query(`CREATE TABLE "expenses" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_id" uuid NOT NULL, "description" character varying NOT NULL, "amount" numeric(10,2) NOT NULL, "expense_date" date NOT NULL, "receipt_image_url" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_94c3ceb17e3140abc9282c20610" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_b4ee198746cbc0ab7d9800a706" ON "expenses" ("owner_id") `);
        await queryRunner.query(`ALTER TABLE "subscriptions" ADD CONSTRAINT "FK_7dc6f309358b04777f86d1f3fef" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "subscriptions" ADD CONSTRAINT "FK_e45fca5d912c3a2fab512ac25dc" FOREIGN KEY ("plan_id") REFERENCES "subscription_plans"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "subscription_bills" ADD CONSTRAINT "FK_9ee4718e34eca8eee1145ff0d93" FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "properties" ADD CONSTRAINT "FK_797b76e2d11a5bf755127d1aa67" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD CONSTRAINT "FK_f3a3e21cdec3d9f8069edf6f52f" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "residents" ADD CONSTRAINT "FK_b7d589634aada3607b731472dbd" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "rent_contracts" ADD CONSTRAINT "FK_a37347ec054cbbb3b005670c4e2" FOREIGN KEY ("resident_id") REFERENCES "residents"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "rent_contracts" ADD CONSTRAINT "FK_d8384225cb545bd97877fda4186" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "invoices" ADD CONSTRAINT "FK_c1241c6a1e1d92428d4b730c6c4" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "invoices" ADD CONSTRAINT "FK_2a1393659dc4aa043ed203c8886" FOREIGN KEY ("contract_id") REFERENCES "rent_contracts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "payments" ADD CONSTRAINT "FK_563a5e248518c623eebd987d43e" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "expenses" ADD CONSTRAINT "FK_b4ee198746cbc0ab7d9800a7062" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "expenses" DROP CONSTRAINT "FK_b4ee198746cbc0ab7d9800a7062"`);
        await queryRunner.query(`ALTER TABLE "payments" DROP CONSTRAINT "FK_563a5e248518c623eebd987d43e"`);
        await queryRunner.query(`ALTER TABLE "invoices" DROP CONSTRAINT "FK_2a1393659dc4aa043ed203c8886"`);
        await queryRunner.query(`ALTER TABLE "invoices" DROP CONSTRAINT "FK_c1241c6a1e1d92428d4b730c6c4"`);
        await queryRunner.query(`ALTER TABLE "rent_contracts" DROP CONSTRAINT "FK_d8384225cb545bd97877fda4186"`);
        await queryRunner.query(`ALTER TABLE "rent_contracts" DROP CONSTRAINT "FK_a37347ec054cbbb3b005670c4e2"`);
        await queryRunner.query(`ALTER TABLE "residents" DROP CONSTRAINT "FK_b7d589634aada3607b731472dbd"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP CONSTRAINT "FK_f3a3e21cdec3d9f8069edf6f52f"`);
        await queryRunner.query(`ALTER TABLE "properties" DROP CONSTRAINT "FK_797b76e2d11a5bf755127d1aa67"`);
        await queryRunner.query(`ALTER TABLE "subscription_bills" DROP CONSTRAINT "FK_9ee4718e34eca8eee1145ff0d93"`);
        await queryRunner.query(`ALTER TABLE "subscriptions" DROP CONSTRAINT "FK_e45fca5d912c3a2fab512ac25dc"`);
        await queryRunner.query(`ALTER TABLE "subscriptions" DROP CONSTRAINT "FK_7dc6f309358b04777f86d1f3fef"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b4ee198746cbc0ab7d9800a706"`);
        await queryRunner.query(`DROP TABLE "expenses"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_563a5e248518c623eebd987d43"`);
        await queryRunner.query(`DROP TABLE "payments"`);
        await queryRunner.query(`DROP TYPE "public"."payments_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."payments_payment_method_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2a1393659dc4aa043ed203c888"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c1241c6a1e1d92428d4b730c6c"`);
        await queryRunner.query(`DROP TABLE "invoices"`);
        await queryRunner.query(`DROP TYPE "public"."invoices_status_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d8384225cb545bd97877fda418"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_a37347ec054cbbb3b005670c4e"`);
        await queryRunner.query(`DROP TABLE "rent_contracts"`);
        await queryRunner.query(`DROP TYPE "public"."rent_contracts_status_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b7d589634aada3607b731472db"`);
        await queryRunner.query(`DROP TABLE "residents"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_f3a3e21cdec3d9f8069edf6f52"`);
        await queryRunner.query(`DROP TABLE "rooms"`);
        await queryRunner.query(`DROP TYPE "public"."rooms_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."rooms_type_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_797b76e2d11a5bf755127d1aa6"`);
        await queryRunner.query(`DROP TABLE "properties"`);
        await queryRunner.query(`DROP TABLE "subscription_bills"`);
        await queryRunner.query(`DROP TYPE "public"."subscription_bills_status_enum"`);
        await queryRunner.query(`DROP TABLE "subscriptions"`);
        await queryRunner.query(`DROP TYPE "public"."subscriptions_status_enum"`);
        await queryRunner.query(`DROP TABLE "subscription_plans"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_df4ef717018c5dc7bd3f4ab0de"`);
        await queryRunner.query(`DROP TABLE "owners"`);
    }

}
