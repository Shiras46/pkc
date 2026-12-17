import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import dbConnect from '@/lib/mongodb';
import { GoogleReview, GoogleReviewMeta } from '@/models/GoogleReview';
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
        const [meta, reviews] = await Promise.all([
            GoogleReviewMeta.findOne({ key: 'default' }).lean(),
            GoogleReview.find({}).sort({ publishTime: -1, createdAt: -1 }).lean(),
        ]);

        const formattedReviews = reviews.map((item: Record<string, unknown>) => ({
            ...item,
            id: item._id ? String(item._id) : String(item.id || ''),
        }));

        return NextResponse.json(
            {
                rating: typeof meta?.rating === 'number' ? meta.rating : 4.9,
                reviewCount: typeof meta?.reviewCount === 'number' ? meta.reviewCount : 478,
                reviews: formattedReviews,
            },
            {
                headers: {
                    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
                },
            }
        );
    } catch (error) {
        console.error('Admin GET google reviews error:', error);
        return NextResponse.json({ error: 'Failed to load reviews' }, { status: 500 });
    }
}

export async function POST(request: Request) {
    if (!(await checkAuth())) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        await dbConnect();
        const body = await request.json();
        const {
            authorName,
            rating,
            relativeTime,
            publishTime,
            text,
            authorUri,
            incrementTotalCount,
        } = body;

        if (!authorName?.trim() || !text?.trim()) {
            return NextResponse.json(
                { error: 'Reviewer name and review text are required.' },
                { status: 400 }
            );
        }

        const numericRating = Math.min(5, Math.max(1, Number(rating) || 5));
        const isoPublishTime = publishTime
            ? new Date(publishTime).toISOString()
            : new Date().toISOString();

        const created = await GoogleReview.create({
            authorName: authorName.trim(),
            rating: numericRating,
            relativeTime: relativeTime?.trim() || 'Recently',
            text: text.trim(),
            publishTime: isoPublishTime,
            authorUri:
                authorUri?.trim() ||
                'https://www.google.com/maps/place/Pride+Kitchen+Caterers+%26+Events/@10.5276,76.2144,17z',
            isActive: true,
        });

        let updatedMeta = await GoogleReviewMeta.findOne({ key: 'default' });
        if (incrementTotalCount) {
            updatedMeta = await GoogleReviewMeta.findOneAndUpdate(
                { key: 'default' },
                {
                    $inc: { reviewCount: 1 },
                    $setOnInsert: { rating: 4.9 },
                },
                { upsert: true, new: true }
            );
            // If upsert started from default 0, ensure baseline isn't 1 when prior fallback was 478
            if (updatedMeta && updatedMeta.reviewCount === 1) {
                updatedMeta.reviewCount = 479;
                await updatedMeta.save();
            }
        }

        return NextResponse.json({
            success: true,
            review: {
                ...created.toJSON(),
                id: created._id.toString(),
            },
            reviewCount: updatedMeta?.reviewCount ?? 478,
        });
    } catch (error) {
        console.error('Admin POST google review error:', error);
        return NextResponse.json({ error: 'Failed to add review' }, { status: 500 });
    }
}

export async function PUT(request: Request) {
    if (!(await checkAuth())) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        await dbConnect();
        const body = await request.json();

        // Update overall summary (total reviewCount & rating)
        if (body.type === 'meta') {
            const parsedCount = Number(body.reviewCount);
            const parsedRating = Number(body.rating);

            if (Number.isNaN(parsedCount) || parsedCount < 0) {
                return NextResponse.json({ error: 'Invalid total review count' }, { status: 400 });
            }
            if (Number.isNaN(parsedRating) || parsedRating < 1 || parsedRating > 5) {
                return NextResponse.json({ error: 'Rating must be between 1 and 5' }, { status: 400 });
            }

            const meta = await GoogleReviewMeta.findOneAndUpdate(
                { key: 'default' },
                {
                    $set: {
                        reviewCount: Math.round(parsedCount),
                        rating: Math.round(parsedRating * 10) / 10,
                    },
                },
                { upsert: true, new: true }
            );

            return NextResponse.json({
                success: true,
                reviewCount: meta.reviewCount,
                rating: meta.rating,
            });
        }

        // Otherwise update an existing review
        const { id, authorName, rating, relativeTime, publishTime, text, isActive } = body;
        if (!id) {
            return NextResponse.json({ error: 'Missing review id' }, { status: 400 });
        }

        const updateFields: Record<string, unknown> = {};
        if (typeof authorName === 'string' && authorName.trim()) updateFields.authorName = authorName.trim();
        if (typeof text === 'string' && text.trim()) updateFields.text = text.trim();
        if (typeof relativeTime === 'string') updateFields.relativeTime = relativeTime.trim() || 'Recently';
        if (typeof rating !== 'undefined') updateFields.rating = Math.min(5, Math.max(1, Number(rating) || 5));
        if (typeof publishTime === 'string' && publishTime) updateFields.publishTime = new Date(publishTime).toISOString();
        if (typeof isActive === 'boolean') updateFields.isActive = isActive;

        const updated = await GoogleReview.findByIdAndUpdate(id, updateFields, { new: true });
        if (!updated) {
            return NextResponse.json({ error: 'Review not found' }, { status: 404 });
        }

        return NextResponse.json({
            success: true,
            review: {
                ...updated.toJSON(),
                id: updated._id.toString(),
            },
        });
    } catch (error) {
        console.error('Admin PUT google review error:', error);
        return NextResponse.json({ error: 'Failed to update review' }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    if (!(await checkAuth())) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        await dbConnect();
        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'Missing review id' }, { status: 400 });
        }

        await GoogleReview.findByIdAndDelete(id);
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Admin DELETE google review error:', error);
        return NextResponse.json({ error: 'Failed to delete review' }, { status: 500 });
    }
}
