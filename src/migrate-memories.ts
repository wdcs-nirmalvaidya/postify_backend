import sequelize from './config/database';
import { DataTypes } from 'sequelize';

async function runMigration() {
    try {
        await sequelize.authenticate();
        console.log('Connected to database.');

        const queryInterface = sequelize.getQueryInterface();

        console.log('Adding location column...');
        try {
            await queryInterface.addColumn('posts', 'location', {
                type: DataTypes.STRING,
                allowNull: true,
            });
            console.log('Location column added.');
        } catch (e: any) {
            if (e.message.includes('already exists')) {
                console.log('Location column already exists.');
            } else {
                throw e;
            }
        }

        console.log('Adding tags column...');
        try {
            await queryInterface.addColumn('posts', 'tags', {
                type: DataTypes.JSON,
                allowNull: true,
                defaultValue: []
            });
            console.log('Tags column added.');
        } catch (e: any) {
            if (e.message.includes('already exists')) {
                console.log('Tags column already exists.');
            } else {
                throw e;
            }
        }

        console.log('Migration completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
}

runMigration();
