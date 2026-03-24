export type UserRole = 'admin' | 'user';

export interface PublicUser {
    id: string;
    username: string;
    name: string | null;
    email: string;
    password?: string;
    avatar_url: string | null;
    bio: string | null;
    role: UserRole;
    is_verified?: boolean;
    posts_count?: number;
    followers_count?: number;
    created_at: Date;
    updated_at: Date;
    is_following?: boolean;
    is_followed_by?: boolean;
}
