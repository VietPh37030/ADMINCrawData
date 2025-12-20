import { createClient, SupabaseClient } from '@supabase/supabase-js'

// Supabase configuration
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://jkztbrvdcceqibaanmed.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImprenRicnZkY2NlcWliYWFubWVkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjYxMjE3ODQsImV4cCI6MjA4MTY5Nzc4NH0.Thfk0sfJ-PT09qYv6EqfPhAVKqxSX9MNbKr3ryShH0I'

// Create client only if key is available (prevents build-time errors)
let supabase: SupabaseClient | null = null

if (supabaseAnonKey && typeof window !== 'undefined') {
    supabase = createClient(supabaseUrl, supabaseAnonKey, {
        realtime: {
            params: {
                eventsPerSecond: 10
            }
        }
    })
}

// Export a getter function that returns the client
export function getSupabase(): SupabaseClient | null {
    // Lazy initialization for client-side
    if (!supabase && supabaseAnonKey && typeof window !== 'undefined') {
        supabase = createClient(supabaseUrl, supabaseAnonKey, {
            realtime: {
                params: {
                    eventsPerSecond: 10
                }
            }
        })
    }
    return supabase
}

// Export for backward compatibility (may be null during SSR/build)
export { supabase }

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
