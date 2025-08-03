import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SimplifiedHeader } from "@/components/ui/simplified-header";
import { FormPage } from "@/components/FormPage";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft,
  Save,
  Check,
} from "lucide-react";

interface User {
  id: string;
  type: 'admin' | 'patient';
  name?: string;
}

interface PatientFormProps {
  user: User;
  onLogout: () => void;
}

interface FormField {
  id: string;
  field_order: number;
  field_type: string;
  label: string;
  required?: boolean;
  placeholder?: string;
  options?: any;
}

interface PageData {
  id: string;
  page_number: number;
  title: string;
  description: string;
  fields: FormField[];
}

export const PatientForm = ({ user, onLogout }: PatientFormProps) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [completedPages, setCompletedPages] = useState<number[]>([]);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [formPages, setFormPages] = useState<PageData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showActionButtons, setShowActionButtons] = useState(true);
  const [savingButton, setSavingButton] = useState<string | null>(null);
  
  const { signOut, profile } = useAuth();
  const { toast } = useToast();

  // Get the proper user_id for database operations
  const getUserId = () => {
    if (profile?.user_id) {
      return profile.user_id;
    }
    // Fallback: for custom auth sessions, use the profile id or user id
    return profile?.id || user.id;
  };

  useEffect(() => {
    fetchFormData();
    fetchUserProgress();
  }, []);

  const fetchFormData = async () => {
    try {
      console.log('Fetching form data...');
      
      // Fetch form pages
      const { data: pagesData, error: pagesError } = await supabase
        .from('form_pages')
        .select('*')
        .order('page_number');

      if (pagesError) {
        console.error('Error fetching pages:', pagesError);
        throw pagesError;
      }

      console.log('Form pages fetched:', pagesData?.length);

      // Fetch form fields for each page
      const pagesWithFields = await Promise.all(
        (pagesData || []).map(async (page) => {
          const { data: fieldsData, error: fieldsError } = await supabase
            .from('form_fields')
            .select('*')
            .eq('page_id', page.id)
            .order('field_order');

          if (fieldsError) {
            console.error('Error fetching fields for page', page.id, ':', fieldsError);
            throw fieldsError;
          }

          return {
            ...page,
            fields: fieldsData || []
          };
        })
      );

      console.log('Pages with fields:', pagesWithFields.length);
      setFormPages(pagesWithFields);
    } catch (error) {
      console.error('Error fetching form data:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar dados do formulário. Tente recarregar a página.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchUserProgress = async () => {
    try {
      const userId = getUserId();
      console.log('Fetching user progress for user_id:', userId);

      if (!userId) {
        console.log('No user_id available, skipping progress fetch');
        return;
      }

      // Fetch completed pages
      const { data: completedData, error: completedError } = await supabase
        .from('page_completion')
        .select('page_id, form_pages!inner(page_number)')
        .eq('user_id', userId);

      if (completedError) {
        console.error('Error fetching completed pages:', completedError);
      } else {
        const completed = (completedData || []).map((item: any) => 
          item.form_pages.page_number
        );
        console.log('Completed pages:', completed);
        setCompletedPages(completed);
      }

      // Fetch saved responses
      const { data: responsesData, error: responsesError } = await supabase
        .from('form_responses')
        .select('field_id, response_value, form_fields!inner(field_order), form_pages!inner(page_number)')
        .eq('user_id', userId);

      if (responsesError) {
        console.error('Error fetching responses:', responsesError);
      } else {
        // Structure responses by page
        const structuredResponses: Record<string, any> = {};
        (responsesData || []).forEach((response: any) => {
          const pageKey = `page_${response.form_pages.page_number}`;
          const fieldKey = `field_${response.form_fields.field_order}`;
          
          if (!structuredResponses[pageKey]) {
            structuredResponses[pageKey] = {};
          }
          
          // Parse response value - handle JSON arrays for checkboxes
          let responseValue = response.response_value;
          try {
            // Try to parse as JSON for arrays (checkbox responses)
            const parsed = JSON.parse(response.response_value);
            if (Array.isArray(parsed)) {
              responseValue = parsed;
            }
          } catch {
            // If not valid JSON, keep as string
            responseValue = response.response_value;
          }
          
          structuredResponses[pageKey][fieldKey] = responseValue;
        });

        console.log('Structured responses:', Object.keys(structuredResponses));
        setFormData(structuredResponses);
      }
    } catch (error) {
      console.error('Error fetching user progress:', error);
    }
  };

  const handlePageChange = (pageTitle: string) => {
    const pageData = formPages.find(p => p.title === pageTitle);
    if (pageData && (pageData.page_number === 1 || completedPages.includes(pageData.page_number - 1))) {
      setCurrentPage(pageData.page_number);
    }
  };

  const handleSaveForm = async () => {
    try {
      setSavingButton('save');
      const userId = getUserId();
      const currentPageData = formPages.find(p => p.page_number === currentPage);
      
      if (!currentPageData || !userId) {
        console.error('Missing page data or user ID');
        return;
      }

      console.log('Saving form for user_id:', userId, 'page:', currentPage);

      const pageKey = `page_${currentPage}`;
      const pageResponses = formData[pageKey] || {};

      // Save responses for current page
      for (const field of currentPageData.fields) {
        const fieldKey = `field_${field.field_order}`;
        const responseValue = pageResponses[fieldKey];

        if (responseValue !== undefined && responseValue !== '') {
          console.log('Saving response:', field.id, responseValue);
          
          // Convert arrays to JSON strings for database storage
          const valueToStore = Array.isArray(responseValue) 
            ? JSON.stringify(responseValue)
            : responseValue;
          
          // Upsert response
          const { error } = await supabase
            .from('form_responses')
            .upsert({
              user_id: userId,
              field_id: field.id,
              page_id: currentPageData.id,
              response_value: valueToStore
            }, {
              onConflict: 'user_id, field_id'
            });

          if (error) {
            console.error('Error saving response:', error);
            throw error;
          }
        }
      }

      // Show success animation briefly
      setTimeout(() => {
        setSavingButton(null);
        toast({
          title: "Sucesso!",
          description: "Respostas salvas com sucesso!",
        });
      }, 800);
    } catch (error) {
      console.error('Error saving form:', error);
      setSavingButton(null);
      toast({
        title: "Erro",
        description: "Erro ao salvar respostas. Tente novamente.",
        variant: "destructive"
      });
    }
  };

  const handleFinalizePage = async () => {
    try {
      setSavingButton('finish');
      const userId = getUserId();
      const currentPageData = formPages.find(p => p.page_number === currentPage);
      
      if (!currentPageData || !userId) {
        console.error('Missing page data or user ID');
        return;
      }

      console.log('Finalizing page for user_id:', userId, 'page:', currentPage);

      const pageKey = `page_${currentPage}`;
      const pageResponses = formData[pageKey] || {};

      // Save responses for current page first
      for (const field of currentPageData.fields) {
        const fieldKey = `field_${field.field_order}`;
        const responseValue = pageResponses[fieldKey];

        if (responseValue !== undefined && responseValue !== '') {
          // Convert arrays to JSON strings for database storage
          const valueToStore = Array.isArray(responseValue) 
            ? JSON.stringify(responseValue)
            : responseValue;
            
          const { error } = await supabase
            .from('form_responses')
            .upsert({
              user_id: userId,
              field_id: field.id,
              page_id: currentPageData.id,
              response_value: valueToStore
            }, {
              onConflict: 'user_id, field_id'
            });

          if (error) throw error;
        }
      }

      // Mark page as completed
      const { error } = await supabase
        .from('page_completion')
        .upsert({
          user_id: userId,
          page_id: currentPageData.id
        }, {
          onConflict: 'user_id, page_id'
        });

      if (error) {
        console.error('Error marking page as completed:', error);
        throw error;
      }

      // Update local state
      if (!completedPages.includes(currentPage)) {
        setCompletedPages([...completedPages, currentPage]);
      }

      // Show success animation and then navigate
      setTimeout(() => {
        setSavingButton(null);
        toast({
          title: "Sucesso!",
          description: "Página finalizada com sucesso!",
        });
        
        // Move to next page if available after a brief delay
        setTimeout(() => {
          if (currentPage < formPages.length) {
            setCurrentPage(currentPage + 1);
          }
        }, 500);
      }, 800);
    } catch (error) {
      console.error('Error finalizing page:', error);
      setSavingButton(null);
      toast({
        title: "Erro",
        description: "Erro ao finalizar página. Tente novamente.",
        variant: "destructive"
      });
    }
  };

  const handleGoBack = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleLogout = async () => {
    await signOut();
    onLogout();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Carregando formulário...</div>
      </div>
    );
  }

  if (!formPages.length) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-center">
          <h2 className="text-2xl mb-4">Nenhum formulário encontrado</h2>
          <p className="text-white/70">Por favor, contate o administrador.</p>
        </div>
      </div>
    );
  }

  console.log('PatientForm rendering - currentPage:', currentPage, 'formPages:', formPages.length);

  const currentPageData = formPages.find(p => p.page_number === currentPage);
  const progress = (completedPages.length / formPages.length) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 relative">
      {/* Simplified Header */}
      <SimplifiedHeader
        currentPage={currentPage}
        totalPages={formPages.length}
        progress={progress}
        userName={profile?.name}
        patientId={profile?.patient_id}
        onLogout={handleLogout}
        onNavigateToPage={setCurrentPage}
        completedPages={completedPages}
      />

      {/* Main content */}
      <div className="pt-36 md:pt-40 pb-32 px-4 md:px-6">
        <div className="max-w-4xl mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentPage}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              {currentPageData && (
                <FormPage
                  pageData={currentPageData}
                  formData={formData}
                  onDataChange={setFormData}
                  isCompleted={completedPages.includes(currentPage)}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Fixed action buttons */}
      <AnimatePresence>
        {showActionButtons && (
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="fixed bottom-4 md:bottom-6 left-1/2 -translate-x-1/2 z-50"
          >
            <div className="flex items-center space-x-2 md:space-x-3 bg-black/40 backdrop-blur-sm rounded-full p-2 border border-white/10">
              {currentPage > 1 && (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleGoBack}
                  className="flex items-center px-3 md:px-4 py-2 bg-gray-500/20 hover:bg-gray-500/30 text-white rounded-full transition-colors text-sm md:text-base"
                >
                  <ArrowLeft size={16} className="mr-1 md:mr-2" />
                  <span className="hidden sm:inline">Voltar</span>
                </motion.button>
              )}
              
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                animate={savingButton === 'save' ? { scale: [1, 1.1, 1], backgroundColor: ['rgba(59, 130, 246, 0.2)', 'rgba(34, 197, 94, 0.3)', 'rgba(59, 130, 246, 0.2)'] } : {}}
                transition={{ duration: 0.8 }}
                onClick={handleSaveForm}
                disabled={savingButton === 'save'}
                className="flex items-center px-3 md:px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-200 rounded-full transition-colors text-sm md:text-base disabled:opacity-70"
              >
                {savingButton === 'save' ? (
                  <Check size={16} className="mr-1 md:mr-2" />
                ) : (
                  <Save size={16} className="mr-1 md:mr-2" />
                )}
                <span className="hidden sm:inline">{savingButton === 'save' ? 'Salvando...' : 'Salvar'}</span>
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                animate={savingButton === 'finish' ? { scale: [1, 1.1, 1], backgroundColor: ['rgba(34, 197, 94, 0.2)', 'rgba(34, 197, 94, 0.4)', 'rgba(34, 197, 94, 0.2)'] } : {}}
                transition={{ duration: 0.8 }}
                onClick={handleFinalizePage}
                disabled={savingButton === 'finish'}
                className="flex items-center px-3 md:px-4 py-2 bg-green-500/20 hover:bg-green-500/30 text-green-200 rounded-full transition-colors text-sm md:text-base disabled:opacity-70"
              >
                <Check size={16} className="mr-1 md:mr-2" />
                <span className="hidden sm:inline">{savingButton === 'finish' ? 'Finalizando...' : 'Finalizar'}</span>
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
