import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import dbConnect from '@/lib/mongodb';
import SiteStat from '@/models/SiteStat';
import { verifySessionToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

async function checkAuth() {
    const sessionCookie = (await cookies()).get('admin_session')?.value;
    const session = await verifySessionToken(sessionCookie);
    return !!session;
}

export async function GET() {
    if (!(await checkAuth())) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        await dbConnect();
        const whatsappStat = await SiteStat.findOne({ key: 'whatsapp_clicks' }).lean();

        return NextResponse.json(
            {
                whatsappClicks: typeof whatsappStat?.count === 'number' ? whatsappStat.count : 0,
                lastClickedAt: whatsappStat?.updatedAt || null,
            },
            {
                headers: {
                    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
                },
            }
        );
    } catch (error) {
        console.error('Admin GET stats error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch dashboard statistics' },
            { status: 500 }
        );
    }
}
