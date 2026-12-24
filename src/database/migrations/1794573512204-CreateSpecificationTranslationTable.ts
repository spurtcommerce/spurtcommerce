import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateSpecificationTranslationTable1794573512204 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        const tableExists = await queryRunner.hasTable('specification_translation');
        if (!tableExists) {
            await queryRunner.createTable(
                new Table({
                    name: 'specification_translation',
                    columns: [
                        {
                            name: 'id',
                            type: 'int',
                            isPrimary: true,
                            isGenerated: true,
                            generationStrategy: 'increment',
                        },
                        {
                            name: 'specification_id',
                            type: 'int',
                            isNullable: false,
                        },
                        {
                            name: 'language_id',
                            type: 'int',
                            isNullable: false,
                        },
                        {
                            name: 'name',
                            type: 'varchar',
                            length: '255',
                            isNullable: false,
                        },
                        {
                            name: 'created_by',
                            type: 'int',
                            isNullable: true,
                        },
                        {
                            name: 'created_date',
                            type: 'datetime',
                            isNullable: true,
                            default: 'CURRENT_TIMESTAMP',
                        },
                        {
                            name: 'modified_by',
                            type: 'int',
                            isNullable: true,
                        },
                        {
                            name: 'modified_date',
                            type: 'datetime',
                            isNullable: true,
                        },
                    ],
                })
            );
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable('specification_translation', true);
    }
}
