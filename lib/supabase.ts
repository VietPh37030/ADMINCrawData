import { createClient } from '@supabase/supabase-js'

// Supabase configuration
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://pivmjqnyvbephnditrvq.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    realtime: {
        params: {
            eventsPerSecond: 10
        }
    }
})

// Types for database tables
export type Story = {
    id: string
    slug: string
    title: string
    author: string | null
    description: string | null
    cover_url: string | null
    genres: string[]
    status: string
    total_chapters: number
    source_url: string | null
    created_at: string
    updated_at: string
}

export type Chapter = {
    id: string
    story_id: string
    chapter_number: number
    title: string
    content: string
    source_url: string | null
    created_at: string
}

export type CrawlTask = {
    id: string
    story_url: string
    status: 'processing' | 'completed' | 'failed'
    progress: number
    message: string | null
    novel_id: string | null
    total_chapters: number
    error: string | null
    created_at: string
}

export type CrawlStat = {
    id: string
    date: string
    stories_crawled: number
    chapters_crawled: number
    content_fetched: number
    errors: number
    created_at: string
}

export type Genre = {
    id: string
    name: string
    slug: string
    story_count: number
    created_at: string
}
