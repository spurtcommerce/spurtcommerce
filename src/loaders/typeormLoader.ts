/*
 * spurtcommerce API
 * version 1.0.0
 * Copyright (c) 2021 piccosoft ltd
 * Author piccosoft ltd <support@piccosoft.com>
 * Licensed under the MIT license.
 */

import { MicroframeworkLoader, MicroframeworkSettings } from 'microframework-w3tec';
import * as entities from '../common/entities-index';
import * as migrations from '../common/migrations-index';
import { env } from '../env';
import { DataSource, DataSourceOptions } from 'typeorm';
import { Container } from 'typedi';
import { getAddonEntities, getAddonMigrations, initializeAddons } from '../registry/addonRegistry';
// Singleton map to hold DataSource instances by connection name
const dataSourceInstances: Map<string, DataSource> = new Map();

const CONNECTION_NAME = 'default';

export const typeormLoader: MicroframeworkLoader = async (settings: MicroframeworkSettings | undefined) => {
    try {
        // vendor db config
        const dbConfig: DataSourceOptions = {
            type: env.db.type as any,
            host: env.db.host,
            port: env.db.port,
            username: env.db.username,
            password: env.db.password,
            database: env.db.database,
            synchronize: env.db.synchronize,
            logging: true,
            logger: 'advanced-console',
            entities: [
                ...(Object.values(entities)?.filter(e => typeof e === 'function') || []),
                ...getAddonEntities(),
            ],
            migrations: [
                ...Object.values(migrations),
                ...getAddonMigrations(),
            ],
        };

        const dataSource = new DataSource(dbConfig);
        await dataSource.initialize();
        dataSourceInstances.set(CONNECTION_NAME, dataSource);
        Container.set(DataSource, dataSource);
        Container.set('connection', dataSource);
        Container.set('default', dataSource);
        (global as any).__SPURTCOMMERCE_DATA_SOURCE__ = dataSource;
        (global as any).defaultDataSource = dataSource;

        // Dynamically initialize any installed SpurtCommerce add-ons (Coupon, Order, etc.)
        await initializeAddons(dataSource);

        if (env.app.type === 'cloud') {
            // admin db config
            const adminDbConfig: DataSourceOptions = {
                type: env.adminDb.type as any,
                host: env.adminDb.host,
                port: env.adminDb.port,
                username: env.adminDb.username,
                password: env.adminDb.password,
                database: env.adminDb.database,
                synchronize: env.adminDb.synchronize,
                logging: false,
                logger: 'advanced-console',
                entities: Object.values(entities)?.filter(e => typeof e === 'function'),
            };
            const adminDataSource = new DataSource(adminDbConfig);
            await adminDataSource.initialize();
            dataSourceInstances.set('saas-admin', adminDataSource);
        }

        await dataSource.runMigrations();

        if (settings) {
            settings.setData('connection', dataSourceInstances.get(CONNECTION_NAME));
            settings.onShutdown(() => {
                dataSourceInstances.forEach(async (datasource) => {
                    await datasource.destroy();
                    console.log('Database connection closed');
                });
            });
        }

    } catch (error) {
        console.error('Error during database initialization:', error);
        throw new Error('Database initialization failed');
    }
};

export const getDataSource = (name: string = CONNECTION_NAME): DataSource => {
    const dataSource = dataSourceInstances.get(name);
    if (!dataSource) {
        throw new Error(`DataSource not initialized for connection name: ${name}. Ensure the typeormLoader has been called.`);
    }
    return dataSource;
};
