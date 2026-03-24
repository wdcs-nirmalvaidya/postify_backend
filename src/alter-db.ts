import { Sequelize } from 'sequelize';

const sequelize = new Sequelize('postgres://postify_user:123456@localhost:5432/postify_db_new', {
    dialect: 'postgres',
    logging: false,
});

async function alterTable() {
    try {
        console.log("Adding column...");
        await sequelize.query(`ALTER TABLE posts ADD COLUMN IF NOT EXISTS song VARCHAR(255);`);
        console.log("Successfully added column.");
    } catch (err) {
        console.error("Error:", err);
    } finally {
        process.exit(0);
    }
}

alterTable();
