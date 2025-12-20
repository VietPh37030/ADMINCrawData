"use client";

import { useEffect, useState, useCallback } from 'react';
import { getSupabase, Story, Chapter, CrawlStat, Genre } from '@/lib/supabase';
import { RealtimeChannel } from '@supabase/supabase-js';

interface UseRealtimeDataReturn {
    stories: Story[];
    chapters: Map<string, Chapter[]>;
    crawlStats: CrawlStat[];
    genres: Genre[];
    isConnected: boolean;
    totalStories: number;
    totalChapters: number;
    fetchChaptersForStory: (storyId: string) => Promise<Chapter[]>;
}

export function useRealtimeData(): UseRealtimeDataReturn {
    const [stories, setStories] = useState<Story[]>([]);
    const [chapters, setChapters] = useState<Map<string, Chapter[]>>(new Map());
    const [crawlStats, setCrawlStats] = useState<CrawlStat[]>([]);
    const [genres, setGenres] = useState<Genre[]>([]);
    const [isConnected, setIsConnected] = useState(false);
    const [totalStories, setTotalStories] = useState(0);
    const [totalChapters, setTotalChapters] = useState(0);

    // Fetch initial data
    const fetchInitialData = useCallback(async () => {
        const supabase = getSupabase();
        if (!supabase) {
            console.log('Supabase not initialized, skipping fetch');
            return;
        }

        try {
            // Fetch stories
            const { data: storiesData, count: storiesCount } = await supabase
                .from('stories')
                .select('*', { count: 'exact' })
                .order('updated_at', { ascending: false })
                .limit(100);

            if (storiesData) {
                setStories(storiesData);
                setTotalStories(storiesCount || storiesData.length);
            }

            // Fetch total chapters count
            const { count: chaptersCount } = await supabase
                .from('chapters')
                .select('*', { count: 'exact', head: true });

            setTotalChapters(chaptersCount || 0);

            // Fetch crawl stats (last 7 days)
            const { data: statsData } = await supabase
                .from('crawl_stats')
                .select('*')
                .order('date', { ascending: false })
                .limit(7);

            if (statsData) {
                setCrawlStats(statsData);
            }

            // Fetch genres
            const { data: genresData } = await supabase
                .from('genres')
                .select('*')
                .order('story_count', { ascending: false });

            if (genresData) {
                setGenres(genresData);
            }

            setIsConnected(true);
        } catch (error) {
            console.error('Error fetching initial data:', error);
            setIsConnected(false);
        }
    }, []);

    // Fetch chapters for a specific story
    const fetchChaptersForStory = useCallback(async (storyId: string): Promise<Chapter[]> => {
        const supabase = getSupabase();
        if (!supabase) return [];

        try {
            const { data } = await supabase
                .from('chapters')
                .select('*')
                .eq('story_id', storyId)
                .order('chapter_number', { ascending: true });

            if (data) {
                setChapters(prev => new Map(prev).set(storyId, data));
                return data;
            }
            return [];
        } catch (error) {
            console.error('Error fetching chapters:', error);
            return [];
        }
    }, []);

    // Set up realtime subscriptions
    useEffect(() => {
        const supabase = getSupabase();
        if (!supabase) {
            console.log('Supabase not available, realtime disabled');
            return;
        }

        fetchInitialData();

        let storiesChannel: RealtimeChannel;
        let chaptersChannel: RealtimeChannel;
        let statsChannel: RealtimeChannel;

        const setupRealtimeSubscriptions = () => {
            // Subscribe to stories changes
            storiesChannel = supabase
                .channel('stories-changes')
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'stories' },
                    (payload) => {
                        console.log('📚 Story change:', payload.eventType);

                        if (payload.eventType === 'INSERT') {
                            setStories(prev => [payload.new as Story, ...prev]);
                            setTotalStories(prev => prev + 1);
                        } else if (payload.eventType === 'UPDATE') {
                            setStories(prev =>
                                prev.map(s => s.id === payload.new.id ? payload.new as Story : s)
                            );
                        } else if (payload.eventType === 'DELETE') {
                            setStories(prev => prev.filter(s => s.id !== payload.old.id));
                            setTotalStories(prev => prev - 1);
                        }
                    }
                )
                .subscribe((status) => {
                    console.log('Stories subscription:', status);
                    setIsConnected(status === 'SUBSCRIBED');
                });

            // Subscribe to chapters changes (for count updates)
            chaptersChannel = supabase
                .channel('chapters-changes')
                .on(
                    'postgres_changes',
                    { event: 'INSERT', schema: 'public', table: 'chapters' },
                    (payload) => {
                        console.log('📄 New chapter:', payload.new.title);
                        setTotalChapters(prev => prev + 1);

                        // Update cached chapters if we have them for this story
                        const newChapter = payload.new as Chapter;
                        setChapters(prev => {
                            const storyChapters = prev.get(newChapter.story_id);
                            if (storyChapters) {
                                const updated = new Map(prev);
                                updated.set(newChapter.story_id, [...storyChapters, newChapter]);
                                return updated;
                            }
                            return prev;
                        });
                    }
                )
                .subscribe();

            // Subscribe to crawl stats changes
            statsChannel = supabase
                .channel('stats-changes')
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'crawl_stats' },
                    (payload) => {
                        console.log('📊 Stats update');
                        if (payload.eventType === 'INSERT') {
                            setCrawlStats(prev => [payload.new as CrawlStat, ...prev.slice(0, 6)]);
                        } else if (payload.eventType === 'UPDATE') {
                            setCrawlStats(prev =>
                                prev.map(s => s.id === payload.new.id ? payload.new as CrawlStat : s)
                            );
                        }
                    }
                )
                .subscribe();
        };

        setupRealtimeSubscriptions();

        // Cleanup
        return () => {
            if (storiesChannel) supabase.removeChannel(storiesChannel);
            if (chaptersChannel) supabase.removeChannel(chaptersChannel);
            if (statsChannel) supabase.removeChannel(statsChannel);
        };
    }, [fetchInitialData]);

    return {
        stories,
        chapters,
        crawlStats,
        genres,
        isConnected,
        totalStories,
        totalChapters,
        fetchChaptersForStory,
    };
}
