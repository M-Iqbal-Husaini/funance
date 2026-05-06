
-- Enums
CREATE TYPE public.app_role AS ENUM ('admin', 'user');
CREATE TYPE public.transaction_type AS ENUM ('income', 'expense');
CREATE TYPE public.payment_method AS ENUM ('cash', 'balance', 'bank', 'ewallet');
CREATE TYPE public.account_status AS ENUM ('active', 'suspended');

-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  status public.account_status NOT NULL DEFAULT 'active',
  default_currency TEXT NOT NULL DEFAULT 'IDR',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Roles
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;

-- Categories (per user, with defaults seeded)
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type public.transaction_type NOT NULL,
  color TEXT NOT NULL DEFAULT '#C7B8FF',
  icon TEXT NOT NULL DEFAULT 'Tag',
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Currencies
CREATE TABLE public.currencies (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  symbol TEXT NOT NULL,
  rate_to_idr NUMERIC(18,6) NOT NULL DEFAULT 1
);
INSERT INTO public.currencies(code, name, symbol, rate_to_idr) VALUES
  ('IDR','Rupiah','Rp',1),
  ('USD','US Dollar','$',16000),
  ('EUR','Euro','€',17500),
  ('SGD','Singapore Dollar','S$',12000),
  ('JPY','Japanese Yen','¥',105),
  ('MYR','Ringgit','RM',3500);

-- Transactions
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  note TEXT,
  type public.transaction_type NOT NULL,
  payment_method public.payment_method NOT NULL DEFAULT 'cash',
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'IDR',
  fee NUMERIC(18,2) NOT NULL DEFAULT 0,
  tax NUMERIC(18,2) NOT NULL DEFAULT 0,
  final_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  amount_idr NUMERIC(18,2) NOT NULL DEFAULT 0,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  location TEXT,
  tags TEXT[] DEFAULT '{}',
  receipt_url TEXT,
  is_favorite BOOLEAN NOT NULL DEFAULT false,
  is_recurring BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_tx_user_date ON public.transactions(user_id, occurred_at DESC);

-- Financial goals
CREATE TABLE public.financial_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  target_amount NUMERIC(18,2) NOT NULL,
  current_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  deadline DATE,
  color TEXT NOT NULL DEFAULT '#A8E6CF',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Budget plan
CREATE TABLE public.budget_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.categories(id) ON DELETE CASCADE,
  month INT NOT NULL,
  year INT NOT NULL,
  limit_amount NUMERIC(18,2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Activity log
CREATE TABLE public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.currencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- profiles policies
CREATE POLICY "view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "admin delete profile" ON public.profiles FOR DELETE USING (public.has_role(auth.uid(),'admin'));

-- user_roles policies
CREATE POLICY "view own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin manage roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- categories: users see their own + defaults; admins all
CREATE POLICY "view categories" ON public.categories FOR SELECT USING (is_default = true OR auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "insert own category" ON public.categories FOR INSERT WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "update own category" ON public.categories FOR UPDATE USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "delete own category" ON public.categories FOR DELETE USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));

-- currencies: readable by all auth, manage by admin
CREATE POLICY "read currencies" ON public.currencies FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "admin manage currencies" ON public.currencies FOR ALL USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- transactions
CREATE POLICY "view own tx" ON public.transactions FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "insert own tx" ON public.transactions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update own tx" ON public.transactions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete own tx" ON public.transactions FOR DELETE USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));

-- goals
CREATE POLICY "own goals" ON public.financial_goals FOR ALL USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin')) WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));

-- budgets
CREATE POLICY "own budgets" ON public.budget_plans FOR ALL USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin')) WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));

-- activity logs
CREATE POLICY "view own logs" ON public.activity_logs FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "insert logs" ON public.activity_logs FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Trigger: handle new user (create profile + default user role + seed categories)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles(id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name',''), NEW.email);
  INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_tx_updated BEFORE UPDATE ON public.transactions FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Seed default categories (is_default=true, user_id null)
INSERT INTO public.categories(name, type, color, icon, is_default) VALUES
  ('Makanan','expense','#FFD8A8','UtensilsCrossed',true),
  ('Transportasi','expense','#A8D8FF','Car',true),
  ('Hiburan','expense','#FFB8D9','Gamepad2',true),
  ('Belanja','expense','#C7B8FF','ShoppingBag',true),
  ('Tagihan','expense','#FFE5A8','Receipt',true),
  ('Pendidikan','expense','#B8E6FF','GraduationCap',true),
  ('Kesehatan','expense','#FFB8B8','HeartPulse',true),
  ('Lainnya (Pengeluaran)','expense','#D8D8D8','Tag',true),
  ('Gaji','income','#A8E6CF','Briefcase',true),
  ('Freelance','income','#C7E6A8','Laptop',true),
  ('Investasi','income','#A8D8B0','TrendingUp',true),
  ('Tabungan','income','#B0E0E6','PiggyBank',true),
  ('Lainnya (Pemasukan)','income','#D8E8D0','Tag',true);

-- Storage bucket for receipts
INSERT INTO storage.buckets(id, name, public) VALUES ('receipts','receipts', true) ON CONFLICT DO NOTHING;
CREATE POLICY "receipts read" ON storage.objects FOR SELECT USING (bucket_id = 'receipts');
CREATE POLICY "receipts upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'receipts' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "receipts update" ON storage.objects FOR UPDATE USING (bucket_id = 'receipts' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "receipts delete" ON storage.objects FOR DELETE USING (bucket_id = 'receipts' AND auth.uid()::text = (storage.foldername(name))[1]);
