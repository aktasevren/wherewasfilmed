/**
 * Film bilgisi önbelleği (sayfa başlığı, afiş, popüler liste ve sitemap için).
 * _id: IMDb kimliği (tt...), q: Wikidata kimliği (Q...), u: son güncelleme
 */
import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    q: { type: String, index: true, sparse: true },
    t: { type: String, required: true },
    y: Number,
    d: String,
    wp: String,
    p: String,
    b: String,
    r: Number,
    g: [String],
    dir: String,
    lc: Number,
    v: Number,
    u: { type: Date, default: Date.now },
  },
  { id: false, minimize: true, strict: true, versionKey: false }
);

export default mongoose.models?.Movie || mongoose.model('Movie', schema);
