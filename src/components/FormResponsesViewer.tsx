
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { User, FileText, Calendar, Download, Eye, ChevronDown, ChevronRight, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface Patient {
  id: string;
  name: string;
  patient_id: string;
  user_id: string | null;
  created_at: string;
}

interface FormResponse {
  id: string;
  field_id: string;
  page_id: string;
  response_value: string;
  created_at: string;
  updated_at?: string;
  user_id?: string;
  form_fields: {
    label: string;
    field_type: string;
    field_order: number;
  };
  form_pages: {
    title: string;
    page_number: number;
  };
  isFromCompletedForm?: boolean;
}

interface CompletedForm {
  id: string;
  form_data: any;
  completed_at: string;
  exported_at: string | null;
}

const formatFieldLabel = (key: string): string => {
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
    'patient_id': 'ID do Paciente'
  };
  
  return labelMap[key] || key.replace(/[_-]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
};

const getSectionTitle = (key: string): string => {
  const titleMap: Record<string, string> = {
    'patient_info': 'Informações do Paciente',
    'page_1': 'Dados Pessoais',
    'page_2': 'Histórico Médico',
    'medical_summary': 'Resumo Médico',
    'metadata': 'Metadados do Formulário'
  };
  
  return titleMap[key] || key.replace(/[_-]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
};

export const FormResponsesViewer = () => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [responses, setResponses] = useState<FormResponse[]>([]);
  const [completedForms, setCompletedForms] = useState<CompletedForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedPages, setExpandedPages] = useState<Set<number>>(new Set());

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      console.log('Fetching all patients after data cleanup...');
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('type', 'patient')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching patients:', error);
        return;
      }

      console.log('Patients found after cleanup:', data?.length || 0);
      console.log('Patients data:', data);
      setPatients(data || []);
    } catch (error) {
      console.error('Error in fetchPatients:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshData = async () => {
    setRefreshing(true);
    await fetchPatients();
    if (selectedPatient) {
      await fetchPatientResponses(selectedPatient.id);
    }
    setRefreshing(false);
  };

  const fetchPatientResponses = async (patientId: string) => {
    try {
      console.log('Fetching responses for patient:', patientId);
      
      const patient = patients.find(p => p.id === patientId);
      if (!patient?.user_id) {
        console.log('Patient has no user_id, skipping response fetch');
        setResponses([]);
        setCompletedForms([]);
        return;
      }
      
      // Buscar respostas individuais
      const { data: responsesData, error: responsesError } = await supabase
        .from('form_responses')
        .select(`
          *,
          form_fields!inner (
            label,
            field_type,
            field_order
          ),
          form_pages!inner (
            title,
            page_number
          )
        `)
        .eq('user_id', patient.user_id)
        .order('created_at', { ascending: true });

      if (responsesError) {
        console.error('Error fetching responses:', responsesError);
      }

      // Buscar formulários completos
      const { data: completedData, error: completedError } = await supabase
        .from('completed_forms')
        .select('*')
        .eq('user_id', patient.user_id)
        .order('completed_at', { ascending: false });

      if (completedError) {
        console.error('Error fetching completed forms:', completedError);
      }

      // Combinar respostas individuais com dados extraídos dos formulários completos
      const allResponses: FormResponse[] = [...(responsesData || [])];
      
      // Extrair dados dos formulários completos e convertê-los em formato de resposta
      if (completedData && completedData.length > 0) {
        completedData.forEach((form, formIndex) => {
          if (form.form_data && typeof form.form_data === 'object') {
            const formDataObj = form.form_data as Record<string, any>;
            
            // Extrair dados de cada seção do formulário
            Object.entries(formDataObj).forEach(([sectionKey, sectionData]) => {
              if (sectionData && typeof sectionData === 'object' && !Array.isArray(sectionData)) {
                Object.entries(sectionData as Record<string, any>).forEach(([fieldKey, fieldValue], fieldIndex) => {
                  if (fieldValue !== null && fieldValue !== undefined && fieldValue !== '') {
                     // Criar uma resposta simulada para cada campo
                    allResponses.push({
                      id: `completed-${form.id}-${sectionKey}-${fieldKey}`,
                      field_id: `virtual-${sectionKey}-${fieldKey}`,
                      page_id: `virtual-page-${sectionKey}`,
                      response_value: typeof fieldValue === 'object' ? JSON.stringify(fieldValue) : String(fieldValue),
                      created_at: form.completed_at || new Date().toISOString(),
                      updated_at: form.completed_at || new Date().toISOString(),
                      user_id: form.user_id,
                      form_fields: {
                        label: formatFieldLabel(fieldKey),
                        field_type: 'text' as any,
                        field_order: fieldIndex
                      },
                      form_pages: {
                        title: getSectionTitle(sectionKey),
                        page_number: formIndex + 100 // Usar números altos para distinguir das páginas reais
                      },
                      isFromCompletedForm: true // Flag para identificar origem
                    } as FormResponse);
                  }
                });
              }
            });
          }
        });
      }

      console.log('Total responses (individual + extracted):', allResponses.length);
      console.log('Individual responses:', responsesData?.length || 0);
      console.log('Completed forms:', completedData?.length || 0);
      
      setResponses(allResponses);
      setCompletedForms(completedData || []);

    } catch (error) {
      console.error('Error fetching patient data:', error);
    }
  };

  const handlePatientSelect = (patient: Patient) => {
    setSelectedPatient(patient);
    setExpandedPages(new Set());
    fetchPatientResponses(patient.id);
  };

  const togglePageExpansion = (pageNumber: number) => {
    const newExpanded = new Set(expandedPages);
    if (newExpanded.has(pageNumber)) {
      newExpanded.delete(pageNumber);
    } else {
      newExpanded.add(pageNumber);
    }
    setExpandedPages(newExpanded);
  };

  const exportPatientData = (patient: Patient) => {
    const exportData = {
      paciente: {
        nome: patient.name,
        id: patient.patient_id,
        user_id: patient.user_id,
        data_cadastro: new Date(patient.created_at).toLocaleDateString('pt-BR')
      },
      respostas_individuais: responses.map(response => ({
        pagina: response.form_pages.title,
        numero_pagina: response.form_pages.page_number,
        campo: response.form_fields.label,
        tipo_campo: response.form_fields.field_type,
        resposta: response.response_value,
        data_resposta: new Date(response.created_at).toLocaleDateString('pt-BR')
      })),
      formularios_completos: completedForms.map(form => ({
        dados_completos: form.form_data,
        data_conclusao: new Date(form.completed_at).toLocaleDateString('pt-BR'),
        exportado_em: form.exported_at ? new Date(form.exported_at).toLocaleDateString('pt-BR') : null
      }))
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `respostas_${patient.patient_id}_${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  // Agrupar respostas por página
  const responsesByPage = responses.reduce((acc, response) => {
    const pageNumber = response.form_pages.page_number;
    if (!acc[pageNumber]) {
      acc[pageNumber] = {
        pageTitle: response.form_pages.title,
        responses: []
      };
    }
    acc[pageNumber].responses.push(response);
    return acc;
  }, {} as Record<number, { pageTitle: string; responses: FormResponse[] }>);

  // Calcular estatísticas gerais
  const totalResponses = patients.reduce((sum, patient) => {
    return sum + (patient.user_id ? 1 : 0); // Contagem aproximada
  }, 0);

  const patientsWithData = patients.filter(p => p.user_id).length;
  const patientsWithoutData = patients.filter(p => !p.user_id).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-white text-xl">Carregando dados limpos...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-black/40 backdrop-blur-xl rounded-2xl p-6 border border-white/10">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-bold text-white mb-2">Respostas dos Formulários</h2>
            <p className="text-white/60">Visualize as respostas dos pacientes após limpeza de dados</p>
            <div className="mt-2 text-sm text-white/50">
              Dados consolidados - duplicatas removidas e órfãos associados
            </div>
          </div>
          <Button
            onClick={refreshData}
            disabled={refreshing}
            className="bg-blue-500 hover:bg-blue-600 text-white"
          >
            <RefreshCw size={16} className={`mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Atualizando...' : 'Atualizar'}
          </Button>
        </div>
      </div>

      {/* Estatísticas Gerais */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-black/40 backdrop-blur-xl border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-400">{patients.length}</div>
            <div className="text-white/60 text-sm">Total de Pacientes</div>
          </CardContent>
        </Card>
        <Card className="bg-black/40 backdrop-blur-xl border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-400">{patientsWithData}</div>
            <div className="text-white/60 text-sm">Com Dados</div>
          </CardContent>
        </Card>
        <Card className="bg-black/40 backdrop-blur-xl border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-yellow-400">{patientsWithoutData}</div>
            <div className="text-white/60 text-sm">Sem User ID</div>
          </CardContent>
        </Card>
        <Card className="bg-black/40 backdrop-blur-xl border-white/10">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-purple-400">
              {patients.length > 0 ? Math.round((patientsWithData / patients.length) * 100) : 0}%
            </div>
            <div className="text-white/60 text-sm">Taxa de Dados</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lista de Pacientes */}
        <div className="lg:col-span-1">
          <Card className="bg-black/40 backdrop-blur-xl border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <User size={20} />
                Pacientes ({patients.length})
              </CardTitle>
              <CardDescription className="text-white/60">
                Selecione um paciente para ver suas respostas
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-96 overflow-y-auto">
              {patients.map((patient) => (
                <motion.div
                  key={patient.id}
                  whileHover={{ scale: 1.02 }}
                  className={`p-3 rounded-lg cursor-pointer transition-all border ${
                    selectedPatient?.id === patient.id
                      ? 'bg-blue-500/20 border-blue-400/30'
                      : 'bg-white/5 hover:bg-white/10 border-white/10'
                  }`}
                  onClick={() => handlePatientSelect(patient)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-white font-medium">{patient.name}</span>
                        {patient.user_id ? (
                          <Badge variant="secondary" className="text-xs bg-green-500/20 text-green-400">
                            Ativo
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="text-xs bg-yellow-500/20 text-yellow-400">
                            Sem User ID
                          </Badge>
                        )}
                      </div>
                      <div className="text-white/60 text-sm space-y-1">
                        <div>ID: {patient.patient_id}</div>
                        {patient.user_id && (
                          <div className="text-xs">User: {patient.user_id.substring(0, 8)}...</div>
                        )}
                        <div className="text-xs">
                          Criado: {new Date(patient.created_at).toLocaleDateString('pt-BR')}
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Respostas do Paciente Selecionado */}
        <div className="lg:col-span-2">
          {selectedPatient ? (
            <div className="space-y-4">
              {/* Header do Paciente */}
              <Card className="bg-black/40 backdrop-blur-xl border-white/10">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-white">{selectedPatient.name}</CardTitle>
                      <CardDescription className="text-white/60 space-y-1">
                        <div>ID: {selectedPatient.patient_id}</div>
                        {selectedPatient.user_id ? (
                          <div>User ID: {selectedPatient.user_id}</div>
                        ) : (
                          <div className="text-yellow-400">⚠️ Paciente sem User ID</div>
                        )}
                      </CardDescription>
                    </div>
                    <Button
                      onClick={() => exportPatientData(selectedPatient)}
                      className="bg-green-500 hover:bg-green-600 text-white"
                      disabled={!selectedPatient.user_id}
                    >
                      <Download size={16} className="mr-2" />
                      Exportar Dados
                    </Button>
                  </div>
                </CardHeader>
              </Card>

              {selectedPatient.user_id ? (
                <>
                  {/* Estatísticas */}
                  <div className="grid grid-cols-3 gap-4">
                    <Card className="bg-black/40 backdrop-blur-xl border-white/10">
                      <CardContent className="p-4 text-center">
                        <div className="text-2xl font-bold text-blue-400">{responses.length}</div>
                        <div className="text-white/60 text-sm">Respostas</div>
                      </CardContent>
                    </Card>
                    <Card className="bg-black/40 backdrop-blur-xl border-white/10">
                      <CardContent className="p-4 text-center">
                        <div className="text-2xl font-bold text-green-400">{Object.keys(responsesByPage).length}</div>
                        <div className="text-white/60 text-sm">Páginas Respondidas</div>
                      </CardContent>
                    </Card>
                    <Card className="bg-black/40 backdrop-blur-xl border-white/10">
                      <CardContent className="p-4 text-center">
                        <div className="text-2xl font-bold text-purple-400">{completedForms.length}</div>
                        <div className="text-white/60 text-sm">Formulários Completos</div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Respostas por Página */}
                  {Object.keys(responsesByPage).length > 0 ? (
                    <div className="space-y-4">
                      <h3 className="text-xl font-bold text-white">Respostas por Página</h3>
                      {Object.entries(responsesByPage)
                        .sort(([a], [b]) => parseInt(a) - parseInt(b))
                        .map(([pageNumber, pageData]) => (
                          <Card key={pageNumber} className="bg-black/40 backdrop-blur-xl border-white/10">
                            <CardHeader
                              className="cursor-pointer hover:bg-white/5 transition-colors"
                              onClick={() => togglePageExpansion(parseInt(pageNumber))}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  {expandedPages.has(parseInt(pageNumber)) ? (
                                    <ChevronDown size={20} className="text-white/60" />
                                  ) : (
                                    <ChevronRight size={20} className="text-white/60" />
                                  )}
                                  <div>
                                    <CardTitle className="text-white">
                                      Página {pageNumber}: {pageData.pageTitle}
                                    </CardTitle>
                                    <CardDescription className="text-white/60">
                                      {pageData.responses.length} respostas
                                    </CardDescription>
                                  </div>
                                </div>
                              </div>
                            </CardHeader>
                            
                            {expandedPages.has(parseInt(pageNumber)) && (
                              <CardContent>
                                <div className="space-y-3">
                                  {pageData.responses
                                    .sort((a, b) => a.form_fields.field_order - b.form_fields.field_order)
                                    .map((response) => (
                                       <div
                                         key={response.id}
                                         className={`p-3 rounded-lg border ${
                                           response.isFromCompletedForm 
                                             ? 'bg-blue-500/10 border-blue-400/20' 
                                             : 'bg-white/5 border-white/10'
                                         }`}
                                       >
                                         <div className="flex justify-between items-start">
                                           <div className="flex-1">
                                             <div className="flex items-center gap-2 mb-1">
                                               <span className="text-white/80 font-medium">
                                                 {response.form_fields.label}
                                               </span>
                                               {response.isFromCompletedForm && (
                                                 <Badge variant="secondary" className="text-xs bg-blue-500/20 text-blue-400">
                                                   Formulário Completo
                                                 </Badge>
                                               )}
                                             </div>
                                             <div className="text-white/60 text-sm mb-2">
                                               Tipo: {response.form_fields.field_type}
                                             </div>
                                             <div className="text-white bg-white/10 p-2 rounded">
                                               {response.response_value}
                                             </div>
                                           </div>
                                           <div className="text-white/40 text-xs ml-4">
                                             {new Date(response.created_at).toLocaleString('pt-BR')}
                                           </div>
                                         </div>
                                       </div>
                                    ))}
                                </div>
                              </CardContent>
                            )}
                          </Card>
                        ))}
                    </div>
                  ) : (
                    <Card className="bg-black/40 backdrop-blur-xl border-white/10">
                      <CardContent className="p-8 text-center">
                        <FileText className="mx-auto h-12 w-12 text-white/30 mb-4" />
                        <h3 className="text-lg font-medium text-white/60 mb-2">
                          Nenhuma resposta encontrada
                        </h3>
                        <p className="text-white/40">
                          Este paciente ainda não respondeu nenhum formulário.
                        </p>
                      </CardContent>
                    </Card>
                  )}

                  {/* Formulários Completos */}
                  {completedForms.length > 0 && (
                    <div className="space-y-4">
                      <h3 className="text-xl font-bold text-white">Formulários Completos</h3>
                      {completedForms.map((form) => (
                        <Card key={form.id} className="bg-black/40 backdrop-blur-xl border-white/10">
                          <CardContent className="p-4">
                            <div className="flex justify-between items-center">
                              <div>
                                <div className="text-white font-medium">Formulário Completo</div>
                                <div className="text-white/60 text-sm">
                                  Concluído em: {new Date(form.completed_at).toLocaleString('pt-BR')}
                                </div>
                                {form.exported_at && (
                                  <div className="text-green-400 text-sm">
                                    Exportado em: {new Date(form.exported_at).toLocaleString('pt-BR')}
                                  </div>
                                )}
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  const dataStr = JSON.stringify(form.form_data, null, 2);
                                  const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
                                  const linkElement = document.createElement('a');
                                  linkElement.setAttribute('href', dataUri);
                                  linkElement.setAttribute('download', `formulario_completo_${form.id}.json`);
                                  linkElement.click();
                                }}
                                className="border-white/20 text-white hover:bg-white/10"
                              >
                                <Eye size={16} className="mr-2" />
                                Ver Completo
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <Card className="bg-black/40 backdrop-blur-xl border-white/10">
                  <CardContent className="p-8 text-center">
                    <FileText className="mx-auto h-12 w-12 text-yellow-400 mb-4" />
                    <h3 className="text-lg font-medium text-white/60 mb-2">
                      Paciente sem dados de formulário
                    </h3>
                    <p className="text-white/40">
                      Este paciente não possui User ID associado, portanto não há dados de formulário disponíveis.
                      Pode ter sido criado manualmente no painel administrativo.
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          ) : (
            <Card className="bg-black/40 backdrop-blur-xl border-white/10">
              <CardContent className="p-8 text-center">
                <User className="mx-auto h-12 w-12 text-white/30 mb-4" />
                <h3 className="text-lg font-medium text-white/60 mb-2">
                  Selecione um paciente
                </h3>
                <p className="text-white/40">
                  Escolha um paciente da lista para visualizar suas respostas.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
