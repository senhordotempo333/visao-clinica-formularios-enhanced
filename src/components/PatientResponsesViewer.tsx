
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { User, FileText, Calendar, Download, Eye, ChevronDown, ChevronRight, AlertTriangle, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface PatientStats {
  totalResponses: number;
  completedForms: number;
  pagesResponded: number;
  lastActivity: string | null;
  associatedUserIds: string[];
}

interface Patient {
  id: string;
  name: string;
  patient_id: string;
  user_id: string | null;
  created_at: string;
  stats?: PatientStats;
}

interface FormResponse {
  id: string;
  field_id: string;
  page_id: string;
  response_value: string;
  created_at: string;
  user_id: string;
  form_fields: {
    label: string;
    field_type: string;
    field_order: number;
  };
  form_pages: {
    title: string;
    page_number: number;
  };
}

interface CompletedForm {
  id: string;
  form_data: any;
  completed_at: string;
  exported_at: string | null;
  user_id: string;
}

export const PatientResponsesViewer = () => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [responses, setResponses] = useState<FormResponse[]>([]);
  const [completedForms, setCompletedForms] = useState<CompletedForm[]>([]);
  const [patientStats, setPatientStats] = useState<PatientStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedPages, setExpandedPages] = useState<Set<number>>(new Set());

  useEffect(() => {
    fetchPatientsWithStats();
  }, []);

  const fetchPatientsWithStats = async () => {
    try {
      console.log('Fetching patients with comprehensive stats...');
      
      // Buscar todos os pacientes únicos por patient_id (consolidados)
      const { data: patientsData, error: patientsError } = await supabase
        .from('profiles')
        .select('*')
        .eq('type', 'patient')
        .order('created_at', { ascending: false });

      if (patientsError) {
        console.error('Error fetching patients:', patientsError);
        return;
      }

      console.log('All patients found:', patientsData);

      // Consolidar pacientes por patient_id (remover duplicatas na interface)
      const uniquePatients = new Map();
      
      (patientsData || []).forEach(patient => {
        if (patient.patient_id) {
          const existing = uniquePatients.get(patient.patient_id);
          if (!existing || (patient.user_id && !existing.user_id)) {
            // Preferir o paciente com user_id ou o mais recente
            uniquePatients.set(patient.patient_id, patient);
          }
        }
      });

      const consolidatedPatients = Array.from(uniquePatients.values());
      console.log('Consolidated patients:', consolidatedPatients);

      // Para cada paciente consolidado, calcular estatísticas abrangentes
      const patientsWithStats = await Promise.all(
        consolidatedPatients.map(async (patient) => {
          const stats = await calculateComprehensivePatientStats(patient);
          return {
            ...patient,
            stats
          };
        })
      );

      setPatients(patientsWithStats);
    } catch (error) {
      console.error('Error in fetchPatientsWithStats:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateComprehensivePatientStats = async (patient: Patient) => {
    try {
      console.log('Calculating comprehensive stats for patient:', patient.patient_id);

      // Buscar TODOS os user_ids associados a este patient_id
      const { data: allProfilesForPatient } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('patient_id', patient.patient_id)
        .not('user_id', 'is', null);

      const associatedUserIds = allProfilesForPatient?.map(p => p.user_id).filter(Boolean) || [];
      console.log('Associated user_ids for', patient.patient_id, ':', associatedUserIds);

      if (associatedUserIds.length === 0) {
        return {
          totalResponses: 0,
          completedForms: 0,
          pagesResponded: 0,
          lastActivity: null,
          associatedUserIds: []
        };
      }

      // Buscar respostas de TODOS os user_ids associados
      const { data: responsesData } = await supabase
        .from('form_responses')
        .select('*')
        .in('user_id', associatedUserIds);

      // Buscar formulários completos de TODOS os user_ids associados
      const { data: completedData } = await supabase
        .from('completed_forms')
        .select('*')
        .in('user_id', associatedUserIds);

      // Buscar também respostas órfãs que possam conter o nome do paciente
      const { data: orphanResponses } = await supabase
        .from('form_responses')
        .select(`
          *,
          form_fields!inner (
            label,
            field_type
          )
        `)
        .is('user_id', null)
        .ilike('response_value', `%${patient.name}%`);

      console.log('Responses found:', (responsesData?.length || 0));
      console.log('Completed forms found:', (completedData?.length || 0));
      console.log('Orphan responses with name match:', (orphanResponses?.length || 0));

      // Calcular páginas únicas respondidas
      const uniquePages = new Set([
        ...(responsesData?.map(r => r.page_id) || []),
        ...(orphanResponses?.map(r => r.page_id) || [])
      ].filter(Boolean));

      // Encontrar última atividade
      const allDates = [
        ...(responsesData?.map(r => r.created_at) || []),
        ...(completedData?.map(f => f.completed_at) || []),
        ...(orphanResponses?.map(r => r.created_at) || [])
      ].filter(Boolean).sort().reverse();

      return {
        totalResponses: (responsesData?.length || 0) + (orphanResponses?.length || 0),
        completedForms: completedData?.length || 0,
        pagesResponded: uniquePages.size,
        lastActivity: allDates[0] || null,
        associatedUserIds
      };
    } catch (error) {
      console.error('Error calculating comprehensive stats for patient:', patient.patient_id, error);
      return {
        totalResponses: 0,
        completedForms: 0,
        pagesResponded: 0,
        lastActivity: null,
        associatedUserIds: []
      };
    }
  };

  const fetchComprehensivePatientData = async (patient: Patient) => {
    try {
      console.log('Fetching comprehensive data for patient:', patient.patient_id);
      
      // Buscar TODOS os user_ids associados a este patient_id
      const { data: allProfilesForPatient } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('patient_id', patient.patient_id)
        .not('user_id', 'is', null);

      const associatedUserIds = allProfilesForPatient?.map(p => p.user_id).filter(Boolean) || [];
      console.log('Fetching data for user_ids:', associatedUserIds);

      if (associatedUserIds.length === 0) {
        console.log('No user_ids found for patient, checking orphan data...');
        setResponses([]);
        setCompletedForms([]);
        setPatientStats({
          totalResponses: 0,
          completedForms: 0,
          pagesResponded: 0,
          lastActivity: null,
          associatedUserIds: []
        });
        return;
      }

      // Buscar respostas com detalhes dos campos e páginas para TODOS os user_ids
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
        .in('user_id', associatedUserIds)
        .order('created_at', { ascending: true });

      if (responsesError) {
        console.error('Error fetching responses:', responsesError);
      } else {
        console.log('Comprehensive responses found:', responsesData?.length || 0);
        setResponses(responsesData || []);
      }

      // Buscar formulários completos para TODOS os user_ids
      const { data: completedData, error: completedError } = await supabase
        .from('completed_forms')
        .select('*')
        .in('user_id', associatedUserIds)
        .order('completed_at', { ascending: false });

      if (completedError) {
        console.error('Error fetching completed forms:', completedError);
      } else {
        console.log('Comprehensive completed forms found:', completedData?.length || 0);
        setCompletedForms(completedData || []);
      }

      // Buscar também respostas órfãs que possam ser deste paciente
      const { data: orphanResponses } = await supabase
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
        .is('user_id', null)
        .ilike('response_value', `%${patient.name}%`);

      console.log('Orphan responses with name match:', orphanResponses?.length || 0);

      // Combinar respostas associadas e órfãs
      const allResponses = [
        ...(responsesData || []),
        ...(orphanResponses || [])
      ];

      setResponses(allResponses);

      // Calcular estatísticas detalhadas
      const stats = await calculateComprehensivePatientStats(patient);
      setPatientStats(stats);

    } catch (error) {
      console.error('Error fetching comprehensive patient data:', error);
    }
  };

  const handlePatientSelect = (patient: Patient) => {
    setSelectedPatient(patient);
    setExpandedPages(new Set());
    fetchComprehensivePatientData(patient);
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
        data_cadastro: new Date(patient.created_at).toLocaleDateString('pt-BR'),
        estatisticas: patientStats,
        user_ids_associados: patientStats?.associatedUserIds || []
      },
      respostas_individuais: responses.map(response => ({
        pagina: response.form_pages.title,
        numero_pagina: response.form_pages.page_number,
        campo: response.form_fields.label,
        tipo_campo: response.form_fields.field_type,
        resposta: response.response_value,
        user_id_origem: response.user_id,
        data_resposta: new Date(response.created_at).toLocaleDateString('pt-BR')
      })),
      formularios_completos: completedForms.map(form => ({
        dados_completos: form.form_data,
        user_id_origem: form.user_id,
        data_conclusao: new Date(form.completed_at).toLocaleDateString('pt-BR'),
        exportado_em: form.exported_at ? new Date(form.exported_at).toLocaleDateString('pt-BR') : null
      }))
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `respostas_completas_${patient.patient_id}_${new Date().toISOString().split('T')[0]}.json`;
    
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-white text-xl">Carregando dados consolidados...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-black/40 backdrop-blur-xl rounded-2xl p-6 border border-white/10">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-bold text-white mb-2">Respostas Consolidadas por Paciente</h2>
            <p className="text-white/60">Análise completa incluindo todos os user_ids associados ao mesmo paciente</p>
            <div className="mt-2 text-sm text-white/50">
              Dados consolidados - mostra TODAS as respostas de um paciente, independente do user_id
            </div>
          </div>
          <Button
            onClick={fetchPatientsWithStats}
            className="bg-blue-500 hover:bg-blue-600 text-white"
            disabled={loading}
          >
            <RefreshCw size={16} className="mr-2" />
            Recarregar
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lista de Pacientes Consolidados */}
        <div className="lg:col-span-1">
          <Card className="bg-black/40 backdrop-blur-xl border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <User size={20} />
                Pacientes Únicos ({patients.length})
              </CardTitle>
              <CardDescription className="text-white/60">
                Lista consolidada - sem duplicatas
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-96 overflow-y-auto">
              {patients.map((patient) => (
                <motion.div
                  key={patient.patient_id}
                  whileHover={{ scale: 1.02 }}
                  className={`p-3 rounded-lg cursor-pointer transition-all border ${
                    selectedPatient?.patient_id === patient.patient_id
                      ? 'bg-blue-500/20 border-blue-400/30'
                      : 'bg-white/5 hover:bg-white/10 border-white/10'
                  }`}
                  onClick={() => handlePatientSelect(patient)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-white font-medium">{patient.name}</span>
                        {!patient.user_id && (
                          <Badge variant="secondary" className="text-xs bg-yellow-500/20 text-yellow-400">
                            Sem User ID
                          </Badge>
                        )}
                        {patient.stats && patient.stats.associatedUserIds.length > 1 && (
                          <Badge variant="secondary" className="text-xs bg-purple-500/20 text-purple-400">
                            {patient.stats.associatedUserIds.length} IDs
                          </Badge>
                        )}
                      </div>
                      <div className="text-white/60 text-sm space-y-1">
                        <div>ID: {patient.patient_id}</div>
                        {patient.user_id && (
                          <div className="text-xs">User: {patient.user_id.substring(0, 8)}...</div>
                        )}
                      </div>
                      
                      {/* Estatísticas consolidadas */}
                      {patient.stats && (
                        <div className="mt-2 grid grid-cols-3 gap-1 text-xs">
                          <div className="text-center">
                            <div className="text-blue-400 font-bold">{patient.stats.totalResponses}</div>
                            <div className="text-white/50">Respostas</div>
                          </div>
                          <div className="text-center">
                            <div className="text-green-400 font-bold">{patient.stats.completedForms}</div>
                            <div className="text-white/50">Completos</div>
                          </div>
                          <div className="text-center">
                            <div className="text-purple-400 font-bold">{patient.stats.pagesResponded}</div>
                            <div className="text-white/50">Páginas</div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Área de Detalhes do Paciente */}
        <div className="lg:col-span-2">
          {selectedPatient ? (
            <div className="space-y-4">
              {/* Header do Paciente */}
              <Card className="bg-black/40 backdrop-blur-xl border-white/10">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-white flex items-center gap-2">
                        {selectedPatient.name}
                        {!selectedPatient.user_id && (
                          <AlertTriangle size={16} className="text-yellow-400" />
                        )}
                        {patientStats && patientStats.associatedUserIds.length > 1 && (
                          <Badge variant="secondary" className="text-xs bg-purple-500/20 text-purple-400">
                            Dados Consolidados
                          </Badge>
                        )}
                      </CardTitle>
                      <CardDescription className="text-white/60 space-y-1">
                        <div>ID: {selectedPatient.patient_id}</div>
                        {selectedPatient.user_id ? (
                          <div>User ID Principal: {selectedPatient.user_id}</div>
                        ) : (
                          <div className="text-yellow-400">⚠️ Sem User ID principal</div>
                        )}
                        {patientStats && patientStats.associatedUserIds.length > 0 && (
                          <div>User IDs Associados: {patientStats.associatedUserIds.length}</div>
                        )}
                        <div>Cadastrado: {new Date(selectedPatient.created_at).toLocaleString('pt-BR')}</div>
                        {patientStats?.lastActivity && (
                          <div>Última atividade: {new Date(patientStats.lastActivity).toLocaleString('pt-BR')}</div>
                        )}
                      </CardDescription>
                    </div>
                    <Button
                      onClick={() => exportPatientData(selectedPatient)}
                      className="bg-green-500 hover:bg-green-600 text-white"
                    >
                      <Download size={16} className="mr-2" />
                      Exportar Tudo
                    </Button>
                  </div>
                </CardHeader>
              </Card>

              {/* Estatísticas Consolidadas */}
              {patientStats && (
                <div className="grid grid-cols-4 gap-4">
                  <Card className="bg-black/40 backdrop-blur-xl border-white/10">
                    <CardContent className="p-4 text-center">
                      <div className="text-2xl font-bold text-blue-400">{patientStats.totalResponses}</div>
                      <div className="text-white/60 text-sm">Total de Respostas</div>
                      <div className="text-white/40 text-xs mt-1">Todas as fontes</div>
                    </CardContent>
                  </Card>
                  <Card className="bg-black/40 backdrop-blur-xl border-white/10">
                    <CardContent className="p-4 text-center">
                      <div className="text-2xl font-bold text-green-400">{patientStats.completedForms}</div>
                      <div className="text-white/60 text-sm">Formulários Completos</div>
                    </CardContent>
                  </Card>
                  <Card className="bg-black/40 backdrop-blur-xl border-white/10">
                    <CardContent className="p-4 text-center">
                      <div className="text-2xl font-bold text-purple-400">{patientStats.pagesResponded}</div>
                      <div className="text-white/60 text-sm">Páginas Respondidas</div>
                    </CardContent>
                  </Card>
                  <Card className="bg-black/40 backdrop-blur-xl border-white/10">
                    <CardContent className="p-4 text-center">
                      <div className="text-2xl font-bold text-yellow-400">
                        {patientStats.associatedUserIds.length}
                      </div>
                      <div className="text-white/60 text-sm">User IDs Únicos</div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Conteúdo das Respostas Consolidadas */}
              {Object.keys(responsesByPage).length > 0 ? (
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-white">
                    Todas as Respostas por Página ({responses.length} total)
                  </h3>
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
                                  {pageData.responses.length} respostas de múltiplas fontes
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
                                    className="p-3 bg-white/5 rounded-lg border border-white/10"
                                  >
                                    <div className="flex justify-between items-start">
                                      <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                          <div className="text-white/80 font-medium">
                                            {response.form_fields.label}
                                          </div>
                                          {response.user_id && (
                                            <Badge variant="secondary" className="text-xs bg-blue-500/20 text-blue-400">
                                              {response.user_id.substring(0, 8)}...
                                            </Badge>
                                          )}
                                          {!response.user_id && (
                                            <Badge variant="secondary" className="text-xs bg-red-500/20 text-red-400">
                                              Órfão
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
                      Este paciente não possui respostas associadas em nenhum user_id.
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Formulários Completos Consolidados */}
              {completedForms.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-white">
                    Formulários Completos Consolidados ({completedForms.length})
                  </h3>
                  {completedForms.map((form) => (
                    <Card key={form.id} className="bg-black/40 backdrop-blur-xl border-white/10">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-center">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <div className="text-white font-medium">Formulário Completo</div>
                              <Badge variant="secondary" className="text-xs bg-green-500/20 text-green-400">
                                {form.user_id.substring(0, 8)}...
                              </Badge>
                            </div>
                            <div className="text-white/60 text-sm">
                              Concluído: {new Date(form.completed_at).toLocaleString('pt-BR')}
                            </div>
                            {form.exported_at && (
                              <div className="text-green-400 text-sm">
                                Exportado: {new Date(form.exported_at).toLocaleString('pt-BR')}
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
                            Ver JSON
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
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
                  Escolha um paciente da lista para ver TODAS as suas respostas consolidadas.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
