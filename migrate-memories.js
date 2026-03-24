"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = __importDefault(require("./src/config/database"));
const sequelize_1 = require("sequelize");
async function runMigration() {
    try {
        await database_1.default.authenticate();
        console.log('Connected to database.');
        const queryInterface = database_1.default.getQueryInterface();
        console.log('Adding location column...');
        try {
            await queryInterface.addColumn('posts', 'location', {
                type: sequelize_1.DataTypes.STRING,
                allowNull: true,
            });
            console.log('Location column added.');
        }
        catch (e) {
            if (e.message.includes('already exists')) {
                console.log('Location column already exists.');
            }
            else {
                throw e;
            }
        }
        console.log('Adding tags column...');
        try {
            await queryInterface.addColumn('posts', 'tags', {
                type: sequelize_1.DataTypes.JSON,
                allowNull: true,
                defaultValue: []
            });
            console.log('Tags column added.');
        }
        catch (e) {
            if (e.message.includes('already exists')) {
                console.log('Tags column already exists.');
            }
            else {
                throw e;
            }
        }
        console.log('Migration completed successfully!');
        process.exit(0);
    }
    catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
}
runMigration();
