import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { CheckCircle, User, Calendar, Download, Eye, FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface Patient {
  id: string;
  name: string;
  patient_id: string;
  created_at: string;
}

interface CompletedForm {
  id: string;
  user_id: string;
  form_data: any;
  completed_at: string;
  exported_at: string | null;
  patient?: Patient;
}

export const CompletedFormsViewer = () => {
  const [completedForms, setCompletedForms] = useState<CompletedForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedForm, setSelectedForm] = useState<CompletedForm | null>(null);

  useEffect(() => {
    fetchCompletedForms();
  }, []);

  const fetchCompletedForms = async () => {
    try {
      console.log('Fetching all completed forms...');
      
      // Buscar todos os formulários completos
      const { data: formsData, error: formsError } = await supabase
        .from('completed_forms')
        .select('*')
        .order('completed_at', { ascending: false });

      if (formsError) {
        console.error('Error fetching completed forms:', formsError);
        return;
      }

      console.log('All completed forms found:', formsData);

      // Para cada formulário, buscar os dados do paciente usando múltiplas estratégias
      const formsWithPatients = await Promise.all(
        (formsData || []).map(async (form) => {
          let patientData = null;
          
          // Estratégia 1: Buscar pelo user_id se disponível
          if (form.user_id) {
            console.log('Searching patient by user_id:', form.user_id);
            const { data: patientByUserId, error: patientError1 } = await supabase
              .from('profiles')
              .select('*')
              .eq('user_id', form.user_id)
              .eq('type', 'patient')
              .maybeSingle();

            if (!patientError1 && patientByUserId) {
              patientData = patientByUserId;
              console.log('Found patient by user_id:', patientData);
            }
          }

          // Estratégia 2: Buscar usando dados do form_data
          if (!patientData && form.form_data && typeof form.form_data === 'object' && !Array.isArray(form.form_data)) {
            const formDataObj = form.form_data as Record<string, any>;
            
            // Tentar extrair o patient_id dos dados do formulário
            let patientId = null;
            if (formDataObj.patient_info?.patient_id) {
              patientId = formDataObj.patient_info.patient_id;
            } else if (formDataObj.page_1?.patient_id) {
              patientId = formDataObj.page_1.patient_id;
            }

            if (patientId) {
              console.log('Searching patient by patient_id from form_data:', patientId);
              const { data: patientByPatientId, error: patientError2 } = await supabase
                .from('profiles')
                .select('*')
                .eq('patient_id', patientId)
                .eq('type', 'patient')
                .maybeSingle();

              if (!patientError2 && patientByPatientId) {
                patientData = patientByPatientId;
                console.log('Found patient by patient_id:', patientData);
              }
            }
          }

          // Estratégia 3: Buscar pelo nome no form_data
          if (!patientData && form.form_data && typeof form.form_data === 'object' && !Array.isArray(form.form_data)) {
            const formDataObj = form.form_data as Record<string, any>;
            
            let patientName = null;
            if (formDataObj.patient_info?.name) {
              patientName = formDataObj.patient_info.name;
            } else if (formDataObj.page_1?.nome_completo) {
              patientName = formDataObj.page_1.nome_completo;
            }

            if (patientName) {
              console.log('Searching patient by name from form_data:', patientName);
              const { data: patientByName, error: patientError3 } = await supabase
                .from('profiles')
                .select('*')
                .ilike('name', `%${patientName}%`)
                .eq('type', 'patient')
                .maybeSingle();

              if (!patientError3 && patientByName) {
                patientData = patientByName;
                console.log('Found patient by name:', patientData);
              }
            }
          }

          // Estratégia 4: Para formulários órfãos, tentar associar por tempo e dados
          if (!patientData && !form.user_id) {
            console.log('Trying to associate orphaned form by timing and data...');
            
            // Buscar pacientes criados próximos ao tempo do formulário
            const formTime = new Date(form.completed_at);
            const timeBefore = new Date(formTime.getTime() - 24 * 60 * 60 * 1000); // 24h antes
            const timeAfter = new Date(formTime.getTime() + 24 * 60 * 60 * 1000); // 24h depois
            
            const { data: recentPatients, error: recentError } = await supabase
              .from('profiles')
              .select('*')
              .eq('type', 'patient')
              .gte('created_at', timeBefore.toISOString())
              .lte('created_at', timeAfter.toISOString());

            if (!recentError && recentPatients && recentPatients.length === 1) {
              // Se há apenas um paciente criado nesse período, provavelmente é o correto
              patientData = recentPatients[0];
              console.log('Associated orphaned form to recent patient:', patientData);
            }
          }

          return {
            ...form,
            patient: patientData
          };
        })
      );

      console.log('Forms with patient data:', formsWithPatients);
      setCompletedForms(formsWithPatients);
    } catch (error) {
      console.error('Error in fetchCompletedForms:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportFormData = (form: CompletedForm) => {
    const formDataObj = form.form_data && typeof form.form_data === 'object' && !Array.isArray(form.form_data) 
      ? form.form_data as Record<string, any> 
      : {};

    const exportData = {
      paciente: {
        nome: form.patient?.name || formDataObj.patient_info?.name || formDataObj.page_1?.nome_completo || 'Desconhecido',
        id: form.patient?.patient_id || formDataObj.patient_info?.patient_id || 'N/A',
        data_cadastro: form.patient?.created_at ? new Date(form.patient.created_at).toLocaleDateString('pt-BR') : 'N/A'
      },
      formulario: {
        id: form.id,
        data_conclusao: new Date(form.completed_at).toLocaleDateString('pt-BR'),
        dados_completos: form.form_data
      }
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const patientId = form.patient?.patient_id || formDataObj.patient_info?.patient_id || 'unknown';
    const exportFileDefaultName = `formulario_completo_${patientId}_${new Date(form.completed_at).toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();

    // Marcar como exportado
    markAsExported(form.id);
  };

  const markAsExported = async (formId: string) => {
    try {
      const { error } = await supabase
        .from('completed_forms')
        .update({ exported_at: new Date().toISOString() })
        .eq('id', formId);

      if (error) {
        console.error('Error marking as exported:', error);
      } else {
        // Atualizar o estado local
        setCompletedForms(prev => 
          prev.map(form => 
            form.id === formId 
              ? { ...form, exported_at: new Date().toISOString() }
              : form
          )
        );
      }
    } catch (error) {
      console.error('Error in markAsExported:', error);
    }
  };

  const getPatientName = (form: CompletedForm) => {
    const formDataObj = form.form_data && typeof form.form_data === 'object' && !Array.isArray(form.form_data) 
      ? form.form_data as Record<string, any> 
      : {};

    return form.patient?.name || 
           formDataObj.patient_info?.name || 
           formDataObj.page_1?.nome_completo || 
           'Nome não encontrado';
  };

  const getPatientId = (form: CompletedForm) => {
    const formDataObj = form.form_data && typeof form.form_data === 'object' && !Array.isArray(form.form_data) 
      ? form.form_data as Record<string, any> 
      : {};

    return form.patient?.patient_id || 
           formDataObj.patient_info?.patient_id || 
           'ID não encontrado';
  };

  const formatFormData = (formData: any) => {
    console.log('formatFormData called with:', formData);
    console.log('formData type:', typeof formData);
    console.log('formData is Array:', Array.isArray(formData));
    
    if (!formData || typeof formData !== 'object' || Array.isArray(formData)) {
      console.log('Returning empty array due to invalid formData');
      return [];
    }
    
    const sections = [];
    
    // Organizar dados por seções com ordem específica
    const sectionOrder = ['patient_info', 'page_1', 'page_2', 'medical_summary', 'metadata'];
    
    // Adicionar seções na ordem definida
    for (const key of sectionOrder) {
      if (formData[key] && typeof formData[key] === 'object' && !Array.isArray(formData[key])) {
        console.log('Adding section:', key, 'with data:', formData[key]);
        sections.push({
          title: getSectionTitle(key),
          data: formData[key]
        });
      }
    }
    
    // Adicionar outras seções que não estão na ordem específica
    for (const [key, value] of Object.entries(formData)) {
      if (!sectionOrder.includes(key) && typeof value === 'object' && value !== null && !Array.isArray(value)) {
        sections.push({
          title: getSectionTitle(key),
          data: value
        });
      }
    }
    
    console.log('Final sections array:', sections);
    console.log('Total sections:', sections.length);
    return sections;
  };

  const getSectionTitle = (key: string) => {
    const titleMap: Record<string, string> = {
      'patient_info': 'Informações do Paciente',
      'page_1': 'Dados Pessoais',
      'page_2': 'Histórico Médico',
      'medical_summary': 'Resumo Médico',
      'metadata': 'Metadados do Formulário'
    };
    
    return titleMap[key] || key.replace(/[_-]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatFieldLabel = (key: string) => {
    const labelMap: Record<string, string> = {
      'nome_completo': 'Nome Completo',
      'data_nascimento': 'Data de Nascimento',
      'local_nascimento': 'Local de Nascimento',
      'horario_nascimento': 'Horário de Nascimento',
      'profissao': 'Profissão',
      'escolaridade': 'Escolaridade',
      'endereco': 'Endereço',
      'telefone': 'Telefone',
      'idade': 'Idade',
      'usa_oculos': 'Usa Óculos',
      'usa_lentes': 'Usa Lentes de Contato',
      'medicamentos': 'Medicamentos em Uso',
      'diagnostico_sistemico': 'Diagnóstico Sistêmico',
      'main_diagnosis': 'Diagnóstico Principal',
      'visual_symptoms': 'Sintomas Visuais',
      'current_treatment': 'Tratamento Atual',
      'birth_date': 'Data de Nascimento',
      'patient_id': 'ID do Paciente',
      'completion_percentage': 'Percentual de Conclusão',
      'total_fields': 'Total de Campos',
      'fields_completed': 'Campos Preenchidos',
      'completion_date': 'Data de Conclusão',
      'imported_from_csv': 'Importado do CSV',
      'original_timestamp': 'Timestamp Original'
    };
    
    return labelMap[key] || key.replace(/[_-]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-white text-xl">Carregando formulários completos...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-black/40 backdrop-blur-xl rounded-2xl p-6 border border-white/10">
        <h2 className="text-2xl font-bold text-white mb-2">Formulários Completos</h2>
        <p className="text-white/60">Pacientes que finalizaram todo o questionário</p>
        <div className="mt-2 text-sm text-white/50">
          Incluindo dados órfãos e formulários sem user_id associado
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-black/40 backdrop-blur-xl border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-400">{completedForms.length}</div>
            <div className="text-white/60 text-sm">Total de Formulários</div>
          </CardContent>
        </Card>
        <Card className="bg-black/40 backdrop-blur-xl border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-400">
              {completedForms.filter(f => f.user_id).length}
            </div>
            <div className="text-white/60 text-sm">Com User ID</div>
          </CardContent>
        </Card>
        <Card className="bg-black/40 backdrop-blur-xl border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-yellow-400">
              {completedForms.filter(f => !f.user_id).length}
            </div>
            <div className="text-white/60 text-sm">Órfãos</div>
          </CardContent>
        </Card>
        <Card className="bg-black/40 backdrop-blur-xl border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-purple-400">
              {completedForms.filter(f => f.exported_at).length}
            </div>
            <div className="text-white/60 text-sm">Exportados</div>
          </CardContent>
        </Card>
      </div>

      {completedForms.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Lista de Formulários */}
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-white">Lista de Formulários</h3>
            {completedForms.map((form) => (
              <motion.div
                key={form.id}
                whileHover={{ scale: 1.02 }}
                className={`p-4 rounded-lg border transition-all cursor-pointer ${
                  selectedForm?.id === form.id
                    ? 'bg-blue-500/20 border-blue-400/30'
                    : 'bg-black/40 border-white/10 hover:bg-white/5'
                }`}
                onClick={() => setSelectedForm(form)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle className="h-4 w-4 text-green-400" />
                      <span className="text-white font-medium">
                        {getPatientName(form)}
                      </span>
                      {!form.user_id && (
                        <span className="text-xs bg-yellow-500/20 text-yellow-400 px-2 py-1 rounded">
                          Órfão
                        </span>
                      )}
                      {form.exported_at && (
                        <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded">
                          Exportado
                        </span>
                      )}
                    </div>
                    <div className="text-white/60 text-sm space-y-1">
                      <div>ID: {getPatientId(form)}</div>
                      <div>Concluído: {new Date(form.completed_at).toLocaleString('pt-BR')}</div>
                      {form.user_id && (
                        <div>User ID: {form.user_id}</div>
                      )}
                      {form.exported_at && (
                        <div>Exportado: {new Date(form.exported_at).toLocaleString('pt-BR')}</div>
                      )}
                      {!form.patient && (
                        <div className="text-yellow-400">⚠️ Paciente não identificado</div>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        exportFormData(form);
                      }}
                      className="border-white/20 text-white hover:bg-white/10"
                    >
                      <Download size={16} className="mr-1" />
                      Exportar
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Visualização do Formulário Selecionado */}
          <div>
            {selectedForm ? (
              <Card className="bg-black/40 backdrop-blur-xl border-white/10">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Eye size={20} />
                    Dados do Formulário
                    {!selectedForm.user_id && (
                      <span className="text-xs bg-yellow-500/20 text-yellow-400 px-2 py-1 rounded ml-2">
                        Órfão
                      </span>
                    )}
                  </CardTitle>
                  <CardDescription className="text-white/60">
                    {getPatientName(selectedForm)} - {getPatientId(selectedForm)}
                    {selectedForm.user_id && (
                      <div className="mt-1">User ID: {selectedForm.user_id}</div>
                    )}
                  </CardDescription>
                </CardHeader>
                <CardContent className="max-h-[600px] overflow-y-auto">
                  {formatFormData(selectedForm.form_data).length > 0 ? (
                    <div className="space-y-4">
                      {formatFormData(selectedForm.form_data).map((section, index) => (
                        <div key={index} className="border border-white/10 rounded-lg p-3">
                          <h4 className="text-white font-medium mb-2">{section.title}</h4>
                          <div className="space-y-2">
                             {Object.entries(section.data).map(([key, value]) => (
                               <div key={key} className="text-sm">
                                 <span className="text-white/70 font-medium">
                                   {formatFieldLabel(key)}:
                                 </span>
                                 <span className="text-white ml-2">
                                   {typeof value === 'string' ? value : JSON.stringify(value)}
                                 </span>
                               </div>
                             ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <div className="text-white/60 mb-4">
                        Dados do formulário não puderam ser formatados para visualização.
                      </div>
                      <Button
                        onClick={() => exportFormData(selectedForm)}
                        className="bg-blue-500 hover:bg-blue-600"
                      >
                        Ver Dados Completos (JSON)
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-black/40 backdrop-blur-xl border-white/10">
                <CardContent className="p-8 text-center">
                  <FileText className="mx-auto h-12 w-12 text-white/30 mb-4" />
                  <h3 className="text-lg font-medium text-white/60 mb-2">
                    Selecione um formulário
                  </h3>
                  <p className="text-white/40">
                    Clique em um formulário da lista para visualizar os dados completos.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      ) : (
        <Card className="bg-black/40 backdrop-blur-xl border-white/10">
          <CardContent className="p-8 text-center">
            <CheckCircle className="mx-auto h-12 w-12 text-white/30 mb-4" />
            <h3 className="text-lg font-medium text-white/60 mb-2">
              Nenhum formulário completo encontrado
            </h3>
            <p className="text-white/40">
              Quando os pacientes finalizarem o questionário completo, eles aparecerão aqui.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
