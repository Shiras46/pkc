import { Schema, model, models } from 'mongoose';

const GoogleReviewSchema = new Schema(
    {
        authorName: {
            type: String,
            required: true,
            trim: true,
        },
        authorPhoto: {
            type: String,
            default: '',
            trim: true,
        },
        authorUri: {
            type: String,
            default: 'https://www.google.com/maps/place/Pride+Kitchen+Caterers+%26+Events/@10.5276,76.2144,17z',
            trim: true,
        },
        relativeTime: {
            type: String,
            default: 'Recently',
            trim: true,
        },
        rating: {
            type: Number,
            default: 5,
            min: 1,
            max: 5,
        },
        text: {
            type: String,
            required: true,
            trim: true,
        },
        publishTime: {
            type: String,
            default: () => new Date().toISOString(),
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true }
);

const GoogleReviewMetaSchema = new Schema(
    {
        key: {
            type: String,
            required: true,
            unique: true,
            default: 'default',
        },
        rating: {
            type: Number,
            default: 4.9,
            min: 1,
            max: 5,
        },
        reviewCount: {
            type: Number,
            default: 451,
            min: 0,
        },
    },
    { timestamps: true }
);

if (models && (models as Record<string, unknown>).GoogleReview) {
    delete (models as Record<string, unknown>).GoogleReview;
}
if (models && (models as Record<string, unknown>).GoogleReviewMeta) {
    delete (models as Record<string, unknown>).GoogleReviewMeta;
}

export const GoogleReview = models.GoogleReview || model('GoogleReview', GoogleReviewSchema);
export const GoogleReviewMeta = models.GoogleReviewMeta || model('GoogleReviewMeta', GoogleReviewMetaSchema);
