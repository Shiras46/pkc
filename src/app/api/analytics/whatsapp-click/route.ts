import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import SiteStat from '@/models/SiteStat';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
    try {
        await dbConnect();

        let location = 'unknown';
        let page = '';

        try {
            const rawText = await request.text();
            if (rawText) {
                const parsed = JSON.parse(rawText);
                if (typeof parsed?.location === 'string') {
                    location = parsed.location.slice(0, 100);
                }
                if (typeof parsed?.page === 'string') {
                    page = parsed.page.slice(0, 200);
                }
            }
        } catch {
            // Ignore malformed body; still record the click count
        }

        const updated = await SiteStat.findOneAndUpdate(
            { key: 'whatsapp_clicks' },
            {
                $inc: { count: 1 },
                $set: {
                    lastLocation: location,
                    lastPage: page,
                },
            },
            {
                upsert: true,
                new: true,
                setDefaultsOnInsert: true,
            }
        );

        return NextResponse.json({
            success: true,
            count: updated?.count ?? 1,
        });
    } catch (error) {
        console.error('WhatsApp click tracking error:', error);
        return NextResponse.json(
            { error: 'Failed to record WhatsApp click' },
            { status: 500 }
        );
    }
}
