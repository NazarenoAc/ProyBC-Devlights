import { model, Schema, type InferSchemaType } from 'mongoose';

export const USER_ROLES = ['ADMIN', 'CASHIER'] as const;
export type UserRole = (typeof USER_ROLES)[number];

const userSchema = new Schema(
  {
    establishmentId: { type: Schema.Types.ObjectId, ref: 'Establishment', required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    // Unique index across all establishments: login asks only for email and password.
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    // Never returned unless asked for with .select('+passwordHash') (only the login needs it).
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, required: true, enum: USER_ROLES },
    isActive: { type: Boolean, required: true, default: true },
    // Sessions started before this moment no longer work. Set when the password changes or the
    // user is deactivated, so a stolen session cannot be used again later.
    sessionsValidFrom: { type: Date, default: null },
  },
  { timestamps: true },
);

// To list the staff of one establishment.
userSchema.index({ establishmentId: 1, name: 1 });

export type User = InferSchemaType<typeof userSchema>;

export const UserModel = model('User', userSchema);
