/* ============================================================
   ASARTUN STORE — Kebbi Business Directory
   Phase 1: Complete Supabase SQL Setup
   Paste ALL of this into Supabase SQL Editor (one by one if needed)
   ============================================================ */

/* ============================================================
   1. TABLES
   A table is like an Excel sheet — rows of data with columns.
   ============================================================ */

-- Table: profiles
-- Stores user info linked to Supabase authentication.
-- Every person who logs in (owner, agent, admin) has a row here.
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'owner' CHECK (role IN ('owner', 'agent', 'admin')),
  bio TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table: cities
-- Every town/city in Kebbi State. Has both Hausa and English names.
CREATE TABLE IF NOT EXISTS cities (
  id SERIAL PRIMARY KEY,
  name_ha TEXT NOT NULL,  -- Hausa name
  name_en TEXT NOT NULL,  -- English name
  is_active BOOLEAN DEFAULT TRUE
);

-- Table: categories
-- Business types like Pharmacy, Clinic, School, Hotel, etc.
-- Has Hausa name, English name, an emoji icon, and sort order.
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name_ha TEXT NOT NULL,    -- Hausa name
  name_en TEXT NOT NULL,    -- English name
  icon TEXT DEFAULT '🏪',    -- Emoji icon shown on home page
  sort_order INT DEFAULT 0,  -- Lower number = appears first
  is_active BOOLEAN DEFAULT TRUE
);

-- Table: businesses
-- THE MAIN TABLE. Every business listing is one row.
-- Links to owner (profiles), category, and city.
CREATE TABLE IF NOT EXISTS businesses (
  id SERIAL PRIMARY KEY,
  owner_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  referred_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  category_id INT REFERENCES categories(id) ON DELETE SET NULL,
  city_id INT REFERENCES cities(id) ON DELETE SET NULL,
  address TEXT,
  phone TEXT,
  whatsapp TEXT,
  description_ha TEXT,   -- Description in Hausa
  description_en TEXT,   -- Description in English
  opening_hours TEXT,    -- e.g. "Mon-Sat: 8am-6pm"
  map_link TEXT,         -- Google Maps URL
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  is_verified BOOLEAN DEFAULT FALSE,
  package TEXT DEFAULT 'free_trial',
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table: business_photos
-- Each business can have multiple photos.
-- Each row = one photo for one business.
CREATE TABLE IF NOT EXISTS business_photos (
  id SERIAL PRIMARY KEY,
  business_id INT REFERENCES businesses(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  sort_order INT DEFAULT 0,  -- Lower number = shown first
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table: business_events
-- Tracks every time someone views a business, clicks Call, or clicks WhatsApp.
-- This is how you prove to business owners that the directory works for them.
CREATE TABLE IF NOT EXISTS business_events (
  id BIGSERIAL PRIMARY KEY,
  business_id INT REFERENCES businesses(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('view', 'call', 'whatsapp')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table: packages
-- The pricing plans: Free Trial, Basic, Featured, Premium.
CREATE TABLE IF NOT EXISTS packages (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,       -- e.g. 'free_trial', 'basic'
  price NUMERIC(12,2) DEFAULT 0,   -- Price in Naira
  duration_days INT DEFAULT 30,    -- How many days the package lasts
  is_featured BOOLEAN DEFAULT FALSE,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE
);


/* ============================================================
   2. INDEXES
   Indexes make search FAST. Like the index at the back of a book.
   ============================================================ */

-- Fast search on business name and descriptions
CREATE INDEX IF NOT EXISTS idx_businesses_name ON businesses USING gin(to_tsvector('english', name));
CREATE INDEX IF NOT EXISTS idx_businesses_status ON businesses(status);
CREATE INDEX IF NOT EXISTS idx_businesses_expires ON businesses(expires_at);
CREATE INDEX IF NOT EXISTS idx_businesses_owner ON businesses(owner_id);
CREATE INDEX IF NOT EXISTS idx_businesses_category ON businesses(category_id);
CREATE INDEX IF NOT EXISTS idx_businesses_city ON businesses(city_id);
CREATE INDEX IF NOT EXISTS idx_businesses_referred ON businesses(referred_by);
CREATE INDEX IF NOT EXISTS idx_businesses_verified ON businesses(is_verified);
CREATE INDEX IF NOT EXISTS idx_business_photos_business ON business_photos(business_id);
CREATE INDEX IF NOT EXISTS idx_business_events_business ON business_events(business_id);
CREATE INDEX IF NOT EXISTS idx_business_events_type ON business_events(event_type);
CREATE INDEX IF NOT EXISTS idx_business_events_date ON business_events(created_at);


/* ============================================================
   3. ROW LEVEL SECURITY (RLS) POLICIES
   RLS controls WHO can see and edit WHAT data.
   This is your security — very important because real people and money are involved.
   ============================================================ */

-- Turn on RLS for each table (this means: deny everything by default)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE packages ENABLE ROW LEVEL SECURITY;


/* --- PROFILES policies --- */

-- Anyone logged in can see ALL profiles (needed to show business owner names on listings)
CREATE POLICY "Anyone logged in can read all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

-- Each person can update ONLY their own profile
CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);


/* --- CITIES policies --- */

-- Everyone (even not logged in) can read cities
CREATE POLICY "Everyone can read cities"
  ON cities FOR SELECT
  TO public
  USING (true);

-- Only admin can create, update, or delete cities
CREATE POLICY "Admin can manage cities"
  ON cities FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));


/* --- CATEGORIES policies --- */

-- Everyone can read categories
CREATE POLICY "Everyone can read categories"
  ON categories FOR SELECT
  TO public
  USING (true);

-- Only admin can create, update, or delete categories
CREATE POLICY "Admin can manage categories"
  ON categories FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));


