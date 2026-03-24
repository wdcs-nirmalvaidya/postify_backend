import { PostType, CreatePostData, CategoryType } from "../types/post.types";
import { User, Category, Comment, Dislike, Like, Follow, Post } from "../models";
import { PostAttributes } from "../models/post.model";
import sequelize from "../config/database";
import { Op, Sequelize, Transaction } from "sequelize";
import { log } from "console";
import { createNotification } from "./notification.service";

export const createPostInDB = async (userId: string, data: CreatePostData): Promise<PostAttributes> => {
  let { title, content_text, image_url, category_id, location, tags, song } = data;

  if (!category_id) {
    const generalCategory = await Category.findOne({ where: { slug: "general" } });
    if (!generalCategory) throw new Error("Default 'General' category not found.");
    category_id = generalCategory.id;
  }

  const newPost = await Post.create({
    title,
    content_text,
    image_url,
    category_id,
    user_id: userId,
    location: location || null,
    tags: tags || null,
    song: song || null,
    is_published: true,
  });

  const createdPost = await Post.findByPk(newPost.id, {
    include: [
      {
        model: User,
        as: "author",
        attributes: ["id", "username", "name", "avatar_url"],
      },
    ],
    attributes: {
      include: [
        "created_at",
        [sequelize.literal("0"), "likes_count"],
        [sequelize.literal("0"), "love_count"],
        [sequelize.literal("0"), "funny_count"],
        [sequelize.literal("0"), "fire_count"],
        [sequelize.literal("0"), "wow_count"],
        [sequelize.literal("null"), "user_reaction_type"],
        [sequelize.literal("0"), "dislikes_count"],
        [sequelize.literal("0"), "comments_count"],
      ],
    },
  });

  return createdPost!.toJSON();
};

export const getPostsByUsernameFromDB = async (username: string, currentUserId?: string): Promise<PostType[]> => {
  const safeCurrentUserId = currentUserId || null;
  const posts = await Post.findAll({
    include: [{
      model: User,
      as: 'author',
      where: { username },
      attributes: ['id', 'username', 'name', 'avatar_url', 'is_private']
    }],
    attributes: {
      include: [
        'id', 'title', 'content_text', 'image_url', 'location', 'tags', 'song',
        [Sequelize.col('Post.created_at'), 'created_at'],
        [Sequelize.col('Post.updated_at'), 'updated_at'],
        [Sequelize.literal(`(SELECT COUNT(*) FROM likes WHERE "likes"."post_id" = "Post"."id" AND "likes"."type" = 'like')`), 'likes_count'],
        [Sequelize.literal(`(SELECT COUNT(*) FROM likes WHERE "likes"."post_id" = "Post"."id" AND "likes"."type" = 'love')`), 'love_count'],
        [Sequelize.literal(`(SELECT COUNT(*) FROM likes WHERE "likes"."post_id" = "Post"."id" AND "likes"."type" = 'funny')`), 'funny_count'],
        [Sequelize.literal(`(SELECT COUNT(*) FROM likes WHERE "likes"."post_id" = "Post"."id" AND "likes"."type" = 'fire')`), 'fire_count'],
        [Sequelize.literal(`(SELECT COUNT(*) FROM likes WHERE "likes"."post_id" = "Post"."id" AND "likes"."type" = 'wow')`), 'wow_count'],
        [Sequelize.literal(`(SELECT COUNT(*) FROM dislikes WHERE "dislikes"."post_id" = "Post"."id")`), 'dislikes_count'],
        [Sequelize.literal(`(SELECT COUNT(*) FROM comments WHERE "comments"."post_id" = "Post"."id")`), 'comments_count'],
        [Sequelize.literal(`EXISTS(SELECT 1 FROM likes WHERE "likes"."post_id" = "Post"."id" AND "likes"."user_id" = '${safeCurrentUserId}')`), 'user_has_liked'],
        [Sequelize.literal(`(SELECT "type" FROM likes WHERE "likes"."post_id" = "Post"."id" AND "likes"."user_id" = '${safeCurrentUserId}' LIMIT 1)`), 'user_reaction_type'],
        [Sequelize.literal(`EXISTS(SELECT 1 FROM dislikes WHERE "dislikes"."post_id" = "Post"."id" AND "dislikes"."user_id" = '${safeCurrentUserId}')`), 'user_has_disliked']
      ]
    },
    where: {
      is_published: true,
      [Op.or]: [
        { "$author.is_private$": false },
        { "$author.id$": safeCurrentUserId },
        Sequelize.literal(`EXISTS(SELECT 1 FROM follows WHERE "follows"."follower_id" = '${safeCurrentUserId}' AND "follows"."following_id" = "author"."id")`)
      ]
    },
    order: [[Sequelize.col('Post.created_at'), 'DESC']]
  });
  return posts.map(p => p.get({ plain: true }) as unknown as PostType);
};

