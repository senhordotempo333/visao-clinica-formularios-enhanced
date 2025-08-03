
-- Enable RLS on tables that currently have it disabled
-- This is critical for proper security and data access

-- Enable RLS on form_pages (currently disabled)
ALTER TABLE public.form_pages ENABLE ROW LEVEL SECURITY;

-- Enable RLS on form_fields (currently disabled) 
ALTER TABLE public.form_fields ENABLE ROW LEVEL SECURITY;

-- Enable RLS on page_completion (currently disabled)
ALTER TABLE public.page_completion ENABLE ROW LEVEL SECURITY;

-- Enable RLS on form_responses (currently disabled)
ALTER TABLE public.form_responses ENABLE ROW LEVEL SECURITY;

-- Enable RLS on completed_forms (currently disabled)
ALTER TABLE public.completed_forms ENABLE ROW LEVEL SECURITY;

-- Create policies for form_pages
CREATE POLICY "Authenticated users can view form pages" ON public.form_pages
FOR SELECT USING (true);

CREATE POLICY "Admins can manage form pages" ON public.form_pages
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND type = 'admin'
  )
);

-- Create policies for form_fields
CREATE POLICY "Authenticated users can view form fields" ON public.form_fields
FOR SELECT USING (true);

CREATE POLICY "Admins can manage form fields" ON public.form_fields
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND type = 'admin'
  )
);

-- Create policies for page_completion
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

-- Create policies for form_responses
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

-- Create policies for completed_forms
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
