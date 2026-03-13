import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPaymentProofFile1773383075776 implements MigrationInterface {
    name = 'AddPaymentProofFile1773383075776'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "payments" ADD "proof_file" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "payments" DROP COLUMN "proof_file"`);
    }

}
