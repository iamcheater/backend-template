import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateExampleContent1798402176928 implements MigrationInterface {
    name = 'CreateExampleContent1798402176928'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "example_content" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "title" jsonb NOT NULL, "description" jsonb, "position" integer NOT NULL DEFAULT '0', "is_active" boolean NOT NULL DEFAULT true, "image_id" integer, CONSTRAINT "REL_8d0a501e7e0890d71349d42d6d" UNIQUE ("image_id"), CONSTRAINT "PK_8ad036dec0ede4ce50356eb2298" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "example_content" ADD CONSTRAINT "FK_8d0a501e7e0890d71349d42d6d2" FOREIGN KEY ("image_id") REFERENCES "media_assets"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "example_content" DROP CONSTRAINT "FK_8d0a501e7e0890d71349d42d6d2"`);
        await queryRunner.query(`DROP TABLE "example_content"`);
    }

}