/* --- BUSINESSES policies (the most important!) --- */

-- PUBLIC (anyone, even not logged in) can read businesses that are:
--   1) Status is 'approved', AND
--   2) Not expired (expires_at is in the future OR is null)
CREATE POLICY "Public can read approved, non-expired businesses"
  ON businesses FOR SELECT
  TO public
  USING (
    status = 'approved'
    AND (expires_at IS NULL OR expires_at > NOW())
  );

-- Business OWNER can read their OWN businesses (even if pending or expired)
CREATE POLICY "Owners can read their own businesses"
  ON businesses FOR SELECT
  TO authenticated
  USING (owner_id = auth.uid());

-- Business OWNER can insert (create) a new business listing
CREATE POLICY "Owners can create businesses"
  ON businesses FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('owner', 'admin')
    )
  );

-- Business OWNER can update their OWN businesses only
CREATE POLICY "Owners can update their own businesses"
  ON businesses FOR UPDATE
  TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

-- AGENTS can read only the businesses THEY registered (referred_by)
CREATE POLICY "Agents can read their referred businesses"
  ON businesses FOR SELECT
  TO authenticated
  USING (
    referred_by = auth.uid()
    AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'agent')
  );

-- AGENTS can create businesses (on behalf of owners)
CREATE POLICY "Agents can create businesses"
  ON businesses FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'agent')
  );

-- ADMIN can do EVERYTHING with businesses (approve, reject, verify, edit, delete)
CREATE POLICY "Admin can manage all businesses"
  ON businesses FOR ALL
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );


/* --- BUSINESS_PHOTOS policies --- */

-- Public can read photos of approved, non-expired businesses
CREATE POLICY "Public can read business photos"
  ON business_photos FOR SELECT
  TO public
  USING (
    EXISTS (
      SELECT 1 FROM businesses
      WHERE id = business_photos.business_id
      AND status = 'approved'
      AND (expires_at IS NULL OR expires_at > NOW())
    )
  );

-- Business owners can insert and update photos for their own businesses
CREATE POLICY "Owners manage their business photos"
  ON business_photos FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM businesses
      WHERE id = business_photos.business_id AND owner_id = auth.uid()
    )
  );

-- Admin can manage all photos
CREATE POLICY "Admin can manage all photos"
  ON business_photos FOR ALL
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );


/* --- BUSINESS_EVENTS policies --- */

-- Anyone can insert an event (we track views/clicks publicly)
CREATE POLICY "Anyone can insert business events"
  ON business_events FOR INSERT
  TO public
  WITH CHECK (true);

