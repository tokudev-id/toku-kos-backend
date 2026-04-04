import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialMigration1773731989191 implements MigrationInterface {
  name = 'InitialMigration1773731989191';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "owners" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying NOT NULL, "password_hash" character varying NOT NULL, "full_name" character varying NOT NULL, "phone_number" character varying, "company_name" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_df4ef717018c5dc7bd3f4ab0de5" UNIQUE ("email"), CONSTRAINT "PK_42838282f2e6b216301a70b02d6" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_df4ef717018c5dc7bd3f4ab0de" ON "owners" ("email") `,
    );
    await queryRunner.query(
      `CREATE TABLE "subscription_plans" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "price_per_month" numeric(10,2) NOT NULL, "price_per_year" numeric(10,2) NOT NULL, "max_properties" integer NOT NULL, "max_rooms" integer NOT NULL, "has_wa_integration" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_9ab8fe6918451ab3d0a4fb6bb0c" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."subscriptions_status_enum" AS ENUM('TRIAL', 'ACTIVE', 'PAST_DUE', 'CANCELLED')`,
    );
    await queryRunner.query(
      `CREATE TABLE "subscriptions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_id" uuid NOT NULL, "plan_id" uuid NOT NULL, "status" "public"."subscriptions_status_enum" NOT NULL DEFAULT 'TRIAL', "current_period_start" date NOT NULL, "current_period_end" date NOT NULL, "cancel_at_period_end" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_a87248d73155605cf782be9ee5e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."subscription_bills_status_enum" AS ENUM('PENDING', 'PAST_DUE', 'PAID', 'FAILED')`,
    );
    await queryRunner.query(
      `CREATE TABLE "subscription_bills" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "subscription_id" uuid NOT NULL, "invoice_number" character varying NOT NULL, "amount" numeric(10,2) NOT NULL, "status" "public"."subscription_bills_status_enum" NOT NULL DEFAULT 'PENDING', "due_date" date NOT NULL, "payment_gateway_url" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_14ce9497069c8fb43be4f4db449" UNIQUE ("invoice_number"), CONSTRAINT "PK_cf6bc7b0b4cd6fb0ea63d3d4989" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "properties" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_id" uuid NOT NULL, "name" character varying NOT NULL, "address" text NOT NULL, "city" character varying, "province" character varying, "zip_code" character varying, "notes" text, "description" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, CONSTRAINT "PK_2d83bfa0b9fcd45dee1785af44d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_797b76e2d11a5bf755127d1aa6" ON "properties" ("owner_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."media_type_enum" AS ENUM('GENERAL', 'ROOM_PHOTO', 'PROPERTY_PHOTO', 'PAYMENT_PROOF')`,
    );
    await queryRunner.query(
      `CREATE TABLE "media" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_id" uuid NOT NULL, "url" character varying NOT NULL, "public_id" character varying, "original_name" character varying, "mime_type" character varying, "file_size" integer, "type" "public"."media_type_enum" NOT NULL DEFAULT 'GENERAL', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, CONSTRAINT "PK_f4e0fcac36e050de337b670d8bd" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c6889397830b5ed0f2a3036206" ON "media" ("owner_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."rooms_type_enum" AS ENUM('STANDARD', 'DELUXE', 'SUITE')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."rooms_status_enum" AS ENUM('AVAILABLE', 'OCCUPIED', 'MAINTENANCE')`,
    );
    await queryRunner.query(
      `CREATE TABLE "rooms" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "property_id" uuid NOT NULL, "room_code" character varying NOT NULL, "type" "public"."rooms_type_enum" NOT NULL DEFAULT 'STANDARD', "floor" character varying, "size" character varying, "price_per_month" numeric(10,2) NOT NULL, "price_per_year" numeric(10,2), "deposit" numeric(10,2), "status" "public"."rooms_status_enum" NOT NULL DEFAULT 'AVAILABLE', "electricity_included" boolean NOT NULL DEFAULT false, "water_included" boolean NOT NULL DEFAULT false, "photo_url" character varying, "facilities" jsonb NOT NULL DEFAULT '[]', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, CONSTRAINT "PK_0368a2d7c215f2d0458a54933f2" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f3a3e21cdec3d9f8069edf6f52" ON "rooms" ("property_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."rent_contracts_status_enum" AS ENUM('ACTIVE', 'TERMINATED', 'COMPLETED')`,
    );
    await queryRunner.query(
      `CREATE TABLE "rent_contracts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "tenancy_id" uuid NOT NULL, "room_id" uuid NOT NULL, "start_date" date NOT NULL, "end_date" date NOT NULL, "agreed_price_per_month" numeric(10,2) NOT NULL, "billing_cycle_months" integer NOT NULL DEFAULT '1', "status" "public"."rent_contracts_status_enum" NOT NULL DEFAULT 'ACTIVE', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_8fa8e085cca895d4fb3e8e53d2e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ac48c5315f7a5c846fd6fe3431" ON "rent_contracts" ("tenancy_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d8384225cb545bd97877fda418" ON "rent_contracts" ("room_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "resident_profiles" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying NOT NULL, "full_name" character varying NOT NULL, "phone_number" character varying, "identity_card_url" character varying, "password_hash" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_e0c76599c97f94d9e8c9ce610fa" UNIQUE ("email"), CONSTRAINT "PK_f26e00237e20b71c4d8acaab8a4" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e0c76599c97f94d9e8c9ce610f" ON "resident_profiles" ("email") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."resident_tenancies_status_enum" AS ENUM('ACTIVE', 'CHECKOUT')`,
    );
    await queryRunner.query(
      `CREATE TABLE "resident_tenancies" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_id" uuid NOT NULL, "profile_id" uuid NOT NULL, "emergency_contact" character varying, "check_in_date" date, "notes" text, "status" "public"."resident_tenancies_status_enum" NOT NULL DEFAULT 'ACTIVE', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, CONSTRAINT "PK_73bc2075f5c872395240fce5674" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d0f75fe15c3d328b0d30edb680" ON "resident_tenancies" ("owner_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_871736862cbfae99bc2b999fd7" ON "resident_tenancies" ("profile_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_tenancies_profile_owner_active_unique" ON "resident_tenancies" ("profile_id", "owner_id") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."owner_settings_penalty_type_enum" AS ENUM('flat', 'percentage')`,
    );
    await queryRunner.query(
      `CREATE TABLE "owner_settings" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_id" uuid NOT NULL, "brand_name" character varying, "contact_email" character varying, "whatsapp_number" character varying, "bank_account" text, "billing_date" integer NOT NULL DEFAULT '1', "penalty_type" "public"."owner_settings_penalty_type_enum" NOT NULL DEFAULT 'flat', "penalty_per_day" numeric(10,2) NOT NULL DEFAULT '0', "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_8304fd29dfd81aa69dfbc42cca5" UNIQUE ("owner_id"), CONSTRAINT "PK_c4c30738bfd8b912089f132baf3" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."maintenance_tickets_status_enum" AS ENUM('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."maintenance_tickets_priority_enum" AS ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT')`,
    );
    await queryRunner.query(
      `CREATE TABLE "maintenance_tickets" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_id" uuid NOT NULL, "property_id" uuid NOT NULL, "room_id" uuid NOT NULL, "resident_id" uuid NOT NULL, "title" character varying NOT NULL, "description" text NOT NULL, "status" "public"."maintenance_tickets_status_enum" NOT NULL DEFAULT 'OPEN', "priority" "public"."maintenance_tickets_priority_enum" NOT NULL DEFAULT 'MEDIUM', "media_urls" jsonb NOT NULL DEFAULT '[]', "resolution_note" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, CONSTRAINT "PK_6864618af429f4de6b8aede5afa" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_110ea3b316a5efc427ed2bcc44" ON "maintenance_tickets" ("owner_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_cd98fd3d615afd92e57783c213" ON "maintenance_tickets" ("property_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ea15ca98c3a10fa3c768dfb503" ON "maintenance_tickets" ("room_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_13399697b38a63038d0b460750" ON "maintenance_tickets" ("resident_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."inventory_templates_condition_enum" AS ENUM('baik', 'rusak ringan', 'rusak berat', 'hilang')`,
    );
    await queryRunner.query(
      `CREATE TABLE "inventory_templates" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_id" uuid NOT NULL, "name" character varying NOT NULL, "qty" integer NOT NULL DEFAULT '1', "condition" "public"."inventory_templates_condition_enum" NOT NULL DEFAULT 'baik', "purchase_price" numeric(10,2) NOT NULL DEFAULT '0', "notes" text, "photo_url" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, CONSTRAINT "PK_69aafcfd3dd140062a74a961c6b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_82e6d8ae8b68be5791b6ea1065" ON "inventory_templates" ("owner_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."room_inventory_items_condition_enum" AS ENUM('baik', 'rusak ringan', 'rusak berat', 'hilang')`,
    );
    await queryRunner.query(
      `CREATE TABLE "room_inventory_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "room_id" uuid NOT NULL, "name" character varying NOT NULL, "qty" integer NOT NULL DEFAULT '1', "condition" "public"."room_inventory_items_condition_enum" NOT NULL DEFAULT 'baik', "purchase_price" numeric(10,2) NOT NULL DEFAULT '0', "notes" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, CONSTRAINT "PK_245878ce3da8d69203375c3608f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_4fd55c5c41d5069c731ec0c785" ON "room_inventory_items" ("room_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."invoice_items_category_enum" AS ENUM('Sewa', 'Listrik', 'Air', 'Internet', 'Lainnya')`,
    );
    await queryRunner.query(
      `CREATE TABLE "invoice_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "invoice_id" uuid NOT NULL, "name" character varying NOT NULL, "qty" integer NOT NULL DEFAULT '1', "unit_price" numeric(10,2) NOT NULL, "category" "public"."invoice_items_category_enum" NOT NULL DEFAULT 'Lainnya', "deleted_at" TIMESTAMP, CONSTRAINT "PK_53b99f9e0e2945e69de1a12b75a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_dc991d555664682cfe892eea2c" ON "invoice_items" ("invoice_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."invoices_status_enum" AS ENUM('UNPAID', 'PAID', 'VERIFICATION_PENDING')`,
    );
    await queryRunner.query(
      `CREATE TABLE "invoices" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_id" uuid NOT NULL, "contract_id" uuid NOT NULL, "invoice_number" character varying NOT NULL, "period" character varying, "total_amount" numeric(10,2) NOT NULL, "discount" numeric(10,2) NOT NULL DEFAULT '0', "status" "public"."invoices_status_enum" NOT NULL DEFAULT 'UNPAID', "due_date" date NOT NULL, "paid_date" date, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, CONSTRAINT "UQ_d8f8d3788694e1b3f96c42c36fb" UNIQUE ("invoice_number"), CONSTRAINT "PK_668cef7c22a427fd822cc1be3ce" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c1241c6a1e1d92428d4b730c6c" ON "invoices" ("owner_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_2a1393659dc4aa043ed203c888" ON "invoices" ("contract_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."payments_payment_method_enum" AS ENUM('MANUAL_TRANSFER', 'E_WALLET', 'CASH')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."payments_status_enum" AS ENUM('PENDING_VERIFICATION', 'VERIFIED', 'REJECTED')`,
    );
    await queryRunner.query(
      `CREATE TABLE "payments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "invoice_id" uuid NOT NULL, "amount" numeric(10,2) NOT NULL, "proof_file" character varying, "payment_method" "public"."payments_payment_method_enum" NOT NULL DEFAULT 'MANUAL_TRANSFER', "payment_date" TIMESTAMP, "notes" text, "proof_image_url" character varying, "status" "public"."payments_status_enum" NOT NULL DEFAULT 'PENDING_VERIFICATION', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, CONSTRAINT "PK_197ab7af18c93fbb0c9b28b4a59" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_563a5e248518c623eebd987d43" ON "payments" ("invoice_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."expenses_category_enum" AS ENUM('Gaji Staff / Penjaga Kost', 'Pembayaran Air Bulanan', 'Pembayaran Listrik Bulanan', 'Alat-alat Kost', 'Tabung Gas Dapur', 'Renovasi / Perbaikan', 'Lainnya')`,
    );
    await queryRunner.query(
      `CREATE TABLE "expenses" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_id" uuid NOT NULL, "property_id" character varying, "title" character varying NOT NULL, "description" text, "category" "public"."expenses_category_enum" NOT NULL DEFAULT 'Lainnya', "amount" numeric(10,2) NOT NULL, "expense_date" date NOT NULL, "receipt_image_url" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, CONSTRAINT "PK_94c3ceb17e3140abc9282c20610" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b4ee198746cbc0ab7d9800a706" ON "expenses" ("owner_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d45651fdfe08150a636a034319" ON "expenses" ("property_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "room_media" ("roomsId" uuid NOT NULL, "mediaId" uuid NOT NULL, CONSTRAINT "PK_ece1e16ee2174132400973286fa" PRIMARY KEY ("roomsId", "mediaId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_cdc72ff7c2de592d5bb30e895d" ON "room_media" ("roomsId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_cde1352f76d6381e0687682ef4" ON "room_media" ("mediaId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" ADD CONSTRAINT "FK_7dc6f309358b04777f86d1f3fef" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" ADD CONSTRAINT "FK_e45fca5d912c3a2fab512ac25dc" FOREIGN KEY ("plan_id") REFERENCES "subscription_plans"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription_bills" ADD CONSTRAINT "FK_9ee4718e34eca8eee1145ff0d93" FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "properties" ADD CONSTRAINT "FK_797b76e2d11a5bf755127d1aa67" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "media" ADD CONSTRAINT "FK_c6889397830b5ed0f2a30362065" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "rooms" ADD CONSTRAINT "FK_f3a3e21cdec3d9f8069edf6f52f" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "rent_contracts" ADD CONSTRAINT "FK_ac48c5315f7a5c846fd6fe3431c" FOREIGN KEY ("tenancy_id") REFERENCES "resident_tenancies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "rent_contracts" ADD CONSTRAINT "FK_d8384225cb545bd97877fda4186" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "resident_tenancies" ADD CONSTRAINT "FK_d0f75fe15c3d328b0d30edb680b" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "resident_tenancies" ADD CONSTRAINT "FK_871736862cbfae99bc2b999fd79" FOREIGN KEY ("profile_id") REFERENCES "resident_profiles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "owner_settings" ADD CONSTRAINT "FK_8304fd29dfd81aa69dfbc42cca5" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "maintenance_tickets" ADD CONSTRAINT "FK_110ea3b316a5efc427ed2bcc443" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "maintenance_tickets" ADD CONSTRAINT "FK_cd98fd3d615afd92e57783c213a" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "maintenance_tickets" ADD CONSTRAINT "FK_ea15ca98c3a10fa3c768dfb5037" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "maintenance_tickets" ADD CONSTRAINT "FK_13399697b38a63038d0b4607502" FOREIGN KEY ("resident_id") REFERENCES "resident_tenancies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "inventory_templates" ADD CONSTRAINT "FK_82e6d8ae8b68be5791b6ea10658" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "room_inventory_items" ADD CONSTRAINT "FK_4fd55c5c41d5069c731ec0c7855" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "invoice_items" ADD CONSTRAINT "FK_dc991d555664682cfe892eea2c1" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "invoices" ADD CONSTRAINT "FK_c1241c6a1e1d92428d4b730c6c4" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "invoices" ADD CONSTRAINT "FK_2a1393659dc4aa043ed203c8886" FOREIGN KEY ("contract_id") REFERENCES "rent_contracts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "payments" ADD CONSTRAINT "FK_563a5e248518c623eebd987d43e" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "expenses" ADD CONSTRAINT "FK_b4ee198746cbc0ab7d9800a7062" FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "room_media" ADD CONSTRAINT "FK_cdc72ff7c2de592d5bb30e895d7" FOREIGN KEY ("roomsId") REFERENCES "rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "room_media" ADD CONSTRAINT "FK_cde1352f76d6381e0687682ef4d" FOREIGN KEY ("mediaId") REFERENCES "media"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "room_media" DROP CONSTRAINT "FK_cde1352f76d6381e0687682ef4d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "room_media" DROP CONSTRAINT "FK_cdc72ff7c2de592d5bb30e895d7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "expenses" DROP CONSTRAINT "FK_b4ee198746cbc0ab7d9800a7062"`,
    );
    await queryRunner.query(
      `ALTER TABLE "payments" DROP CONSTRAINT "FK_563a5e248518c623eebd987d43e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invoices" DROP CONSTRAINT "FK_2a1393659dc4aa043ed203c8886"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invoices" DROP CONSTRAINT "FK_c1241c6a1e1d92428d4b730c6c4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invoice_items" DROP CONSTRAINT "FK_dc991d555664682cfe892eea2c1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "room_inventory_items" DROP CONSTRAINT "FK_4fd55c5c41d5069c731ec0c7855"`,
    );
    await queryRunner.query(
      `ALTER TABLE "inventory_templates" DROP CONSTRAINT "FK_82e6d8ae8b68be5791b6ea10658"`,
    );
    await queryRunner.query(
      `ALTER TABLE "maintenance_tickets" DROP CONSTRAINT "FK_13399697b38a63038d0b4607502"`,
    );
    await queryRunner.query(
      `ALTER TABLE "maintenance_tickets" DROP CONSTRAINT "FK_ea15ca98c3a10fa3c768dfb5037"`,
    );
    await queryRunner.query(
      `ALTER TABLE "maintenance_tickets" DROP CONSTRAINT "FK_cd98fd3d615afd92e57783c213a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "maintenance_tickets" DROP CONSTRAINT "FK_110ea3b316a5efc427ed2bcc443"`,
    );
    await queryRunner.query(
      `ALTER TABLE "owner_settings" DROP CONSTRAINT "FK_8304fd29dfd81aa69dfbc42cca5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "resident_tenancies" DROP CONSTRAINT "FK_871736862cbfae99bc2b999fd79"`,
    );
    await queryRunner.query(
      `ALTER TABLE "resident_tenancies" DROP CONSTRAINT "FK_d0f75fe15c3d328b0d30edb680b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rent_contracts" DROP CONSTRAINT "FK_d8384225cb545bd97877fda4186"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rent_contracts" DROP CONSTRAINT "FK_ac48c5315f7a5c846fd6fe3431c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rooms" DROP CONSTRAINT "FK_f3a3e21cdec3d9f8069edf6f52f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "media" DROP CONSTRAINT "FK_c6889397830b5ed0f2a30362065"`,
    );
    await queryRunner.query(
      `ALTER TABLE "properties" DROP CONSTRAINT "FK_797b76e2d11a5bf755127d1aa67"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription_bills" DROP CONSTRAINT "FK_9ee4718e34eca8eee1145ff0d93"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" DROP CONSTRAINT "FK_e45fca5d912c3a2fab512ac25dc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" DROP CONSTRAINT "FK_7dc6f309358b04777f86d1f3fef"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_cde1352f76d6381e0687682ef4"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_cdc72ff7c2de592d5bb30e895d"`,
    );
    await queryRunner.query(`DROP TABLE "room_media"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_d45651fdfe08150a636a034319"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_b4ee198746cbc0ab7d9800a706"`,
    );
    await queryRunner.query(`DROP TABLE "expenses"`);
    await queryRunner.query(`DROP TYPE "public"."expenses_category_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_563a5e248518c623eebd987d43"`,
    );
    await queryRunner.query(`DROP TABLE "payments"`);
    await queryRunner.query(`DROP TYPE "public"."payments_status_enum"`);
    await queryRunner.query(
      `DROP TYPE "public"."payments_payment_method_enum"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_2a1393659dc4aa043ed203c888"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_c1241c6a1e1d92428d4b730c6c"`,
    );
    await queryRunner.query(`DROP TABLE "invoices"`);
    await queryRunner.query(`DROP TYPE "public"."invoices_status_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_dc991d555664682cfe892eea2c"`,
    );
    await queryRunner.query(`DROP TABLE "invoice_items"`);
    await queryRunner.query(`DROP TYPE "public"."invoice_items_category_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_4fd55c5c41d5069c731ec0c785"`,
    );
    await queryRunner.query(`DROP TABLE "room_inventory_items"`);
    await queryRunner.query(
      `DROP TYPE "public"."room_inventory_items_condition_enum"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_82e6d8ae8b68be5791b6ea1065"`,
    );
    await queryRunner.query(`DROP TABLE "inventory_templates"`);
    await queryRunner.query(
      `DROP TYPE "public"."inventory_templates_condition_enum"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_13399697b38a63038d0b460750"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ea15ca98c3a10fa3c768dfb503"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_cd98fd3d615afd92e57783c213"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_110ea3b316a5efc427ed2bcc44"`,
    );
    await queryRunner.query(`DROP TABLE "maintenance_tickets"`);
    await queryRunner.query(
      `DROP TYPE "public"."maintenance_tickets_priority_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."maintenance_tickets_status_enum"`,
    );
    await queryRunner.query(`DROP TABLE "owner_settings"`);
    await queryRunner.query(
      `DROP TYPE "public"."owner_settings_penalty_type_enum"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_tenancies_profile_owner_active_unique"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_871736862cbfae99bc2b999fd7"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_d0f75fe15c3d328b0d30edb680"`,
    );
    await queryRunner.query(`DROP TABLE "resident_tenancies"`);
    await queryRunner.query(
      `DROP TYPE "public"."resident_tenancies_status_enum"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_e0c76599c97f94d9e8c9ce610f"`,
    );
    await queryRunner.query(`DROP TABLE "resident_profiles"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_d8384225cb545bd97877fda418"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ac48c5315f7a5c846fd6fe3431"`,
    );
    await queryRunner.query(`DROP TABLE "rent_contracts"`);
    await queryRunner.query(`DROP TYPE "public"."rent_contracts_status_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_f3a3e21cdec3d9f8069edf6f52"`,
    );
    await queryRunner.query(`DROP TABLE "rooms"`);
    await queryRunner.query(`DROP TYPE "public"."rooms_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."rooms_type_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_c6889397830b5ed0f2a3036206"`,
    );
    await queryRunner.query(`DROP TABLE "media"`);
    await queryRunner.query(`DROP TYPE "public"."media_type_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_797b76e2d11a5bf755127d1aa6"`,
    );
    await queryRunner.query(`DROP TABLE "properties"`);
    await queryRunner.query(`DROP TABLE "subscription_bills"`);
    await queryRunner.query(
      `DROP TYPE "public"."subscription_bills_status_enum"`,
    );
    await queryRunner.query(`DROP TABLE "subscriptions"`);
    await queryRunner.query(`DROP TYPE "public"."subscriptions_status_enum"`);
    await queryRunner.query(`DROP TABLE "subscription_plans"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_df4ef717018c5dc7bd3f4ab0de"`,
    );
    await queryRunner.query(`DROP TABLE "owners"`);
  }
}
