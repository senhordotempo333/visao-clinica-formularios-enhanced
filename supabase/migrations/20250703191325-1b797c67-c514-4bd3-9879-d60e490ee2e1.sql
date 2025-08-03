-- Primeiro, vamos remover a foreign key constraint temporariamente para permitir UUIDs independentes
-- ou criar usuários reais no sistema de auth

-- Vamos criar usuários reais no auth.users para cada paciente
-- Usando email genérico baseado no patient_id

DO $$
DECLARE
    patient_record RECORD;
    new_user_id UUID;
BEGIN
    -- Para cada paciente sem user_id
    FOR patient_record IN 
        SELECT id, name, patient_id 
        FROM profiles 
        WHERE type = 'patient' AND user_id IS NULL
    LOOP
        -- Gerar um UUID para este usuário
        new_user_id := gen_random_uuid();
        
        -- Inserir na tabela auth.users
        INSERT INTO auth.users (
            id,
            instance_id,
            email,
            encrypted_password,
            email_confirmed_at,
            raw_app_meta_data,
            raw_user_meta_data,
            created_at,
            updated_at,
            role,
            aud
        ) VALUES (
            new_user_id,
            '00000000-0000-0000-0000-000000000000',
            LOWER(patient_record.patient_id || '@appvisao.local'),
            '',  -- senha vazia, será definida depois se necessário
            now(),
            '{"provider": "manual", "providers": ["manual"]}',
            jsonb_build_object('name', patient_record.name, 'patient_id', patient_record.patient_id),
            now(),
            now(),
            'authenticated',
            'authenticated'
        );
        
        -- Atualizar o profile com o user_id
        UPDATE profiles 
        SET user_id = new_user_id, updated_at = now()
        WHERE id = patient_record.id;
        
        RAISE NOTICE 'Criado usuário para %: % (user_id: %)', 
                     patient_record.name, 
                     LOWER(patient_record.patient_id || '@appvisao.local'),
                     new_user_id;
    END LOOP;
END;
$$;

-- Verificar se todos foram criados
SELECT 
    p.name,
    p.patient_id,
    p.user_id,
    u.email,
    p.type
FROM profiles p
LEFT JOIN auth.users u ON p.user_id = u.id
WHERE p.type = 'patient'
ORDER BY p.created_at DESC;