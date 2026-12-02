/**
 * Kalıcı geocode önbelleği: yer adı (küçük harf) → koordinat.
 * Bulunamayan yerler de (found: false) saklanır ki tekrar sorgulanmasın.
 * k: key, f: found, la/ln: lat/lng, b: bbox, t: kind
 */
import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    k: { type: String, required: true, unique: true },
    f: { type: Boolean, required: true },
    la: Number,
    ln: Number,
    b: [Number],
    t: String,
  },
  { _id: true, id: false, minimize: true, strict: true, versionKey: false }
);

const GeocodeCache = mongoose.models?.GeocodeCache || mongoose.model('GeocodeCache', schema);

export default GeocodeCache;
