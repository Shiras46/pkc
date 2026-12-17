import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { GoogleReview, GoogleReviewMeta } from "@/models/GoogleReview";

export const dynamic = 'force-dynamic';

const PLACE_ID = "ChIJGVe_upjvpzsRYayTga1YA54";
const DEFAULT_MAPS_URI =
  "https://www.google.com/maps/place/Pride+Kitchen+Caterers+%26+Events/@10.5276,76.2144,17z";

interface NormalizedReview {
  authorName: string;
  authorPhoto: string;
  authorUri: string;
  relativeTime: string;
  rating: number;
  text: string;
  publishTime: string;
}

const FALLBACK_REVIEWS: NormalizedReview[] = [
  {
    authorName: "Dr. Rahul Varma",
    authorPhoto: "",
    authorUri: DEFAULT_MAPS_URI,
    relativeTime: "1 month ago",
    rating: 5,
    text: "Exceptional service and authentic Kerala cuisine. The team took care of all arrangements seamlessly. Best event management and catering team in Kerala.",
    publishTime: "2026-10-06T10:00:00Z",
  },
  {
    authorName: "Anjali Ramesh",
    authorPhoto: "",
    authorUri: DEFAULT_MAPS_URI,
    relativeTime: "2 months ago",
    rating: 5,
    text: "Pride Kitchen Caterers organized our wedding reception catering and decor in Thrissur. Every single dish was praised by our guests. Highly recommended for any grand celebration!",
    publishTime: "2026-09-06T10:00:00Z",
  },
  {
    authorName: "Eric",
    authorPhoto: "",
    authorUri: DEFAULT_MAPS_URI,
    relativeTime: "3 months ago",
    rating: 5,
    text: "We had ordered catering for our marriage function, and the entire experience was excellent. The food was extremely tasty, well-prepared, and appreciated by all our guests. The team was very professional and dealt with us in a friendly and supportive...",
    publishTime: "2026-08-06T10:00:00Z",
  },
  {
    authorName: "Hanson J.",
    authorPhoto: "",
    authorUri: DEFAULT_MAPS_URI,
    relativeTime: "3 months ago",
    rating: 5,
    text: "PKC Caterers handled the catering for my daughter’s baptism, and they were truly exceptional. The food was delicious and remained piping hot until the very end of the event. The staff provided excellent service with warm smiles throughout, while the...",
    publishTime: "2026-08-01T10:00:00Z",
  },
];

function parseRelativeTimeToDays(relativeTime: string): number {
  if (!relativeTime) return 9999;
  const lower = relativeTime.toLowerCase().trim();
  if (lower.includes("just now") || lower.includes("today") || lower.includes("recently")) return 0;
  if (lower.includes("yesterday")) return 1;

  const match = lower.match(/(\d+)\s*(minute|hour|day|week|month|year)/);
  if (match) {
    const count = parseInt(match[1], 10);
    const unit = match[2];
    if (unit.startsWith("minute") || unit.startsWith("hour")) return 0.5;
    if (unit.startsWith("day")) return count;
    if (unit.startsWith("week")) return count * 7;
    if (unit.startsWith("month")) return count * 30;
    if (unit.startsWith("year")) return count * 365;
  }

  if (lower.includes("a day ago")) return 1;
  if (lower.includes("a week ago")) return 7;
  if (lower.includes("a month ago")) return 30;
  if (lower.includes("a year ago")) return 365;

  return 9999;
}

function sortLatestFirst(reviews: NormalizedReview[]): NormalizedReview[] {
  return [...reviews].sort((a, b) => {
    const timeA = a.publishTime ? new Date(a.publishTime).getTime() : 0;
    const timeB = b.publishTime ? new Date(b.publishTime).getTime() : 0;
    if (timeA && timeB && timeA !== timeB) {
      return timeB - timeA;
    }
    return parseRelativeTimeToDays(a.relativeTime) - parseRelativeTimeToDays(b.relativeTime);
  });
}

function mergeReviews(primary: NormalizedReview[], secondary: NormalizedReview[]): NormalizedReview[] {
  const seen = new Set<string>();
  const combined: NormalizedReview[] = [];

  for (const rev of [...primary, ...secondary]) {
    const key = rev.authorName.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    combined.push(rev);
  }

  return sortLatestFirst(combined);
}

