import { cache } from "react";
import { unstable_cache } from "next/cache";
import { serveUncachedFallback } from "@/lib/cms/keep-last-good";
import {
  fiveStarReviews,
  googleReviewsMeta,
  isFiveStarReview,
  sortReviewsNewestFirst,
  type GoogleReview,
  type GoogleReviewsMeta,
} from "./reviews";

const REVIEWS_REVALIDATE_SECONDS = 60 * 60 * 24;
const PLACES_TIMEOUT_MS = 5000;
const PLACES_FIELD_MASK =
  "id,rating,userRatingCount,googleMapsUri,reviews.rating,reviews.text,reviews.originalText,reviews.authorAttribution,reviews.relativePublishTimeDescription,reviews.publishTime";

export type GoogleReviewsPayload = {
  reviews: GoogleReview[];
  meta: GoogleReviewsMeta;
};

type PlacesReview = {
  rating?: number;
  relativePublishTimeDescription?: string;
  publishTime?: string;
  text?: { text?: string };
  originalText?: { text?: string };
  authorAttribution?: { displayName?: string };
};

type LegacyPlaceReview = {
  rating?: number;
  text?: string;
  author_name?: string;
  relative_time_description?: string;
  time?: number;
};

type LegacyDetailsResponse = {
  status?: string;
  error_message?: string;
  result?: { reviews?: LegacyPlaceReview[] };
};

type PlacesDetailsResponse = {
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  reviews?: PlacesReview[];
  error?: { message?: string; status?: string };
};

function uniqueFiveStarReviews(reviews: GoogleReview[]): GoogleReview[] {
  const seen = new Set<string>();
  const unique: GoogleReview[] = [];
  for (const review of reviews) {
    if (!isFiveStarReview(review)) continue;
    const key = `${review.name.trim().toLowerCase()}|${review.quote.trim().toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(review);
  }
  return sortReviewsNewestFirst(unique);
}

function fallbackPayload(): GoogleReviewsPayload {
  const reviews = uniqueFiveStarReviews(fiveStarReviews);
  return {
    reviews,
    meta: { ...googleReviewsMeta, fiveStarCount: reviews.length },
  };
}

function mapPlaceReview(review: PlacesReview): GoogleReview | null {
  const quote = (review.text?.text ?? review.originalText?.text ?? "").trim();
  const name = review.authorAttribution?.displayName?.trim() ?? "";
  const rating = review.rating ?? 0;

  // Exact 5 only. Drop 4, 4.5, empty text, and nameless authors here.
  if (rating !== 5 || !quote || !name) return null;

  return {
    quote,
    name,
    rating: 5,
    relativeTime: review.relativePublishTimeDescription,
    publishedAt: review.publishTime,
  };
}

function mapLegacyReview(review: LegacyPlaceReview): GoogleReview | null {
  const quote = (review.text ?? "").trim();
  const name = review.author_name?.trim() ?? "";
  const rating = review.rating ?? 0;
  if (rating !== 5 || !quote || !name) return null;

  return {
    quote,
    name,
    rating: 5,
    relativeTime: review.relative_time_description,
    publishedAt:
      typeof review.time === "number"
        ? new Date(review.time * 1000).toISOString()
        : undefined,
  };
}

function placesCredentials(): { apiKey: string; placeId: string } {
  const apiKey =
    process.env.GOOGLE_PLACES_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    "";
  const placeId =
    process.env.GOOGLE_PLACE_ID?.trim() || googleReviewsMeta.placeId;
  if (!apiKey || placeId.startsWith("REPLACE_")) {
    throw new Error("Google Places credentials are not configured");
  }
  return { apiKey, placeId };
}

async function fetchNewestLegacyReviews(
  apiKey: string,
  placeId: string,
): Promise<GoogleReview[]> {
  const response = await fetch(
    `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(placeId)}&fields=reviews&reviews_sort=newest&key=${encodeURIComponent(apiKey)}`,
    {
      signal: AbortSignal.timeout(PLACES_TIMEOUT_MS),
      next: {
        revalidate: REVIEWS_REVALIDATE_SECONDS,
        tags: ["google-reviews"],
      },
    },
  );
  const data = (await response.json()) as LegacyDetailsResponse;
  if (!response.ok || data.status !== "OK") {
    throw new Error(
      data.error_message ?? data.status ?? "Google Places legacy reviews request failed",
    );
  }
  return (data.result?.reviews ?? [])
    .map(mapLegacyReview)
    .filter((review): review is GoogleReview => review !== null);
}

/**
 * Live Places payload only. Throws on any failure so fallback reviews and
 * counts are never written into the data cache.
 */
async function fetchLiveGoogleReviews(): Promise<GoogleReviewsPayload> {
  const { apiKey, placeId } = placesCredentials();

  const response = await fetch(
    `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
    {
      headers: {
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": PLACES_FIELD_MASK,
      },
      signal: AbortSignal.timeout(PLACES_TIMEOUT_MS),
      next: {
        revalidate: REVIEWS_REVALIDATE_SECONDS,
        tags: ["google-reviews"],
      },
    },
  );

  const data = (await response.json()) as PlacesDetailsResponse;

  if (!response.ok || data.error) {
    throw new Error(
      data.error?.message ?? response.statusText ?? "Google Places request failed",
    );
  }

  if (typeof data.userRatingCount !== "number") {
    throw new Error("Google Places response did not include a review count");
  }

  const newestReviews = await fetchNewestLegacyReviews(apiKey, placeId);
  const liveReviews = (data.reviews ?? [])
    .map(mapPlaceReview)
    .filter((review): review is GoogleReview => review !== null);
  const reviews = uniqueFiveStarReviews([
    ...newestReviews,
    ...liveReviews,
    ...fiveStarReviews,
  ]);

  if (reviews.length === 0) {
    throw new Error("Google Places response did not include usable reviews");
  }

  return {
    reviews,
    meta: {
      rating: data.rating ?? googleReviewsMeta.rating,
      reviewCount: data.userRatingCount,
      fiveStarCount: reviews.length,
      placeId,
      reviewsUrl: data.googleMapsUri ?? googleReviewsMeta.reviewsUrl,
    },
  };
}

const cachedLiveGoogleReviews = unstable_cache(
  fetchLiveGoogleReviews,
  ["google-reviews-live"],
  {
    revalidate: REVIEWS_REVALIDATE_SECONDS,
    tags: ["google-reviews"],
  },
);

/**
 * Places API (New), then 5-star reviews with text only.
 * Google returns at most 5 most-relevant reviews. Filter that set.
 * A failed Places read is not cached: the page falls back for this request only.
 */
export const getDisplayedGoogleReviews = cache(
  async (): Promise<GoogleReviewsPayload> => {
    try {
      return await cachedLiveGoogleReviews();
    } catch (error) {
      console.error("Google Places reviews fetch error:", error);
      return serveUncachedFallback(fallbackPayload());
    }
  },
);
