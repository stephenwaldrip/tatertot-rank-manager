const express = require("express");
const User = require("../models/User");
const { signToken } = require("../middleware/auth");

const router = express.Router();

// POST /auth/register
router.post("/register", async (req, res) => {
  const { email, password, displayName } = req.body;
  if (!email || !password) return res.status(400).json({ error: "Email and password required" });

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) return res.status(409).json({ error: "Email already registered" });

  const user = new User({ email, displayName });
  await user.setPassword(password);
  await user.save();

  res.status(201).json({ token: signToken(user._id), user: user.toPublic() });
});

// POST /auth/login
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: (email || "").toLowerCase() });
  if (!user || !(await user.checkPassword(password))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  res.json({ token: signToken(user._id), user: user.toPublic() });
});

module.exports = router;
