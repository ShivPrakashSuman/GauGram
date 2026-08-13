import mongoose, { Schema, models } from 'mongoose';

const blogSchema = new Schema({
  title: { type: String, required: true },
  slug: { type: String, unique: true },
  excerpt: String,
  content: String,
  coverImage: { url: String, fileId: String },
  author: { type: Schema.Types.ObjectId, ref: 'User' },
  tags: [String],
  isPublished: { type: Boolean, default: false },
  publishedAt: Date,
  seo: { metaTitle: String, metaDescription: String, keywords: [String] },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

const Blog = models.Blog || mongoose.model('Blog', blogSchema);
export default Blog;
