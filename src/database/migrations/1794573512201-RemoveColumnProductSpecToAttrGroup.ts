import { MigrationInterface, QueryRunner, TableColumn, TableForeignKey } from 'typeorm';

export class RemoveColumnProductSpecToAttrGroup1794573512201 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        const table = await queryRunner.getTable('product_spec_to_attribute_group');
        if (!table) {
            return;
        }
        const fk = table.foreignKeys.find((foreignKey) => foreignKey.columnNames.includes('attribute_group_id'));
        if (fk) {
            await queryRunner.dropForeignKey('product_spec_to_attribute_group', fk);
        }
        if (table.findColumnByName('attribute_group_id')) {
            await queryRunner.dropColumn('product_spec_to_attribute_group', 'attribute_group_id');
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const table = await queryRunner.getTable('product_spec_to_attribute_group');
        if (!table) {
            return;
        }
        if (!table.findColumnByName('attribute_group_id')) {
            await queryRunner.addColumn(
                'product_spec_to_attribute_group',
                new TableColumn({
                    name: 'attribute_group_id',
                    type: 'int',
                    isNullable: false,
                })
            );
        }
        const fk = table.foreignKeys.find((foreignKey) => foreignKey.columnNames.includes('attribute_group_id'));
        if (!fk) {
            await queryRunner.createForeignKey(
                'product_spec_to_attribute_group',
                new TableForeignKey({
                    name: 'fk_prd_spec_to_attr_grp_attr_grp_attribute_group_id',
                    columnNames: ['attribute_group_id'],
                    referencedColumnNames: ['id'],
                    referencedTableName: 'attribute_group',
                })
            );
        }
    }
}
