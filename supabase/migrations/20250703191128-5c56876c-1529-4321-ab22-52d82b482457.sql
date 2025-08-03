-- Atualizar todos os perfis de pacientes que não têm user_id
-- Gerando UUIDs únicos para cada um
UPDATE public.profiles 
SET user_id = gen_random_uuid(), 
    updated_at = now()
WHERE type = 'patient' 
AND user_id IS NULL;

-- Verificar se todos foram atualizados
SELECT 
    name,
    patient_id,
    user_id,
    type
FROM profiles 
WHERE type = 'patient'
ORDER BY created_at DESC;