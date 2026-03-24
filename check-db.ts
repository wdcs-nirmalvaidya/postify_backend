import sequelize from './src/config/database';
import { Post } from './src/models/index';

async function checkPosts() {
    try {
        await sequelize.authenticate();
        const posts = await Post.findAll({
            order: [['created_at', 'DESC']],
            limit: 5,
            attributes: ['id', 'title', 'location', 'tags']
        });
        console.log(JSON.stringify(posts, null, 2));
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

checkPosts();
