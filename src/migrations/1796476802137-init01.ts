import { MigrationInterface, QueryRunner } from "typeorm";

export class Init011796476802137 implements MigrationInterface {
    name = 'Init011796476802137'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`roles\` ADD \`rolename\` varchar(255) NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`roles\` DROP COLUMN \`rolename\``);
    }

}
