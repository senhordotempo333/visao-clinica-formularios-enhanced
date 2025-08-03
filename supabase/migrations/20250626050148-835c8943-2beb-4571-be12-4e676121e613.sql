
-- 1. Identificar e consolidar perfis duplicados
-- Primeiro, vamos criar uma função para consolidar dados duplicados
CREATE OR REPLACE FUNCTION consolidate_duplicate_patients()
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
    patient_record RECORD;
    main_profile_id UUID;
    duplicate_ids UUID[];
BEGIN
    -- Para cada patient_id que tem múltiplos perfis
    FOR patient_record IN 
        SELECT patient_id, array_agg(id) as profile_ids, array_agg(user_id) as user_ids
        FROM profiles 
        WHERE type = 'patient' AND patient_id IS NOT NULL
        GROUP BY patient_id 
        HAVING count(*) > 1
    LOOP
        -- Escolher o perfil principal (o que tem user_id não nulo, ou o mais antigo)
        SELECT id INTO main_profile_id
        FROM profiles 
        WHERE patient_id = patient_record.patient_id
        ORDER BY (user_id IS NOT NULL) DESC, created_at ASC
        LIMIT 1;
        
        -- Coletar IDs dos perfis duplicados (exceto o principal)
        SELECT array_agg(id) INTO duplicate_ids
        FROM profiles 
        WHERE patient_id = patient_record.patient_id AND id != main_profile_id;
        
        -- Atualizar form_responses para apontar para o perfil principal
        UPDATE form_responses 
        SET user_id = (SELECT user_id FROM profiles WHERE id = main_profile_id)
        WHERE user_id IN (
            SELECT user_id FROM profiles WHERE id = ANY(duplicate_ids) AND user_id IS NOT NULL
        );
        
        -- Atualizar completed_forms para apontar para o perfil principal
        UPDATE completed_forms 
        SET user_id = (SELECT user_id FROM profiles WHERE id = main_profile_id)
        WHERE user_id IN (
            SELECT user_id FROM profiles WHERE id = ANY(duplicate_ids) AND user_id IS NOT NULL
        );
        
        -- Remover perfis duplicados
        DELETE FROM profiles WHERE id = ANY(duplicate_ids);
        
        RAISE NOTICE 'Consolidated patient_id: % - kept profile: %, removed: %', 
                     patient_record.patient_id, main_profile_id, duplicate_ids;
    END LOOP;
END;
$$;

-- 2. Criar função para associar respostas órfãs baseada em dados do formulário
CREATE OR REPLACE FUNCTION associate_orphaned_responses()
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
    orphan_response RECORD;
    matching_patient_id TEXT;
    matching_user_id UUID;
BEGIN
    -- Processar respostas órfãs (user_id NULL)
    FOR orphan_response IN 
        SELECT DISTINCT fr.*, ff.label, fr.response_value
        FROM form_responses fr
        JOIN form_fields ff ON fr.field_id = ff.id
        WHERE fr.user_id IS NULL AND ff.label ILIKE '%nome%'
    LOOP
        -- Tentar encontrar paciente baseado no nome na resposta
        SELECT patient_id, user_id INTO matching_patient_id, matching_user_id
        FROM profiles 
        WHERE type = 'patient' 
        AND (name ILIKE '%' || orphan_response.response_value || '%' 
             OR orphan_response.response_value ILIKE '%' || name || '%')
        LIMIT 1;
        
        IF matching_user_id IS NOT NULL THEN
            -- Atualizar todas as respostas da mesma sessão/tempo
            UPDATE form_responses 
            SET user_id = matching_user_id
            WHERE user_id IS NULL 
            AND created_at BETWEEN orphan_response.created_at - INTERVAL '1 hour' 
                               AND orphan_response.created_at + INTERVAL '1 hour';
            
            RAISE NOTICE 'Associated orphaned responses around % to patient: %', 
                         orphan_response.created_at, matching_patient_id;
        END IF;
    END LOOP;
END;
$$;

-- 3. Executar as funções de limpeza
SELECT consolidate_duplicate_patients();
SELECT associate_orphaned_responses();

-- 4. Adicionar índices para melhorar performance
CREATE INDEX IF NOT EXISTS idx_form_responses_user_id_created_at 
ON form_responses(user_id, created_at);

CREATE INDEX IF NOT EXISTS idx_completed_forms_user_id_completed_at 
ON completed_forms(user_id, completed_at);

CREATE INDEX IF NOT EXISTS idx_profiles_patient_id_type 
ON profiles(patient_id, type);
