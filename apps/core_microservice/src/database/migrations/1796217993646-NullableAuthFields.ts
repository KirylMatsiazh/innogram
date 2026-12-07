import { type MigrationInterface, type QueryRunner } from "typeorm";

export class NullableAuthFields1796217993646 implements MigrationInterface {
    name = 'NullableAuthFields1796217993646'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "auth"."accounts" ALTER COLUMN "password_hash" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "main"."profiles" ALTER COLUMN "birthday" DROP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "main"."profiles" ALTER COLUMN "birthday" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "auth"."accounts" ALTER COLUMN "password_hash" SET NOT NULL`);
    }

}
