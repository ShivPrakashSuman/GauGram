import mongoose, { Schema, models } from 'mongoose';

const siteStatSchema = new Schema(
  {
    key: { type: String, default: 'global', unique: true },
    views: { type: Number, default: 0 },
    likes: { type: Number, default: 0 }
  },
  { timestamps: true }
);

const SiteStat = models.SiteStat || mongoose.model('SiteStat', siteStatSchema);
export default SiteStat;
