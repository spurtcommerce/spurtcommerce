import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateProductVirtualTable1794573512202 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        const tableExists = await queryRunner.hasTable('product_virtual');
        if (!tableExists) {
            await queryRunner.createTable(
                new Table({
                    name: 'product_virtual',
                    columns: [
                        {
                            name: 'id',
                            type: 'int',
                            isPrimary: true,
                            isGenerated: true,
                            generationStrategy: 'increment',
                        },
                        {
                            name: 'product_id',
                            type: 'int',
                            isNullable: false,
                        },
                        {
                            name: 'sku_id',
                            type: 'int',
                            isNullable: true,
                        },
                        {
                            name: 'file_name',
                            type: 'varchar',
                            length: '255',
                            isNullable: false,
                        },
                        {
                            name: 'file_path',
                            type: 'varchar',
                            length: '255',
                            isNullable: false,
                        },
                        {
                            name: 'is_active',
                            type: 'int',
                            isNullable: true,
                            default: 1,
                        },
                        {
                            name: 'is_delete',
                            type: 'int',
                            isNullable: true,
                            default: 0,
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
        await queryRunner.dropTable('product_virtual', true);
    }
}
