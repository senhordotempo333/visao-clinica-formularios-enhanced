-- Consolidação específica do perfil de Luna Vicente
-- Manter PWOTU8T5 como perfil principal e remover duplicado 7C3FF708

-- 1. Verificar se há dados únicos no perfil duplicado que precisam ser preservados
DO $$
DECLARE
    main_profile_id UUID;
    duplicate_profile_id UUID;
    main_user_id UUID;
    duplicate_user_id UUID;
BEGIN
    -- Encontrar os perfis de Luna
    SELECT id, user_id INTO main_profile_id, main_user_id
    FROM profiles 
    WHERE patient_id = 'PWOTU8T5' AND type = 'patient'
    LIMIT 1;
    
    SELECT id, user_id INTO duplicate_profile_id, duplicate_user_id
    FROM profiles 
    WHERE patient_id = '7C3FF708' AND type = 'patient'
    LIMIT 1;
    
    IF main_profile_id IS NOT NULL AND duplicate_profile_id IS NOT NULL THEN
        RAISE NOTICE 'Consolidando perfis de Luna Vicente:';
        RAISE NOTICE 'Perfil principal (mantido): % (user_id: %)', main_profile_id, main_user_id;
        RAISE NOTICE 'Perfil duplicado (removido): % (user_id: %)', duplicate_profile_id, duplicate_user_id;
        
        -- 2. Migrar form_responses do perfil duplicado para o principal (se houver)
        IF duplicate_user_id IS NOT NULL AND main_user_id IS NOT NULL THEN
            UPDATE form_responses 
            SET user_id = main_user_id
            WHERE user_id = duplicate_user_id;
            
            RAISE NOTICE 'Migradas respostas de formulário do perfil duplicado';
        END IF;
        
        -- 3. Migrar completed_forms do perfil duplicado para o principal (se houver)
        IF duplicate_user_id IS NOT NULL AND main_user_id IS NOT NULL THEN
            UPDATE completed_forms 
            SET user_id = main_user_id
            WHERE user_id = duplicate_user_id;
            
            RAISE NOTICE 'Migrados formulários completos do perfil duplicado';
        END IF;
        
        -- 4. Migrar page_completion do perfil duplicado para o principal (se houver)
        IF duplicate_user_id IS NOT NULL AND main_user_id IS NOT NULL THEN
            UPDATE page_completion 
            SET user_id = main_user_id
            WHERE user_id = duplicate_user_id;
            
            RAISE NOTICE 'Migradas conclusões de página do perfil duplicado';
        END IF;
        
        -- 5. Remover o perfil duplicado
        DELETE FROM profiles WHERE id = duplicate_profile_id;
        
        RAISE NOTICE 'Perfil duplicado removido com sucesso';
        RAISE NOTICE 'Consolidação de Luna Vicente concluída!';
        
    ELSE
        RAISE NOTICE 'Um ou ambos os perfis de Luna não foram encontrados';
        RAISE NOTICE 'Perfil PWOTU8T5 encontrado: %', (main_profile_id IS NOT NULL);
        RAISE NOTICE 'Perfil 7C3FF708 encontrado: %', (duplicate_profile_id IS NOT NULL);
    END IF;
END $$;

-- 6. Verificar o resultado final
SELECT 
    patient_id,
    name,
    user_id,
    created_at,
    updated_at
FROM profiles 
WHERE name ILIKE '%Luna%' OR patient_id IN ('PWOTU8T5', '7C3FF708')
ORDER BY patient_id;