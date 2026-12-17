
/* =========================================================
   AFRICAN COLLECTION SERVER
   Express + MongoDB + Passport (Google only)
   ========================================================= */

require('dotenv').config({ path: require('path').join(__dirname, '.env') });

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const session = require('express-session');
const MongoStore = require('connect-mongo').MongoStore;
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const crypto = require('crypto');

const User = require('./models/User');
const authRoutes = require('./routes/authRoutes');
const customerRoutes = require('./routes/customerRoutes');
const productRoutes = require('./routes/productRoutes');
const mpesaRoutes = require('./routes/mpesaRoutes');
const adminRoutes = require('./routes/adminRoutes');
const aiRoutes = require('./routes/aiRoutes');

const app = express();

/* ── Environment ── */
const PORT = process.env.PORT || 5000;
const normalizeUrl = (url) => url.replace(/\/+$/, '');
const FRONTEND_URL = normalizeUrl(process.env.FRONTEND_URL || 'http://localhost:5173');
const RENDER_EXTERNAL_URL = process.env.RENDER_EXTERNAL_URL;
const BACKEND_URL = normalizeUrl(
  RENDER_EXTERNAL_URL || process.env.BACKEND_URL || `http://localhost:${PORT}`
);
const GOOGLE_CALLBACK_URL = normalizeUrl(
  process.env.NODE_ENV === 'production' && RENDER_EXTERNAL_URL
    ? `${BACKEND_URL}/auth/google/callback`
    : process.env.GOOGLE_CALLBACK_URL || `${BACKEND_URL}/auth/google/callback`
);
const SECURE_COOKIES = process.env.NODE_ENV === 'production' || BACKEND_URL.startsWith('https://');

if (process.env.NODE_ENV === 'production') {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret === 'supersecretkey' || secret.length < 32) {
    console.error('[FATAL] JWT_SECRET must be set to a strong, unique value (>= 32 chars) in production.');
    process.exit(1);
  }
}

app.set('trust proxy', 1);

/* ── Middleware ── */

/* ── CORS CONFIGURATION ── */
const allowedOrigins = [
  FRONTEND_URL,
  'http://localhost:5173',
  'http://localhost:5174',
];

app.use(cors({
  origin: function (origin, callback) {

    // Allow requests without an Origin header
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(
      new Error(`CORS blocked origin: ${origin}`)
    );
  },
  credentials: true,
}));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

/* ── Session ── */
app.use(session({
  secret: process.env.SESSION_SECRET || 'a_secure_random_string_change_this',
  store: MongoStore.create({
    mongoUrl: process.env.MONGO_URI,
    collectionName: 'sessions',
    ttl: 7 * 24 * 60 * 60,
  }),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: SECURE_COOKIES,
    sameSite: SECURE_COOKIES ? 'none' : 'lax',
    maxAge: 1000 * 60 * 60 * 24 * 7,
  },
}));

/* ── Passport ── */
app.use(passport.initialize());
app.use(passport.session());

/* =========================================================
   GOOGLE OAUTH — the only social provider
   ========================================================= */

passport.use(new GoogleStrategy(
  {
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: GOOGLE_CALLBACK_URL,
    state: true,
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      const email = profile.emails?.[0]?.value?.toLowerCase()?.trim();

      // 1) Existing Google account
      let existing = await User.findOne({ googleId: profile.id });

      if (existing) return done(null, existing);

      // 2) Email exists as a password account → link the Google ID
      if (email) {
        existing = await User.findOne({ email });

        if (existing) {
          existing.googleId = profile.id;

          if (!existing.avatar && profile.photos?.[0]?.value) {
            existing.avatar = profile.photos[0].value;
          }

          await existing.save().catch((e) =>
            console.warn('Google link save:', e.message)
          );

          return done(null, existing);
        }
      }

      // 3) Brand new account → always CUSTOMER
      const newUser = await User.create({
        googleId: profile.id,
        email: email || '',
        name: profile.displayName || email?.split('@')[0] || 'User',
        avatar: profile.photos?.[0]?.value || '',
        role: 'customer',
        vendorStatus: 'none',
        isVerified: true,
      });

      return done(null, newUser);

    } catch (error) {
      console.error('Google Authentication Error:', error);
      return done(error, null);
    }
  }
));

/* ── Passport serialization ── */
passport.serializeUser((user, done) => done(null, user.id));

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);

    if (!user) return done(null, false);

    done(null, user);

  } catch (error) {
    done(error, null);
  }
});

/* ── Auth + Product routes ── */
app.use('/api/auth', authRoutes);
app.use('/api/customer', customerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', productRoutes);
app.use('/api/mpesa', mpesaRoutes);
app.use('/api/ai', aiRoutes);

/* =========================================================
   GOOGLE ROUTES
   ========================================================= */

app.get('/auth/google', passport.authenticate('google', {
  scope: ['profile', 'email'],
  prompt: 'select_account',
}));

const completeGoogleSignIn = async (req, res, next) => {
  try {
    const user = req.user;
    const code = crypto.randomBytes(32).toString('hex');
    user.oauthCodeHash = crypto.createHash('sha256').update(code).digest('hex');
    user.oauthCodeExpiresAt = Date.now() + 60 * 1000;
    await user.save();

    res.set('Cache-Control', 'no-store');
    res.redirect(`${FRONTEND_URL}/oauth/callback#code=${code}`);
  } catch (error) {
    next(error);
  }
};

app.get(
  '/auth/google/callback',
  passport.authenticate('google', {
    failureRedirect: `${FRONTEND_URL}/login?error=google`,
  }),
  completeGoogleSignIn
);

/* ── Session-based current user ── */
app.get('/auth/me', (req, res) => {

  if (!req.isAuthenticated()) {
    return res.status(401).json({
      authenticated: false,
      user: null,
    });
  }

  const user = req.user;

  return res.json({
    authenticated: true,
    user: {
      id: user._id,
      email: user.email || '',
      name: user.name || user.email?.split('@')[0] || 'User',
      role: user.role,
      avatar: user.avatar || '',
      storeName: user.storeName || '',
      vendorStatus: user.vendorStatus || 'none',
      isVerified: Boolean(user.isVerified),
    },
  });
});

/* ── Logout ── */
app.get('/auth/logout', (req, res) => {

  req.logout((logoutError) => {

    if (logoutError) {
      console.error('Logout Error:', logoutError);
    }

    req.session.destroy((sessionError) => {

      if (sessionError) {
        console.error('Session Destroy Error:', sessionError);
      }

      res.clearCookie('token');
      res.clearCookie('connect.sid');

      return res.redirect(`${FRONTEND_URL}/login`);
    });
  });
});

/* ── Database ── */
const connectDB = async () => {
  try {

    const conn = await mongoose.connect(process.env.MONGO_URI);

    console.log(
      `[Database] MongoDB Connected on host: ${conn.connection.host}`
    );

  } catch (error) {

    console.error(`[Database] Connection Error: ${error.message}`);

    process.exit(1);
  }
};

connectDB();

/* ── Health + 404 + error handler ── */
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'African Collection API is running.',
    status: 'online',
  });
});

app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
  });
});

app.use((err, req, res, next) => {

  console.error(err.stack);

  res.status(500).json({
    error: 'Server Error',
    message: process.env.NODE_ENV === 'development'
      ? err.message
      : 'Something went wrong',
  });
});

/* ── Server ── */
app.listen(PORT, () => {

  console.log(`[Server] African Collection API on port ${PORT}`);
  console.log(`[Server] Frontend:      ${FRONTEND_URL}`);
  console.log(`[Server] Google callback: ${GOOGLE_CALLBACK_URL}`);

});
