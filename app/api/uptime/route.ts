import { NextResponse } from 'next/server';

export async function POST() {
    const API_KEY = "u3227950-260d38b9758b25ece7647e9f";

    try {
        const res = await fetch('https://api.uptimerobot.com/v2/getMonitors', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: `api_key=${API_KEY}&format=json&response_times=1&uptime=1`,
            cache: 'no-store'
        });

        const data = await res.json();
        return NextResponse.json(data);
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch uptime' }, { status: 500 });
    }
}