export async function GET() {
  let dbMetaRating: number | null = null;
  let dbMetaCount: number | null = null;
  let dbReviews: NormalizedReview[] = [];

  // 1. Read saved reviews & total count from MongoDB
  try {
    await dbConnect();
    const [metaDoc, reviewDocs] = await Promise.all([
      GoogleReviewMeta.findOne({ key: "default" }).lean(),
      GoogleReview.find({ isActive: { $ne: false } })
        .sort({ publishTime: -1, createdAt: -1 })
        .lean(),
    ]);

    if (metaDoc) {
      if (typeof metaDoc.rating === "number") dbMetaRating = metaDoc.rating;
      if (typeof metaDoc.reviewCount === "number") dbMetaCount = metaDoc.reviewCount;
    }

    if (Array.isArray(reviewDocs) && reviewDocs.length > 0) {
      dbReviews = reviewDocs.map((r: Record<string, unknown>) => ({
        authorName: String(r.authorName || "Google User"),
        authorPhoto: String(r.authorPhoto || ""),
        authorUri: String(r.authorUri || DEFAULT_MAPS_URI),
        relativeTime: String(r.relativeTime || "Recently"),
        rating: typeof r.rating === "number" ? r.rating : 5,
        text: String(r.text || ""),
        publishTime: String(r.publishTime || ""),
      }));
    }
  } catch (dbErr) {
    console.warn("MongoDB GoogleReview read fallback:", dbErr);
  }

  // 2. Attempt live sync from Google Places API (New, then Legacy with newest sort)
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  let googleApiError = "";

  if (apiKey) {
    try {
      const response = await fetch(
        `https://places.googleapis.com/v1/places/${PLACE_ID}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": apiKey,
            "X-Goog-FieldMask":
              "id,displayName,rating,userRatingCount,googleMapsUri,reviewSummary,reviews",
          },
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (response.ok && Array.isArray(data.reviews) && data.reviews.length > 0) {
        const googleReviews: NormalizedReview[] = data.reviews.map((r: Record<string, any>) => ({
          authorName: r.authorAttribution?.displayName ?? "Google User",
          authorPhoto: r.authorAttribution?.photoUri ?? "",
          authorUri: r.authorAttribution?.uri ?? data.googleMapsUri ?? DEFAULT_MAPS_URI,
          relativeTime: r.relativePublishTimeDescription ?? "",
          rating: r.rating ?? 5,
          text: r.text?.text ?? r.originalText?.text ?? "",
          publishTime: r.publishTime ?? "",
        }));

        const merged = mergeReviews(dbReviews, googleReviews);
        const liveCount =
          typeof data.userRatingCount === "number"
            ? data.userRatingCount
            : dbMetaCount ?? 451;

        return NextResponse.json(
          {
            id: data.id,
            businessName:
              data.displayName?.text ?? "Pride Kitchen Caterers & Events",
            rating: data.rating ?? dbMetaRating ?? 4.9,
            reviewCount: dbMetaCount !== null ? Math.max(liveCount, dbMetaCount) : liveCount,
            googleMapsUri: data.googleMapsUri ?? DEFAULT_MAPS_URI,
            reviewSummary: data.reviewSummary?.text?.text ?? "",
            reviewSummaryDisclosure:
              data.reviewSummary?.disclosureText?.text ?? "",
            reviewsUri: data.reviewSummary?.reviewsUri ?? "",
            reviews: merged,
            source: "google_live",
          },
          {
            headers: {
              "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
            },
          }
        );
      } else if (!response.ok) {
        googleApiError = data?.error?.message || `HTTP ${response.status}`;
      }
    } catch (error) {
      googleApiError = error instanceof Error ? error.message : "Fetch error";
    }

    // Legacy Places Details fallback (supports reviews_sort=newest if enabled)
    try {
      const legacyRes = await fetch(
        `https://maps.googleapis.com/maps/api/place/details/json?place_id=${PLACE_ID}&fields=name,rating,user_ratings_total,url,reviews&reviews_sort=newest&key=${apiKey}`,
        { cache: "no-store" }
      );
      const legacyData = await legacyRes.json();

      if (legacyData?.status === "OK" && Array.isArray(legacyData.result?.reviews)) {
        const googleReviews: NormalizedReview[] = legacyData.result.reviews.map(
          (r: Record<string, any>) => ({
            authorName: r.author_name ?? "Google User",
            authorPhoto: r.profile_photo_url ?? "",
            authorUri: r.author_url ?? legacyData.result.url ?? DEFAULT_MAPS_URI,
            relativeTime: r.relative_time_description ?? "",
            rating: r.rating ?? 5,
            text: r.text ?? "",
            publishTime: r.time ? new Date(r.time * 1000).toISOString() : "",
          })
        );

        const merged = mergeReviews(dbReviews, googleReviews);
        const liveCount =
          typeof legacyData.result.user_ratings_total === "number"
            ? legacyData.result.user_ratings_total
            : dbMetaCount ?? 451;

        return NextResponse.json(
          {
            businessName:
              legacyData.result.name ?? "Pride Kitchen Caterers & Events",
            rating: legacyData.result.rating ?? dbMetaRating ?? 4.9,
            reviewCount: dbMetaCount !== null ? Math.max(liveCount, dbMetaCount) : liveCount,
            googleMapsUri: legacyData.result.url ?? DEFAULT_MAPS_URI,
            reviews: merged,
            source: "google_live",
          },
          {
            headers: {
              "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
            },
          }
        );
      }
    } catch {
      // Ignore legacy fallback error
    }
  }

  // 3. Return Admin-managed MongoDB reviews + fallback reviews, sorted latest first
  const finalReviews = mergeReviews(dbReviews, FALLBACK_REVIEWS);

  return NextResponse.json(
    {
      businessName: "Pride Kitchen Caterers & Events",
      rating: dbMetaRating ?? 4.9,
      reviewCount: dbMetaCount ?? 451,
      googleMapsUri: DEFAULT_MAPS_URI,
      reviews: finalReviews,
      source: dbReviews.length > 0 || dbMetaCount !== null ? "admin_db" : "fallback",
      googleApiError: googleApiError || undefined,
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      },
    }
  );
}