export const getAllPostsFromDB = async (): Promise<PostType[]> => {
  const posts = await Post.findAll({
    attributes: {
      include: [
        "created_at",
        "location",
        "tags",
        "song",
        [sequelize.literal(`COUNT(CASE WHEN "likes"."type" = 'like' THEN 1 END)`), "likes_count"],
        [sequelize.literal(`COUNT(CASE WHEN "likes"."type" = 'love' THEN 1 END)`), "love_count"],
        [sequelize.literal(`COUNT(CASE WHEN "likes"."type" = 'funny' THEN 1 END)`), "funny_count"],
        [sequelize.literal(`COUNT(CASE WHEN "likes"."type" = 'fire' THEN 1 END)`), "fire_count"],
        [sequelize.literal(`COUNT(CASE WHEN "likes"."type" = 'wow' THEN 1 END)`), "wow_count"],
        [sequelize.fn("COUNT", sequelize.col("dislikes.id")), "dislikes_count"],
        [sequelize.fn("COUNT", sequelize.col("comments.id")), "comments_count"],
      ],
    },
    include: [
      { model: User, as: "author", attributes: ["id", "username", "name", "avatar_url"] },
      { model: Like, as: "likes", attributes: [] },
      { model: Dislike, as: "dislikes", attributes: [] },
      { model: Comment, as: "comments", attributes: [] },
    ],
    where: {
      is_published: true,
      "$author.is_private$": false,
    },
    group: ["Post.id", "author.id"],
    order: [["createdAt", "DESC"]],
  });

  return posts.map(post => {
    const p = post.toJSON() as any;
    return {
      ...p,
      likes_count: parseInt(p.likes_count, 10),
      love_count: parseInt(p.love_count || "0", 10),
      funny_count: parseInt(p.funny_count || "0", 10),
      fire_count: parseInt(p.fire_count || "0", 10),
      wow_count: parseInt(p.wow_count || "0", 10),
      dislikes_count: parseInt(p.dislikes_count, 10),
      comments_count: parseInt(p.comments_count, 10),
    } as PostType;
  });
};

export const getFeedFromDB = async (userId: string): Promise<PostType[]> => {
  const posts = await Post.findAll({
    attributes: {
      include: [
        "created_at",
        "location",
        "tags",
        "song",
        [sequelize.literal(`COUNT(CASE WHEN "likes"."type" = 'like' THEN 1 END)`), "likes_count"],
        [sequelize.literal(`COUNT(CASE WHEN "likes"."type" = 'love' THEN 1 END)`), "love_count"],
        [sequelize.literal(`COUNT(CASE WHEN "likes"."type" = 'funny' THEN 1 END)`), "funny_count"],
        [sequelize.literal(`COUNT(CASE WHEN "likes"."type" = 'fire' THEN 1 END)`), "fire_count"],
        [sequelize.literal(`COUNT(CASE WHEN "likes"."type" = 'wow' THEN 1 END)`), "wow_count"],
        [sequelize.fn("COUNT", sequelize.col("dislikes.id")), "dislikes_count"],
        [sequelize.fn("COUNT", sequelize.col("comments.id")), "comments_count"],
        [
          sequelize.literal(
            `EXISTS(SELECT 1 FROM likes WHERE likes.post_id = "Post".id AND likes.user_id = '${userId}')`
          ),
          "user_has_liked",
        ],
        [
          sequelize.literal(
            `(SELECT "type" FROM likes AS user_likes WHERE user_likes.post_id = "Post".id AND user_likes.user_id = '${userId}' LIMIT 1)`
          ),
          "user_reaction_type",
        ],
        [
          sequelize.literal(
            `EXISTS(SELECT 1 FROM dislikes WHERE dislikes.post_id = "Post".id AND dislikes.user_id = '${userId}')`
          ),
          "user_has_disliked",
        ],
      ],
    },
    include: [
      { model: User, as: "author", attributes: ["id", "username", "name", "avatar_url", "is_private"] },
      { model: Like, as: "likes", attributes: [] },
      { model: Dislike, as: "dislikes", attributes: [] },
      { model: Comment, as: "comments", attributes: [] },
    ],
    where: {
      is_published: true,
      [Op.or]: [
        { "$author.is_private$": false },
        { user_id: userId },
        {
          [Op.and]: [
            { "$author.is_private$": true },
            sequelize.literal(
              `EXISTS(SELECT 1 FROM follows WHERE follows.follower_id = '${userId}' AND follows.following_id = author.id)`
            ),
          ],
        },
      ],
    },
    group: ["Post.id", "author.id"],
    order: [["createdAt", "DESC"]],
  });

  return posts.map(post => {
    const p = post.toJSON() as any;
    return {
      ...p,
      likes_count: parseInt(p.likes_count, 10),
      love_count: parseInt(p.love_count || "0", 10),
      funny_count: parseInt(p.funny_count || "0", 10),
      fire_count: parseInt(p.fire_count || "0", 10),
      wow_count: parseInt(p.wow_count || "0", 10),
      dislikes_count: parseInt(p.dislikes_count, 10),
      comments_count: parseInt(p.comments_count, 10),
    } as PostType;
  });
};

