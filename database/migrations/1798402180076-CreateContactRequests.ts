import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateContactRequests1798402180076 implements MigrationInterface {
    name = 'CreateContactRequests1798402180076'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."contact_requests_language_enum" AS ENUM('hy', 'ru', 'en')`);
        await queryRunner.query(`CREATE TABLE "contact_requests" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "name" character varying NOT NULL, "phone" character varying NOT NULL, "email" character varying, "message" text NOT NULL, "language" "public"."contact_requests_language_enum" NOT NULL, "source_page" character varying NOT NULL, "page_url" character varying, CONSTRAINT "PK_5fc5cfa569e4e66051c6acde3b9" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "contact_requests"`);
        await queryRunner.query(`DROP TYPE "public"."contact_requests_language_enum"`);
    }

}
