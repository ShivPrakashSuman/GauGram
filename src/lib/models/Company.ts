import mongoose, { Schema, models } from 'mongoose';

const companySchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    trim: true,
    lowercase: true
  },
  phone: {
    type: String,
    required: true,
    unique: true
  },
  address: {
    type: String
  },
  gst: {
    type: String
  },
  logo: {
    type: String
  },
  signature: {
    type: String
  },
  logoFileId: {
    type: String
  },
  signatureFileId: {
    type: String
  }
}, { timestamps: true });

const Company = models.Company || mongoose.model("Company", companySchema);
export default Company;
