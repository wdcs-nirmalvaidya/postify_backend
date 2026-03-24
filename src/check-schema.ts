import { Sequelize } from 'sequelize';

const sequelize = new Sequelize('postgres://postify_user:123456@localhost:5432/postify_db_new', {
    dialect: 'postgres',
    logging: false,
});

async function checkSchema() {
    try {
        const [results] = await sequelize.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'posts' AND column_name = 'song';
    `);
        console.log("Database 'song' column check:", results);

        const [posts] = await sequelize.query(`SELECT id, title, content_text, song FROM posts ORDER BY created_at DESC LIMIT 5;`);
        console.log("Recent posts:", posts);
    } catch (err) {
        console.error("Error:", err);
    } finally {
        process.exit(0);
    }
}

checkSchema();
