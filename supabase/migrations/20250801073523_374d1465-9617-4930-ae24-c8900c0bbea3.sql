
-- Phase 1: Enable Row Level Security on tables that have it disabled
-- This will activate the existing RLS policies that are currently not being enforced

-- Enable RLS on form_pages (currently disabled)
ALTER TABLE public.form_pages ENABLE ROW LEVEL SECURITY;

-- Enable RLS on form_fields (currently disabled) 
ALTER TABLE public.form_fields ENABLE ROW LEVEL SECURITY;

-- Enable RLS on form_responses (currently disabled)
ALTER TABLE public.form_responses ENABLE ROW LEVEL SECURITY;

-- Enable RLS on page_completion (currently disabled)
ALTER TABLE public.page_completion ENABLE ROW LEVEL SECURITY;

-- Enable RLS on completed_forms (currently disabled)
ALTER TABLE public.completed_forms ENABLE ROW LEVEL SECURITY;

-- Add a function to help with orphaned data cleanup
CREATE OR REPLACE FUNCTION public.get_current_user_id()
RETURNS UUID AS $$
BEGIN
  RETURN auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Create a function to associate orphaned responses with users based on timing and content
CREATE OR REPLACE FUNCTION public.associate_orphaned_responses_by_session()
RETURNS INTEGER AS $$
DECLARE
    affected_rows INTEGER := 0;
    orphan_record RECORD;
    matching_user_id UUID;
BEGIN
    -- Find orphaned responses and try to associate them with users
    FOR orphan_record IN 
        SELECT DISTINCT 
            fr.created_at,
            fr.page_id,
            array_agg(fr.id) as response_ids
        FROM form_responses fr
        WHERE fr.user_id IS NULL
        GROUP BY fr.created_at, fr.page_id
        ORDER BY fr.created_at DESC
    LOOP
        -- Try to find a user who has responses around the same time
        SELECT DISTINCT user_id INTO matching_user_id
        FROM form_responses 
        WHERE user_id IS NOT NULL 
        AND created_at BETWEEN orphan_record.created_at - INTERVAL '30 minutes' 
                           AND orphan_record.created_at + INTERVAL '30 minutes'
        AND page_id = orphan_record.page_id
        LIMIT 1;
        
        -- If we found a matching user, associate the orphaned responses
        IF matching_user_id IS NOT NULL THEN
            UPDATE form_responses 
            SET user_id = matching_user_id
            WHERE id = ANY(orphan_record.response_ids);
            
            GET DIAGNOSTICS affected_rows = affected_rows + ROW_COUNT;
        END IF;
    END LOOP;
    
    RETURN affected_rows;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