export const updatePostInDB = async (
  postId: string,
  userId: string,
  data: Partial<CreatePostData>
): Promise<PostType> => {
  const post = await Post.findByPk(postId);

  if (!post) throw new Error("Post not found.");
  if (post.user_id !== userId) throw new Error("You are not authorized to update this post.");

  const updatedPost = await post.update(data);
  return updatedPost.toJSON() as unknown as PostType;
};

export const deletePostInDB = async (postId: string, userId: string): Promise<void> => {
  const post = await Post.findByPk(postId);

  if (!post) throw new Error("Post not found.");
  if (post.user_id !== userId) throw new Error("You are not authorized to delete this post.");

  // Delete all associated records first to satisfy foreign key constraints
  await Comment.destroy({ where: { post_id: postId } });
  await Like.destroy({ where: { post_id: postId } });
  await Dislike.destroy({ where: { post_id: postId } });

  await post.destroy();
};

export const likePostInDB = async (userId: string, postId: string, type: string = 'like'): Promise<void> => {
  await sequelize.transaction(async (t: Transaction) => {
    await Dislike.destroy({ where: { user_id: userId, post_id: postId }, transaction: t });

    const existingReaction = await Like.findOne({ where: { user_id: userId, post_id: postId }, transaction: t });

    if (existingReaction) {
      if (existingReaction.type === type) {
        // Toggle off if they click the same reaction again
        await existingReaction.destroy({ transaction: t });
      } else {
        // Change reaction type
        await existingReaction.update({ type }, { transaction: t });
      }
    } else {
      // Create new reaction
      await Like.create({ user_id: userId, post_id: postId, type }, { transaction: t });
    }
  });
  const post = await Post.findByPk(postId, { attributes: ['user_id'] })
  if (post && post.user_id !== userId) {
    await createNotification(post.user_id, userId, 'like', postId) // keep 'like' string for notifications for simplicity
  }
  console.log(`Post ${postId} reacted with ${type} by user ${userId}`);

};

export const unlikePostInDB = async (userId: string, postId: string): Promise<void> => {
  await sequelize.transaction(async (t: Transaction) => {
    await Like.destroy({ where: { user_id: userId, post_id: postId }, transaction: t });
  });
};

export const dislikePostInDB = async (userId: string, postId: string): Promise<void> => {
  await sequelize.transaction(async (t: Transaction) => {
    await Like.destroy({ where: { user_id: userId, post_id: postId }, transaction: t });
    await Dislike.findOrCreate({ where: { user_id: userId, post_id: postId }, transaction: t });
  });
  const post = await Post.findByPk(postId, { attributes: ['user_id'] })
  if (post) {
    await createNotification(post.user_id, userId, 'dislike', postId)
  }
  console.log(`Post ${postId} disliked by user ${userId}`);

};

export const undislikePostInDB = async (userId: string, postId: string): Promise<void> => {
  await sequelize.transaction(async (t: Transaction) => {
    await Dislike.destroy({ where: { user_id: userId, post_id: postId }, transaction: t });
  });
};

export const getCategoriesFromDB = async (): Promise<CategoryType[]> => {
  const categories = await Category.findAll({
    order: [["name", "ASC"]],
  });
  return categories.map((category) => category.toJSON());
};
