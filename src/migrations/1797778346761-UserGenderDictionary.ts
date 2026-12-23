import type { MigrationInterface, QueryRunner } from "typeorm";

export class UserGenderDictionary1797778346761 implements MigrationInterface {
    name = 'UserGenderDictionary1797778346761'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`dict_type\` (\`id\` int NOT NULL AUTO_INCREMENT, \`code\` varchar(64) NOT NULL, \`name\` varchar(64) NOT NULL, UNIQUE INDEX \`IDX_f6be8ac6002aa6726440ace44c\` (\`code\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`dict_data\` (\`id\` int NOT NULL AUTO_INCREMENT, \`label\` varchar(128) NOT NULL, \`value\` varchar(64) NOT NULL, \`sort\` int NOT NULL DEFAULT '0', \`dict_type_id\` int NOT NULL, UNIQUE INDEX \`IDX_d85fd462eff11edb1e09b96fa5\` (\`dict_type_id\`, \`value\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`dict_data\` ADD CONSTRAINT \`FK_e80da9f4eb4766410d78598af2a\` FOREIGN KEY (\`dict_type_id\`) REFERENCES \`dict_type\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`INSERT INTO dict_type (code, name) VALUES ('user_gender', '性别')`);
        await queryRunner.query(`INSERT INTO dict_data (dict_type_id, label, value, sort) VALUES
            (LAST_INSERT_ID(), '男', '1', 1),
            (LAST_INSERT_ID(), '女', '2', 2),
            (LAST_INSERT_ID(), '未知', '0', 3)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`dict_data\` DROP FOREIGN KEY \`FK_e80da9f4eb4766410d78598af2a\``);
        await queryRunner.query(`DROP INDEX \`IDX_d85fd462eff11edb1e09b96fa5\` ON \`dict_data\``);
        await queryRunner.query(`DROP TABLE \`dict_data\``);
        await queryRunner.query(`DROP INDEX \`IDX_f6be8ac6002aa6726440ace44c\` ON \`dict_type\``);
        await queryRunner.query(`DROP TABLE \`dict_type\``);
    }

}
