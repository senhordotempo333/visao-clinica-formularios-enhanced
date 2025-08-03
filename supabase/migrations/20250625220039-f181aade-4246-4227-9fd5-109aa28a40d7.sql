
-- Create enum for user types
CREATE TYPE user_type AS ENUM ('admin', 'patient');

-- Create enum for field types
CREATE TYPE field_type AS ENUM ('section_header', 'text', 'number', 'textarea', 'date', 'select', 'radio', 'checkbox');

-- Create profiles table for user information
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT,
  type user_type NOT NULL DEFAULT 'patient',
  patient_id TEXT UNIQUE, -- Generated ID for patients
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_by UUID REFERENCES auth.users(id) -- Admin who created the patient
);

-- Create form_pages table
CREATE TABLE public.form_pages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  page_number INTEGER NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT,
  ai_model TEXT DEFAULT 'gpt-4',
  ai_temperature DECIMAL DEFAULT 0.7,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create form_fields table for questions
CREATE TABLE public.form_fields (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  page_id UUID REFERENCES public.form_pages(id) ON DELETE CASCADE,
  field_order INTEGER NOT NULL,
  field_type field_type NOT NULL,
  label TEXT NOT NULL,
  placeholder TEXT,
  required BOOLEAN DEFAULT false,
  options JSONB, -- For select, radio, checkbox options
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(page_id, field_order)
);

-- Create form_responses table for individual field responses
CREATE TABLE public.form_responses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  field_id UUID REFERENCES public.form_fields(id) ON DELETE CASCADE,
  page_id UUID REFERENCES public.form_pages(id) ON DELETE CASCADE,
  response_value TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, field_id)
);

-- Create page_completion table to track completed pages
CREATE TABLE public.page_completion (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  page_id UUID REFERENCES public.form_pages(id) ON DELETE CASCADE,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, page_id)
);

-- Create completed_forms table for final form submissions
CREATE TABLE public.completed_forms (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  form_data JSONB NOT NULL, -- Complete form with all questions and answers
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  exported_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.form_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.form_fields ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.form_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_completion ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.completed_forms ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() AND type = 'admin'
    )
  );

CREATE POLICY "Admins can insert profiles" ON public.profiles
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() AND type = 'admin'
    )
  );

CREATE POLICY "Admins can update profiles" ON public.profiles
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() AND type = 'admin'
    )
  );

-- RLS Policies for form_pages (readable by all authenticated users)
CREATE POLICY "Authenticated users can view form pages" ON public.form_pages
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage form pages" ON public.form_pages
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() AND type = 'admin'
    )
  );

-- RLS Policies for form_fields (readable by all authenticated users)
CREATE POLICY "Authenticated users can view form fields" ON public.form_fields
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage form fields" ON public.form_fields
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() AND type = 'admin'
    )
  );

-- RLS Policies for form_responses
CREATE POLICY "Users can view their own responses" ON public.form_responses
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own responses" ON public.form_responses
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own responses" ON public.form_responses
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all responses" ON public.form_responses
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() AND type = 'admin'
    )
  );

-- RLS Policies for page_completion
CREATE POLICY "Users can view their own page completions" ON public.page_completion
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own page completions" ON public.page_completion
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all page completions" ON public.page_completion
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() AND type = 'admin'
    )
  );

-- RLS Policies for completed_forms
CREATE POLICY "Users can view their own completed forms" ON public.completed_forms
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own completed forms" ON public.completed_forms
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all completed forms" ON public.completed_forms
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() AND type = 'admin'
    )
  );

CREATE POLICY "Admins can update completed forms" ON public.completed_forms
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() AND type = 'admin'
    )
  );

-- Insert the first form page from your JSON example
INSERT INTO public.form_pages (page_number, title, description) VALUES 
(1, 'Página 01 Dados Pessoais', 'Dados coletados da seção: Página 01 Dados Pessoais');

-- Insert form fields for page 1
INSERT INTO public.form_fields (page_id, field_order, field_type, label, placeholder, required) VALUES 
((SELECT id FROM public.form_pages WHERE page_number = 1), 1, 'section_header', 'Página 01 Dados Pessoais', 'Preencha todos os campos desta seção cuidadosamente', false),
((SELECT id FROM public.form_pages WHERE page_number = 1), 2, 'text', 'NOME COMPLETO DO PACIENTE', 'Digite sua resposta', true),
((SELECT id FROM public.form_pages WHERE page_number = 1), 3, 'number', 'ESCOLARIDADE', 'Digite um número', true),
((SELECT id FROM public.form_pages WHERE page_number = 1), 4, 'text', 'PROFISSÃO', 'Digite sua resposta', true),
((SELECT id FROM public.form_pages WHERE page_number = 1), 5, 'textarea', 'ENDEREÇO', 'Digite sua resposta detalhada aqui...', true),
((SELECT id FROM public.form_pages WHERE page_number = 1), 6, 'text', 'TELEFONE', 'Digite sua resposta', true),
((SELECT id FROM public.form_pages WHERE page_number = 1), 7, 'number', 'IDADE', 'Digite um número', true),
((SELECT id FROM public.form_pages WHERE page_number = 1), 8, 'date', 'DATA DE NASCIMENTO', null, true),
((SELECT id FROM public.form_pages WHERE page_number = 1), 9, 'text', 'LOCAL DE NASCIMENTO', 'Digite sua resposta', true);

-- Create placeholder pages for the remaining 20 pages
INSERT INTO public.form_pages (page_number, title, description) VALUES 
(2, 'Página 02', 'Seção 2 do questionário'),
(3, 'Página 03', 'Seção 3 do questionário'),
(4, 'Página 04', 'Seção 4 do questionário'),
(5, 'Página 05', 'Seção 5 do questionário'),
(6, 'Página 06', 'Seção 6 do questionário'),
(7, 'Página 07', 'Seção 7 do questionário'),
(8, 'Página 08', 'Seção 8 do questionário'),
(9, 'Página 09', 'Seção 9 do questionário'),
(10, 'Página 10', 'Seção 10 do questionário'),
(11, 'Página 11', 'Seção 11 do questionário'),
(12, 'Página 12', 'Seção 12 do questionário'),
(13, 'Página 13', 'Seção 13 do questionário'),
(14, 'Página 14', 'Seção 14 do questionário'),
(15, 'Página 15', 'Seção 15 do questionário'),
(16, 'Página 16', 'Seção 16 do questionário'),
(17, 'Página 17', 'Seção 17 do questionário'),
(18, 'Página 18', 'Seção 18 do questionário'),
(19, 'Página 19', 'Seção 19 do questionário'),
(20, 'Página 20', 'Seção 20 do questionário'),
(21, 'Página 21', 'Seção 21 do questionário');

-- Function to generate patient IDs
CREATE OR REPLACE FUNCTION generate_patient_id() RETURNS TEXT AS $$
DECLARE
    new_id TEXT;
    id_exists BOOLEAN;
BEGIN
    LOOP
        -- Generate a random 8-character alphanumeric ID
        new_id := upper(substr(md5(random()::text), 1, 8));
        
        -- Check if this ID already exists
        SELECT EXISTS(SELECT 1 FROM public.profiles WHERE patient_id = new_id) INTO id_exists;
        
        -- If it doesn't exist, we can use it
        IF NOT id_exists THEN
            RETURN new_id;
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Function to automatically create profile when user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, name, type, patient_id)
  VALUES (
    NEW.id, 
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    'patient',
    generate_patient_id()
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
