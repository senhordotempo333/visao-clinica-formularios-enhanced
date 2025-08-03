-- Criar os 16 novos pacientes com IDs únicos
-- Usando a função generate_patient_id() existente para garantir IDs únicos

INSERT INTO public.profiles (name, type, patient_id, created_at, updated_at) 
VALUES 
  ('Daniela Yoshida', 'patient', public.generate_patient_id(), now(), now()),
  ('Sofia Silva França', 'patient', public.generate_patient_id(), now(), now()),
  ('Elaine Santiago dos Santos', 'patient', public.generate_patient_id(), now(), now()),
  ('Lorenzo Marqueze Kastropil', 'patient', public.generate_patient_id(), now(), now()),
  ('Daniele Silva Costa', 'patient', public.generate_patient_id(), now(), now()),
  ('Flávia Maria de Freitas Pereira', 'patient', public.generate_patient_id(), now(), now()),
  ('Flávia Emilena Stelle', 'patient', public.generate_patient_id(), now(), now()),
  ('Thaisa da Silva Pinto', 'patient', public.generate_patient_id(), now(), now()),
  ('Lucas Rodrigues Silva', 'patient', public.generate_patient_id(), now(), now()),
  ('Guilherme Brandão Cavalcanti', 'patient', public.generate_patient_id(), now(), now()),
  ('Thiago Mercaldi Cordeiro', 'patient', public.generate_patient_id(), now(), now()),
  ('Jizreel Lima Vasconcelos', 'patient', public.generate_patient_id(), now(), now()),
  ('Daniel dos Santos Sousa', 'patient', public.generate_patient_id(), now(), now()),
  ('João Victor Alves Penteado', 'patient', public.generate_patient_id(), now(), now()),
  ('Tiago Ed', 'patient', public.generate_patient_id(), now(), now()),
  ('Paciente Exemplo 16', 'patient', public.generate_patient_id(), now(), now());

-- Verificar se todos os pacientes foram criados corretamente
SELECT 
    patient_id,
    name,
    type,
    created_at
FROM profiles 
WHERE type = 'patient'
ORDER BY created_at DESC
LIMIT 20;