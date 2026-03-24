import { User } from './src/models';
import { Sequelize, Op } from 'sequelize';

async function test() {
    const userId = 'dca5494d-2e63-448a-b86e-b3f8a44d8892';
    try {
        const suggestions = await User.findAll({
            logging: console.log,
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
            limit: 1
        });
        console.log('Success');
    } catch (error: any) {
        console.error('Error:', error.message);
        if (error.original) console.error('Original Error:', error.original.message);
    } finally {
        process.exit();
    }
}

test();
