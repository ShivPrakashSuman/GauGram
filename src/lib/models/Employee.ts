import mongoose, { Schema, models } from 'mongoose';

const employeeSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  employeeCode: { type: String, unique: true, sparse: true },
  department: { type: String, enum: ['dairy', 'bakery', 'delivery', 'admin', 'sales'], default: 'dairy' },
  designation: String,
  salary: Number,
  joinDate: Date,
  avatar: { url: String, fileId: String },
  isTeamMember: { type: Boolean, default: false, index: true },
  teamSortOrder: { type: Number, default: 0 },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  tenantId: { type: Schema.Types.ObjectId, ref: 'User', index: true, default: null },
}, { timestamps: true });

const Employee = models.Employee || mongoose.model('Employee', employeeSchema);
export default Employee;
