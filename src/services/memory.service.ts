// src/services/memory.service.ts
import { PostType } from "../types/post.types";
import { getPostsByUsernameFromDB } from "./post.service";
import sequelize from "../config/database";

export interface Memory {
    id: string;
    title: string;
    date_range: string;
    posts: PostType[];
}

export const generateMemoriesForUser = async (userId: string, username: string, currentUserId: string): Promise<Memory[]> => {
    // 1. Fetch all posts for the user chronologically
    const allPosts = await getPostsByUsernameFromDB(username, currentUserId);

    const memories: Memory[] = [];
    const groupedPosts = new Set<string>(); // Keep track of posts already in a memory

    // Sort posts oldest to newest for chronological grouping
    const sortedPosts = [...allPosts].reverse();

    // 2. Group by Date + Location Proximity
    for (let i = 0; i < sortedPosts.length; i++) {
        const currentPost = sortedPosts[i];
        if (groupedPosts.has(currentPost.id)) continue;

        // Try to form a location-based memory
        if (currentPost.location) {
            const memoryGroup = [currentPost];
            groupedPosts.add(currentPost.id);

            // Look ahead for posts in the same location within a reasonable timeframe (e.g., 14 days)
            for (let j = i + 1; j < sortedPosts.length; j++) {
                const nextPost = sortedPosts[j];
                if (groupedPosts.has(nextPost.id)) continue;

                if (nextPost.location === currentPost.location) {
                    const timeDiff = new Date(nextPost.created_at).getTime() - new Date(currentPost.created_at).getTime();
                    const daysDiff = timeDiff / (1000 * 3600 * 24);

                    if (daysDiff <= 14) {
                        memoryGroup.push(nextPost);
                        groupedPosts.add(nextPost.id);
                    }
                }
            }

            // If we found at least 2 posts for this location, it's a memory!
            if (memoryGroup.length >= 2) {
                memories.push(createMemoryObject(`${currentPost.location} Trip`, memoryGroup));
            } else if (memoryGroup.length === 1) {
                // Not enough posts to make a location memory, release it back for tag grouping
                groupedPosts.delete(currentPost.id);
            }
        }
    }

    // 3. Group remaining by Tags (e.g. #birthday, #fitness)
    const tagMap = new Map<string, PostType[]>();

    for (const post of sortedPosts) {
        if (groupedPosts.has(post.id)) continue;

        if (post.tags && post.tags.length > 0) {
            for (const tag of post.tags) {
                const normalizedTag = tag.toLowerCase().trim();
                if (!tagMap.has(normalizedTag)) {
                    tagMap.set(normalizedTag, []);
                }
                tagMap.get(normalizedTag)!.push(post);
            }
        }
    }

    // Process the tag map to create memories (min 2 posts)
    for (const [tag, posts] of tagMap.entries()) {
        const ungroupedPosts = posts.filter(p => !groupedPosts.has(p.id));
        if (ungroupedPosts.length >= 2) {
            memories.push(createMemoryObject(capitalizeFirstLetter(tag), ungroupedPosts));
            ungroupedPosts.forEach(p => groupedPosts.add(p.id));
        }
    }

    // 4. Group any other chronological burst of activity? 
    // For now, MVP just uses location and tags as the user requested.

    // 5. Sort memories newest first
    return memories.reverse();
};

function createMemoryObject(title: string, posts: PostType[]): Memory {
    // Sort posts in the memory chronologically
    const sorted = posts.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    const startDate = new Date(sorted[0].created_at);
    const endDate = new Date(sorted[sorted.length - 1].created_at);

    let dateRange = formatDate(startDate);
    if (startDate.toDateString() !== endDate.toDateString()) {
        // If same month and year, just show "Month Year"
        if (startDate.getMonth() === endDate.getMonth() && startDate.getFullYear() === endDate.getFullYear()) {
            dateRange = `${startDate.toLocaleString('default', { month: 'long' })} ${startDate.getFullYear()}`;
        } else {
            dateRange = `${formatDate(startDate)} - ${formatDate(endDate)}`;
        }
    }

    return {
        id: `mem-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        title,
        date_range: dateRange,
        posts: sorted.reverse() // Display newest first inside the memory
    };
}

function formatDate(date: Date): string {
    return `${date.toLocaleString('default', { month: 'long' })} ${date.getFullYear()}`;
}

function capitalizeFirstLetter(string: string) {
    return string.charAt(0).toUpperCase() + string.slice(1);
}
