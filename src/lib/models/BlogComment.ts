import mongoose, { Schema, models } from 'mongoose';

const blogCommentSchema = new Schema({
  blog: { type: Schema.Types.ObjectId, ref: 'Blog', required: true, index: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, trim: true, lowercase: true },
  message: { type: String, required: true },
  parent: { type: Schema.Types.ObjectId, ref: 'BlogComment', default: null },
  isApproved: { type: Boolean, default: true },
}, { timestamps: true });

const BlogComment = models.BlogComment || mongoose.model('BlogComment', blogCommentSchema);
export default BlogComment;