-- Business owners can read events for their own businesses (to see stats)
CREATE POLICY "Owners can read their business events"
  ON business_events FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM businesses
      WHERE id = business_events.business_id AND owner_id = auth.uid()
    )
  );

-- Admin can read ALL events
CREATE POLICY "Admin can read all events"
  ON business_events FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );


/* --- PACKAGES policies --- */

-- Everyone can read packages (to show pricing on signup page)
CREATE POLICY "Everyone can read packages"
  ON packages FOR SELECT
  TO public
  USING (true);

-- Only admin can manage packages
CREATE POLICY "Admin can manage packages"
  ON packages FOR ALL
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );


/* ============================================================
   4. SAMPLE DATA
   Real categories and cities for Kebbi State.
   ============================================================ */

-- CITIES of Kebbi State (with Hausa names)
INSERT INTO cities (name_ha, name_en) VALUES
  ('Birnin Kebbi', 'Birnin Kebbi'),
  ('Argungu', 'Argungu'),
  ('Zuru', 'Zuru'),
  ('Yauri', 'Yauri'),
  ('Baga', 'Baga'),
  ('Ngaski', 'Ngaski'),
  ('Aleiro', 'Aleiro'),
  ('Wasagu/Danko', 'Wasagu/Danko'),
  ('Arewa Dandi', 'Arewa Dandi'),
  ('Koko/Besse', 'Koko/Besse'),
  ('Shanga', 'Shanga'),
  ('Gwandu', 'Gwandu'),
  ('Jega', 'Jega'),
  ('Suru', 'Suru');

-- CATEGORIES (20 common business types with Hausa names and emoji icons)
INSERT INTO categories (name_ha, name_en, icon, sort_order) VALUES
  ('Dakin Magani', 'Pharmacy', '💊', 1),
  ('Asibitu / Klinika', 'Clinic/Hospital', '🏥', 2),
  ('Makaranta', 'School', '🎓', 3),
  ('Hotela / Waje', 'Hotel/Lodge', '🏨', 4),
  ('Cibiyar Abinci', 'Restaurant', '🍽️', 5),
  ('Tafarnuke', 'Tailor', '✂️', 6),
  ('Injiniya (Tafarnuke)', 'Electrician', '⚡', 7),
  ('Masaniya Motoci', 'Mechanic', '🔧', 8),
  ('Kayan Gina', 'Building Materials', '🧱', 9),
  ('Watsa Lambu', 'Transport', '🚛', 10),
  ('Gona', 'Farm/Agri', '🌾', 11),
  ('Banki / Microfinance', 'Bank', '🏦', 12),
  ('Sabullar Karfe', 'Iron Worker/Welder', '🔩', 13),
  ('Kwano', 'Barber/Salon', '💇', 14),
  ('Kaucin Kayayyaki', 'Market/Supermarket', '🛒', 15),
  ('Mai Nishadi', 'Barber Shop', '💈', 16),
  ('Babban Katako', 'Carpenter', '🪚', 17),
  ('Mai Tsabtace', 'Cleaner', '🧹', 18),
  ('Mai Babi', 'Plumber', '🔧', 19),
  ('Sauran', 'Others', '📋', 20);

-- PACKAGES (pricing plans)
INSERT INTO packages (name, price, duration_days, is_featured, description) VALUES
  ('free_trial', 0, 30, FALSE, 'Fara gwada — kyauta na watanni 1'),
  ('basic', 2000, 30, FALSE, 'Farawa — ₦2,000 a wata'),
  ('featured', 5000, 30, TRUE, 'Bambanta — ₦5,000 a wata'),
  ('premium', 10000, 30, FALSE, 'Mafi girma — ₦10,000 a wata');


/* ============================================================
   5. HELPFUL FUNCTIONS
   A function to auto-update the 'updated_at' timestamp whenever
   a business row is edited.
   ============================================================ */

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON businesses
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();


/* ============================================================
   DONE! ✅
   All tables, indexes, RLS policies, sample data, and functions
   are created. Your database is ready.
   ============================================================ */
