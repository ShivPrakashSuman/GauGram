import mongoose, { Schema, models } from 'mongoose';

const testimonialSchema = new Schema({
  name: { type: String, required: true },
  role: String,
  content: { type: String, required: true },
  rating: { type: Number, min: 1, max: 5, default: 5 },
  avatar: { url: String, fileId: String },
  isActive: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 0 },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

const Testimonial = models.Testimonial || mongoose.model('Testimonial', testimonialSchema);
export default Testimonial;
