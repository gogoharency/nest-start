import type { MigrationInterface, QueryRunner } from 'typeorm';

export class NullableUserCredentials1797790334290 implements MigrationInterface {
  name = 'NullableUserCredentials1797790334290';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`user\`
        MODIFY password varchar(255) NULL,
        MODIFY email varchar(255) NULL,
        MODIFY phone varchar(255) NULL
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    const missing = await queryRunner.query(`
      SELECT 1 FROM \`user\`
      WHERE password IS NULL OR email IS NULL OR phone IS NULL LIMIT 1
    `);
    if (missing.length) {
      throw new Error('仍有用户缺少密码、邮箱或手机号，请先处理空值再回滚');
    }
    await queryRunner.query(`
      ALTER TABLE \`user\`
        MODIFY password varchar(255) NOT NULL,
        MODIFY email varchar(255) NOT NULL,
        MODIFY phone varchar(255) NOT NULL
    `);
  }
}
