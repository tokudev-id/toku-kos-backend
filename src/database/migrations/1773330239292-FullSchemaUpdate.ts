import { MigrationInterface, QueryRunner } from "typeorm";

export class FullSchemaUpdate1773330239292 implements MigrationInterface {
    name = 'FullSchemaUpdate1773330239292'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."owner_settings_penalty_type_enum" AS ENUM('flat', 'percentage')`);
        await queryRunner.query(`CREATE TABLE "owner_settings" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_id" uuid NOT NULL, "brand_name" character varying, "contact_email" character varying, "whatsapp_number" character varying, "bank_account" text, "billing_date" integer NOT NULL DEFAULT '1', "penalty_type" "public"."owner_settings_penalty_type_enum" NOT NULL DEFAULT 'flat', "penalty_per_day" numeric(10,2) NOT NULL DEFAULT '0', "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_8304fd29dfd81aa69dfbc42cca5" UNIQUE ("owner_id"), CONSTRAINT "PK_c4c30738bfd8b912089f132baf3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."inventory_templates_condition_enum" AS ENUM('baik', 'rusak ringan', 'rusak berat', 'hilang')`);
        await queryRunner.query(`CREATE TABLE "inventory_templates" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_id" uuid NOT NULL, "name" character varying NOT NULL, "qty" integer NOT NULL DEFAULT '1', "condition" "public"."inventory_templates_condition_enum" NOT NULL DEFAULT 'baik', "purchase_price" numeric(10,2) NOT NULL DEFAULT '0', "notes" text, "photo_url" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_69aafcfd3dd140062a74a961c6b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_82e6d8ae8b68be5791b6ea1065" ON "inventory_templates" ("owner_id") `);
        await queryRunner.query(`CREATE TYPE "public"."room_inventory_items_condition_enum" AS ENUM('baik', 'rusak ringan', 'rusak berat', 'hilang')`);
        await queryRunner.query(`CREATE TABLE "room_inventory_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "room_id" uuid NOT NULL, "name" character varying NOT NULL, "qty" integer NOT NULL DEFAULT '1', "condition" "public"."room_inventory_items_condition_enum" NOT NULL DEFAULT 'baik', "purchase_price" numeric(10,2) NOT NULL DEFAULT '0', "notes" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_245878ce3da8d69203375c3608f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_4fd55c5c41d5069c731ec0c785" ON "room_inventory_items" ("room_id") `);
        await queryRunner.query(`CREATE TYPE "public"."invoice_items_category_enum" AS ENUM('Sewa', 'Listrik', 'Air', 'Internet', 'Lainnya')`);
        await queryRunner.query(`CREATE TABLE "invoice_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "invoice_id" uuid NOT NULL, "name" character varying NOT NULL, "qty" integer NOT NULL DEFAULT '1', "unit_price" numeric(10,2) NOT NULL, "category" "public"."invoice_items_category_enum" NOT NULL DEFAULT 'Lainnya', CONSTRAINT "PK_53b99f9e0e2945e69de1a12b75a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_dc991d555664682cfe892eea2c" ON "invoice_items" ("invoice_id") `);
        await queryRunner.query(`ALTER TABLE "properties" ADD "notes" text`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD "floor" character varying`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD "size" character varying`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD "deposit" numeric(10,2)`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD "electricity_included" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD "water_included" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD "photo_url" character varying`);
        await queryRunner.query(`ALTER TABLE "residents" ADD "emergency_contact" character varying`);
        await queryRunner.query(`ALTER TABLE "residents" ADD "check_in_date" date`);
        await queryRunner.query(`ALTER TABLE "residents" ADD "notes" text`);
        await queryRunner.query(`CREATE TYPE "public"."residents_status_enum" AS ENUM('ACTIVE', 'CHECKOUT')`);
        await queryRunner.query(`ALTER TABLE "residents" ADD "status" "public"."residents_status_enum" NOT NULL DEFAULT 'ACTIVE'`);
        await queryRunner.query(`ALTER TABLE "invoices" ADD "period" character varying`);
        await queryRunner.query(`ALTER TABLE "invoices" ADD "discount" numeric(10,2) NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "payments" ADD "payment_date" TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "payments" ADD "notes" text`);
        await queryRunner.query(`ALTER TABLE "expenses" ADD "property_id" character varying`);
        await queryRunner.query(`ALTER TABLE "expenses" ADD "title" character varying NOT NULL`);
        await queryRunner.query(`CREATE TYPE "public"."expenses_category_enum" AS ENUM('Gaji Staff / Penjaga Kost', 'Pembayaran Air Bulanan', 'Pembayaran Listrik Bulanan', 'Alat-alat Kost', 'Tabung Gas Dapur', 'Renovasi / Perbaikan', 'Lainnya')`);
        await queryRunner.query(`ALTER TABLE "expenses" ADD "category" "public"."expenses_category_enum" NOT NULL DEFAULT 'Lainnya'`);
        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "price_per_year" DROP NOT NULL`);
        await queryRunner.query(`ALTER TYPE "public"."payments_payment_method_enum" RENAME TO "payments_payment_method_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."payments_payment_method_enum" AS ENUM('MANUAL_TRANSFER', 'E_WALLET', 'CASH')`);
        await queryRunner.query(`ALTER TABLE "payments" ALTER COLUMN "payment_method" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "payments" ALTER COLUMN "payment_method" TYPE "public"."payments_payment_method_enum" USING "payment_method"::"text"::"public"."payments_payment_method_enum"`);
        await queryRunner.query(`ALTER TABLE "payments" ALTER COLUMN "payment_method" SET DEFAULT 'MANUAL_TRANSFER'`);
        await queryRunner.query(`DROP TYPE "public"."payments_payment_method_enum_old"`);
        await queryRunner.query(`ALTER TABLE "expenses" DROP COLUMN "description"`);
        await queryRunner.query(`ALTER TABLE "expenses" ADD "description" text`);
        await queryRunner.query(`CREATE INDEX "IDX_d45651fdfe08150a636a034319" ON "expenses" ("property_id") `);
        await queryRunner.query(`ALTER TABLE "owner_settings" ADD CONSTRAINT "FK_8304fd29dfd81aa69dfbc42cca5" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "inventory_templates" ADD CONSTRAINT "FK_82e6d8ae8b68be5791b6ea10658" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "room_inventory_items" ADD CONSTRAINT "FK_4fd55c5c41d5069c731ec0c7855" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "invoice_items" ADD CONSTRAINT "FK_dc991d555664682cfe892eea2c1" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "invoice_items" DROP CONSTRAINT "FK_dc991d555664682cfe892eea2c1"`);
        await queryRunner.query(`ALTER TABLE "room_inventory_items" DROP CONSTRAINT "FK_4fd55c5c41d5069c731ec0c7855"`);
        await queryRunner.query(`ALTER TABLE "inventory_templates" DROP CONSTRAINT "FK_82e6d8ae8b68be5791b6ea10658"`);
        await queryRunner.query(`ALTER TABLE "owner_settings" DROP CONSTRAINT "FK_8304fd29dfd81aa69dfbc42cca5"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d45651fdfe08150a636a034319"`);
        await queryRunner.query(`ALTER TABLE "expenses" DROP COLUMN "description"`);
        await queryRunner.query(`ALTER TABLE "expenses" ADD "description" character varying NOT NULL`);
        await queryRunner.query(`CREATE TYPE "public"."payments_payment_method_enum_old" AS ENUM('MANUAL_TRANSFER', 'CASH')`);
        await queryRunner.query(`ALTER TABLE "payments" ALTER COLUMN "payment_method" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "payments" ALTER COLUMN "payment_method" TYPE "public"."payments_payment_method_enum_old" USING "payment_method"::"text"::"public"."payments_payment_method_enum_old"`);
        await queryRunner.query(`ALTER TABLE "payments" ALTER COLUMN "payment_method" SET DEFAULT 'MANUAL_TRANSFER'`);
        await queryRunner.query(`DROP TYPE "public"."payments_payment_method_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."payments_payment_method_enum_old" RENAME TO "payments_payment_method_enum"`);
        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "price_per_year" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "expenses" DROP COLUMN "category"`);
        await queryRunner.query(`DROP TYPE "public"."expenses_category_enum"`);
        await queryRunner.query(`ALTER TABLE "expenses" DROP COLUMN "title"`);
        await queryRunner.query(`ALTER TABLE "expenses" DROP COLUMN "property_id"`);
        await queryRunner.query(`ALTER TABLE "payments" DROP COLUMN "notes"`);
        await queryRunner.query(`ALTER TABLE "payments" DROP COLUMN "payment_date"`);
        await queryRunner.query(`ALTER TABLE "invoices" DROP COLUMN "discount"`);
        await queryRunner.query(`ALTER TABLE "invoices" DROP COLUMN "period"`);
        await queryRunner.query(`ALTER TABLE "residents" DROP COLUMN "status"`);
        await queryRunner.query(`DROP TYPE "public"."residents_status_enum"`);
        await queryRunner.query(`ALTER TABLE "residents" DROP COLUMN "notes"`);
        await queryRunner.query(`ALTER TABLE "residents" DROP COLUMN "check_in_date"`);
        await queryRunner.query(`ALTER TABLE "residents" DROP COLUMN "emergency_contact"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "photo_url"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "water_included"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "electricity_included"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "deposit"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "size"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "floor"`);
        await queryRunner.query(`ALTER TABLE "properties" DROP COLUMN "notes"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_dc991d555664682cfe892eea2c"`);
        await queryRunner.query(`DROP TABLE "invoice_items"`);
        await queryRunner.query(`DROP TYPE "public"."invoice_items_category_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_4fd55c5c41d5069c731ec0c785"`);
        await queryRunner.query(`DROP TABLE "room_inventory_items"`);
        await queryRunner.query(`DROP TYPE "public"."room_inventory_items_condition_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_82e6d8ae8b68be5791b6ea1065"`);
        await queryRunner.query(`DROP TABLE "inventory_templates"`);
        await queryRunner.query(`DROP TYPE "public"."inventory_templates_condition_enum"`);
        await queryRunner.query(`DROP TABLE "owner_settings"`);
        await queryRunner.query(`DROP TYPE "public"."owner_settings_penalty_type_enum"`);
    }

}
