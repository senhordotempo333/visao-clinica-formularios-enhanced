
import { useState } from "react";
import { motion } from "framer-motion";
import { Users, Plus, FileText, Download, Trash2, Edit, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Patient {
  id: string;
  user_id?: string;
  name: string;
  patient_id: string;
  created_at: string;
  updated_at: string;
}

interface PatientManagerProps {
  patients: Patient[];
  onPatientsUpdate: () => void;
}

export const PatientManager = ({ patients, onPatientsUpdate }: PatientManagerProps) => {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newPatientName, setNewPatientName] = useState('');
  const [creating, setCreating] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [editName, setEditName] = useState('');

  const generatePatientId = (): string => {
    return Math.random().toString(36).substr(2, 8).toUpperCase();
  };

  const createPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatientName.trim()) return;

    setCreating(true);
    try {
      const patientId = generatePatientId();
      
      console.log('Creating patient with data:', {
        name: newPatientName.trim(),
        type: 'patient',
        patient_id: patientId
      });

      const { data, error } = await supabase
        .from('profiles')
        .insert({
          name: newPatientName.trim(),
          type: 'patient',
          patient_id: patientId
        })
        .select()
        .single();

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      console.log('Patient created successfully:', data);
      onPatientsUpdate();
      setNewPatientName('');
      setShowCreateForm(false);
      alert('Paciente criado com sucesso!');
      
    } catch (error: any) {
      console.error('Error creating patient:', error);
      alert(`Erro ao criar paciente: ${error.message || 'Tente novamente.'}`);
    } finally {
      setCreating(false);
    }
  };

  const updatePatient = async (patient: Patient) => {
    if (!editName.trim()) return;

    try {
      console.log('Updating patient:', patient.id, 'with name:', editName.trim());
      
      const { error } = await supabase
        .from('profiles')
        .update({ name: editName.trim() })
        .eq('id', patient.id);

      if (error) {
        console.error('Supabase update error:', error);
        throw error;
      }

      console.log('Patient updated successfully');
      onPatientsUpdate();
      setEditingPatient(null);
      setEditName('');
      alert('Paciente atualizado com sucesso!');
    } catch (error: any) {
      console.error('Error updating patient:', error);
      alert(`Erro ao atualizar paciente: ${error.message || 'Tente novamente.'}`);
    }
  };

  const deletePatient = async (patient: Patient) => {
    if (!confirm(`Tem certeza que deseja excluir o paciente ${patient.name}?`)) return;

    try {
      console.log('Deleting patient:', patient.id);
      
      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', patient.id);

      if (error) {
        console.error('Supabase delete error:', error);
        throw error;
      }

      console.log('Patient deleted successfully');
      onPatientsUpdate();
      alert('Paciente excluído com sucesso!');
    } catch (error: any) {
      console.error('Error deleting patient:', error);
      alert(`Erro ao excluir paciente: ${error.message || 'Tente novamente.'}`);
    }
  };

  const handleViewPatient = (patient: Patient) => {
    console.log('View patient:', patient);
    alert(`Visualizando dados do paciente: ${patient.name}\nID: ${patient.patient_id}\n\n(Funcionalidade será implementada em versão futura)`);
  };

  const handleExportPatient = (patient: Patient) => {
    console.log('Export patient:', patient);
    
    // Criar dados de exemplo para exportação
    const exportData = {
      nome: patient.name,
      id_paciente: patient.patient_id,
      data_criacao: new Date(patient.created_at).toLocaleDateString('pt-BR'),
      data_atualizacao: new Date(patient.updated_at).toLocaleDateString('pt-BR')
    };
    
    // Criar e baixar arquivo JSON
    const dataStr = JSON.stringify(exportData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `paciente_${patient.patient_id}_${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-black/40 backdrop-blur-xl rounded-2xl p-6 border border-white/10">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-white mb-2">Gerenciamento de Pacientes</h2>
            <p className="text-white/60">Crie e gerencie os pacientes do sistema</p>
          </div>
          <button
            onClick={() => setShowCreateForm(true)}
            className="flex items-center px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
          >
            <Plus size={20} className="mr-2" />
            Novo Paciente
          </button>
        </div>
      </div>

      {/* Create Patient Form */}
      {showCreateForm && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-black/40 backdrop-blur-xl rounded-2xl p-6 border border-white/10"
        >
          <h3 className="text-xl font-bold text-white mb-4">Criar Novo Paciente</h3>
          <form onSubmit={createPatient} className="space-y-4">
            <div>
              <label className="block text-white/80 text-sm font-medium mb-2">
                Nome do Paciente
              </label>
              <input
                type="text"
                value={newPatientName}
                onChange={(e) => setNewPatientName(e.target.value)}
                placeholder="Digite o nome completo do paciente"
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20"
                required
              />
            </div>
            <div className="flex space-x-4">
              <button
                type="submit"
                disabled={creating}
                className="px-6 py-2 bg-green-500 hover:bg-green-600 disabled:bg-green-500/50 text-white rounded-lg transition-colors"
              >
                {creating ? 'Criando...' : 'Criar Paciente'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  setNewPatientName('');
                }}
                className="px-6 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                Cancelar
              </button>
            </div>
          </form>
        </motion.div>
      )}

      {/* Patients List */}
      <div className="bg-black/40 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10">
          <h3 className="text-xl font-bold text-white">
            Pacientes Cadastrados ({patients.length})
          </h3>
        </div>

        <div className="divide-y divide-white/10">
          {patients.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <Users className="mx-auto h-12 w-12 text-white/30 mb-4" />
              <h3 className="text-lg font-medium text-white/60 mb-2">Nenhum paciente cadastrado</h3>
              <p className="text-white/40">
                Comece criando o primeiro paciente clicando no botão "Novo Paciente".
              </p>
            </div>
          ) : (
            patients.map((patient) => (
              <motion.div
                key={patient.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="px-6 py-4 hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    {editingPatient?.id === patient.id ? (
                      <div className="flex items-center space-x-4">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="px-3 py-1 bg-white/10 border border-white/20 rounded text-white text-sm"
                          autoFocus
                        />
                        <button
                          onClick={() => updatePatient(patient)}
                          className="p-1 text-green-400 hover:text-green-300"
                        >
                          <FileText size={16} />
                        </button>
                        <button
                          onClick={() => {
                            setEditingPatient(null);
                            setEditName('');
                          }}
                          className="p-1 text-red-400 hover:text-red-300"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <h4 className="text-lg font-medium text-white">{patient.name}</h4>
                        <div className="flex items-center space-x-4 mt-1">
                          <p className="text-sm text-blue-200">ID: {patient.patient_id}</p>
                          <p className="text-xs text-white/40">
                            Criado em: {new Date(patient.created_at).toLocaleDateString('pt-BR')}
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                  
                  {editingPatient?.id !== patient.id && (
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => {
                          setEditingPatient(patient);
                          setEditName(patient.name);
                        }}
                        className="p-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-200 rounded-lg transition-colors"
                        title="Editar paciente"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleViewPatient(patient)}
                        className="p-2 bg-green-500/20 hover:bg-green-500/30 text-green-200 rounded-lg transition-colors"
                        title="Ver respostas"
                      >
                        <FileText size={16} />
                      </button>
                      <button
                        onClick={() => handleExportPatient(patient)}
                        className="p-2 bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 rounded-lg transition-colors"
                        title="Exportar dados"
                      >
                        <Download size={16} />
                      </button>
                      <button
                        onClick={() => deletePatient(patient)}
                        className="p-2 bg-red-500/20 hover:bg-red-500/30 text-red-200 rounded-lg transition-colors"
                        title="Excluir paciente"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
