import { Sequelize, DataTypes } from 'sequelize';

const sequelize = new Sequelize(process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/postify', {
    dialect: 'postgres',
    logging: false,
});

async function checkPosts() {
    const [results] = await sequelize.query('SELECT id, title, content_text, song FROM posts ORDER BY created_at DESC LIMIT 5;');
    console.log(JSON.stringify(results, null, 2));
    process.exit(0);
}

checkPosts();
