import { PublicUser } from './user.types';

export interface PostType {
  id: string;
  title: string;
  content_text: string | null;
  image_url: string | null;
  location?: string | null;
  tags?: string[] | null;
  song?: string | null;
  created_at: string;
  updated_at: string;
  author: {
    id: string;
    username: string;
    name: string;
    avatar_url: string | null;
  };
  likes_count: number;
  dislikes_count: number;
  comments_count: number;
  user_has_liked?: boolean;
  user_has_disliked?: boolean;
}

export interface CreatePostData {
  title: string;
  content_text?: string;
  image_url?: string;
  category_id?: string;
  location?: string;
  tags?: string[];
  song?: string;
}

export interface CategoryType {
  id: string;
  name: string;
}