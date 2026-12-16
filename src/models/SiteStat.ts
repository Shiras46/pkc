import { Schema, model, models } from 'mongoose';

const SiteStatSchema = new Schema(
    {
        key: {
            type: String,
            required: true,
            unique: true,
            index: true,
        },
        count: {
            type: Number,
            default: 0,
        },
        lastLocation: {
            type: String,
            default: '',
        },
        lastPage: {
            type: String,
            default: '',
        },
    },
    {
        timestamps: true,
    }
);

if (models && (models as Record<string, unknown>).SiteStat) {
    delete (models as Record<string, unknown>).SiteStat;
}

const SiteStat = models.SiteStat || model('SiteStat', SiteStatSchema);

export default SiteStat;
