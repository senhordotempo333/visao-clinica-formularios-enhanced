
import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, FileText, BarChart3, Settings, Eye, CheckCircle } from "lucide-react";
import { PatientManager } from "./PatientManager";
import { FormViewer } from "./FormViewer";
import { FormResponsesViewer } from "./FormResponsesViewer";
import { CompletedFormsViewer } from "./CompletedFormsViewer";
import { PatientResponsesViewer } from "./PatientResponsesViewer";
import { supabase } from "@/integrations/supabase/client";

interface User {
  id: string;
  type: 'admin' | 'patient';
  name?: string;
}

interface Patient {
  id: string;
  user_id?: string;
  name: string;
  patient_id: string;
  created_at: string;
  updated_at: string;
}

interface AdminDashboardProps {
  user: User;
  onLogout: () => void;
}

export const AdminDashboard = ({ user, onLogout }: AdminDashboardProps) => {
  const [activeTab, setActiveTab] = useState("overview");
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPatients = async () => {
    try {
      console.log('Fetching patients...');
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('type', 'patient')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching patients:', error);
        return;
      }

      console.log('Patients fetched:', data);
      setPatients(data || []);
    } catch (error) {
      console.error('Error in fetchPatients:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const stats = [
    { label: "Total de Pacientes", value: patients.length.toString(), icon: Users, color: "text-blue-400" },
    { label: "Formulários Completos", value: "8", icon: CheckCircle, color: "text-green-400" },
    { label: "Respostas Parciais", value: "23", icon: FileText, color: "text-yellow-400" },
    { label: "Taxa de Conclusão", value: "68%", icon: BarChart3, color: "text-purple-400" },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-black/40 backdrop-blur-xl rounded-2xl p-6 border border-white/10 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">AppDaVisão</h1>
              <p className="text-white/60">Painel Administrativo</p>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-white/60">Bem-vindo, {user.name || 'Administrador'}</span>
              <Button 
                variant="outline" 
                className="border-white/20 text-white hover:bg-white/10"
                onClick={onLogout}
              >
                <Settings size={16} className="mr-2" />
                Sair
              </Button>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-6 bg-black/40 backdrop-blur-xl border border-white/10">
            <TabsTrigger value="overview" className="text-white data-[state=active]:bg-blue-500/20">
              <BarChart3 size={16} className="mr-2" />
              Visão Geral
            </TabsTrigger>
            <TabsTrigger value="patients" className="text-white data-[state=active]:bg-blue-500/20">
              <Users size={16} className="mr-2" />
              Pacientes
            </TabsTrigger>
            <TabsTrigger value="forms" className="text-white data-[state=active]:bg-blue-500/20">
              <FileText size={16} className="mr-2" />
              Formulários
            </TabsTrigger>
            <TabsTrigger value="responses" className="text-white data-[state=active]:bg-blue-500/20">
              <Eye size={16} className="mr-2" />
              Respostas
            </TabsTrigger>
            <TabsTrigger value="completed" className="text-white data-[state=active]:bg-blue-500/20">
              <CheckCircle size={16} className="mr-2" />
              Completos
            </TabsTrigger>
            <TabsTrigger value="detailed" className="text-white data-[state=active]:bg-blue-500/20">
              <FileText size={16} className="mr-2" />
              Detalhado
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {stats.map((stat, index) => (
                <Card key={index} className="bg-black/40 backdrop-blur-xl border-white/10">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-white/60 text-sm">{stat.label}</p>
                        <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
                      </div>
                      <stat.icon className={`h-8 w-8 ${stat.color}`} />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Card className="bg-black/40 backdrop-blur-xl border-white/10">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Users size={20} />
                    Gerenciamento de Pacientes
                  </CardTitle>
                  <CardDescription className="text-white/60">
                    Crie e gerencie os pacientes do sistema
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button 
                    onClick={() => setActiveTab("patients")}
                    className="w-full bg-blue-500 hover:bg-blue-600"
                  >
                    Gerenciar Pacientes
                  </Button>
                </CardContent>
              </Card>

              <Card className="bg-black/40 backdrop-blur-xl border-white/10">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Eye size={20} />
                    Visualizar Respostas
                  </CardTitle>
                  <CardDescription className="text-white/60">
                    Veja as respostas dos pacientes aos formulários
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button 
                    onClick={() => setActiveTab("responses")}
                    className="w-full bg-green-500 hover:bg-green-600"
                  >
                    Ver Respostas
                  </Button>
                </CardContent>
              </Card>

              <Card className="bg-black/40 backdrop-blur-xl border-white/10">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <CheckCircle size={20} />
                    Formulários Completos
                  </CardTitle>
                  <CardDescription className="text-white/60">
                    Visualize formulários finalizados
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button 
                    onClick={() => setActiveTab("completed")}
                    className="w-full bg-purple-500 hover:bg-purple-600"
                  >
                    Ver Completos
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Patients Tab */}
          <TabsContent value="patients">
            <PatientManager patients={patients} onPatientsUpdate={fetchPatients} />
          </TabsContent>

          {/* Forms Tab */}
          <TabsContent value="forms">
            <FormViewer />
          </TabsContent>

          {/* Responses Tab */}
          <TabsContent value="responses">
            <FormResponsesViewer />
          </TabsContent>

          {/* Completed Forms Tab */}
          <TabsContent value="completed">
            <CompletedFormsViewer />
          </TabsContent>

          {/* Detailed Responses Tab */}
          <TabsContent value="detailed">
            <PatientResponsesViewer />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};
