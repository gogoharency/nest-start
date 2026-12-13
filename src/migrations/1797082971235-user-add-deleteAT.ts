import { MigrationInterface, QueryRunner } from "typeorm";

export class UserAddDeleteAT1797082971235 implements MigrationInterface {
    name = 'UserAddDeleteAT1797082971235'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`user\` ADD \`deleted_at\` datetime(6) NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`user\` DROP COLUMN \`deleted_at\``);
    }

}
