import { MigrationInterface, QueryRunner } from "typeorm";

export class AddFavoriteIndexes1797885471886 implements MigrationInterface {
    name = 'AddFavoriteIndexes1797885471886'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE INDEX "IDX_favorites_propertyId" ON "favorites"  ("propertyId") `);
        await queryRunner.query(`CREATE INDEX "IDX_favorites_user_tag_savedAt_id" ON "favorites"  ("userId", "tag", "savedAt", "id") `);
        await queryRunner.query(`CREATE INDEX "IDX_favorites_user_savedAt_id" ON "favorites"  ("userId", "savedAt", "id") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_favorites_user_savedAt_id"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_favorites_user_tag_savedAt_id"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_favorites_propertyId"`);
    }

}
