const { User, Follow, Post } = require('./src/models');
const { Sequelize, Op } = require('sequelize');

async function test() {
    const userId = 'dca5494d-2e63-448a-b86e-b3f8a44d8892'; // Just a random UUID or existing one
    try {
        const suggestions = await User.findAll({
            where: {
                id: {
                    [Op.ne]: userId,
                    [Op.notIn]: Sequelize.literal(`(SELECT following_id FROM follows WHERE follower_id = '${userId}')`)
                }
            },
            attributes: [
                'id', 'username', 'name', 'avatar_url', 'bio', 'is_verified',
                [Sequelize.col('created_at'), 'created_at'],
                [Sequelize.col('updated_at'), 'updated_at'],
                [Sequelize.literal(`(SELECT COUNT(*) FROM posts WHERE "posts"."user_id" = "User"."id" AND "posts"."is_published" = true)`), 'posts_count'],
                [Sequelize.literal(`(SELECT COUNT(*) FROM follows WHERE "follows"."following_id" = "User"."id")`), 'followers_count'],
            ],
            limit: 5
        });
        console.log('Success:', suggestions.length);
    } catch (error) {
        console.error('Error:', error.message);
        if (error.original) console.error('Original:', error.original.message);
    } finally {
        process.exit();
    }
}

test();
