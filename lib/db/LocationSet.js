/**
 * Bir filmin koordinatları çözülmüş çekim yerleri (sonuç önbelleği).
 * _id: IMDb kimliği, l: [{ n: ad, s: sahne, la, ln, k: tür }], u: güncelleme
 */
import mongoose from 'mongoose';

const place = new mongoose.Schema(
  { n: String, s: String, la: Number, ln: Number, k: String },
  { _id: false }
);

const schema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    l: [place],
    u: { type: Date, default: Date.now },
  },
  { id: false, minimize: true, strict: true, versionKey: false }
);

export default mongoose.models?.LocationSet || mongoose.model('LocationSet', schema);
