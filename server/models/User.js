const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    displayName: { type: String, trim: true },
  },
  { timestamps: true }
);

// Hash a plaintext password before saving when it's been set via `password`.
userSchema.methods.setPassword = async function (plain) {
  this.passwordHash = await bcrypt.hash(plain, 10);
};

userSchema.methods.checkPassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

// Never leak the hash to the client.
userSchema.methods.toPublic = function () {
  return { id: this._id, email: this.email, displayName: this.displayName || this.email };
};

module.exports = mongoose.model("User", userSchema);
