
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { FileText, Edit, Plus, Save, X, Eye, Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface FormField {
  id: string;
  field_order: number;
  field_type: string;
  label: string;
  placeholder?: string;
  required: boolean;
  options?: any;
}

interface FormPage {
  id: string;
  page_number: number;
  title: string;
  description?: string;
  fields: FormField[];
}

export const FormViewer = () => {
  const [pages, setPages] = useState<FormPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPage, setSelectedPage] = useState<number>(1);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [showStructureReport, setShowStructureReport] = useState(false);

  useEffect(() => {
    fetchFormPages();
  }, []);

  const fetchFormPages = async () => {
    try {
      console.log('Fetching form pages...');
      
      const { data: pagesData, error: pagesError } = await supabase
        .from('form_pages')
        .select('*')
        .order('page_number', { ascending: true });

      if (pagesError) {
        console.error('Error fetching pages:', pagesError);
        throw pagesError;
      }

      console.log('Pages fetched:', pagesData);

      const { data: fieldsData, error: fieldsError } = await supabase
        .from('form_fields')
        .select('*')
        .order('field_order', { ascending: true });

      if (fieldsError) {
        console.error('Error fetching fields:', fieldsError);
        throw fieldsError;
      }

      console.log('Fields fetched:', fieldsData);

      // Combine pages with their fields
      const pagesWithFields = pagesData.map(page => ({
        ...page,
        fields: fieldsData.filter(field => field.page_id === page.id)
      }));

      console.log('Combined pages with fields:', pagesWithFields);
      setPages(pagesWithFields);
    } catch (error) {
      console.error('Error fetching form pages:', error);
      alert('Erro ao carregar páginas do formulário. Verifique o console para mais detalhes.');
    } finally {
      setLoading(false);
    }
  };

  const currentPage = pages.find(page => page.page_number === selectedPage);

  const getFieldTypeDisplay = (type: string) => {
    const typeMap: Record<string, string> = {
      'section_header': 'Cabeçalho da Seção',
      'text': 'Texto',
      'number': 'Número',
      'textarea': 'Área de Texto',
      'date': 'Data',
      'select': 'Seleção',
      'radio': 'Escolha Única',
      'checkbox': 'Múltipla Escolha'
    };
    return typeMap[type] || type;
  };

  const generateStructureReport = () => {
    const totalFields = pages.reduce((sum, page) => sum + page.fields.length, 0);
    const pagesWithFields = pages.filter(page => page.fields.length > 0);
    const emptyPages = pages.filter(page => page.fields.length === 0);

    return {
      totalPages: pages.length,
      totalFields,
      pagesWithFields: pagesWithFields.length,
      emptyPages: emptyPages.length,
      fieldsByType: pages.reduce((acc, page) => {
        page.fields.forEach(field => {
          acc[field.field_type] = (acc[field.field_type] || 0) + 1;
        });
        return acc;
      }, {} as Record<string, number>),
      detailedStructure: pages.map(page => ({
        pageNumber: page.page_number,
        title: page.title,
        description: page.description,
        fieldCount: page.fields.length,
        fields: page.fields.map(field => ({
          order: field.field_order,
          type: field.field_type,
          label: field.label,
          required: field.required,
          placeholder: field.placeholder
        }))
      }))
    };
  };

  const exportSQLInstructions = () => {
    const report = generateStructureReport();
    
    const sqlTemplate = `
-- ==========================================
-- ESTRUTURA ATUAL DO FORMULÁRIO NO SUPABASE
-- ==========================================
-- Total de páginas: ${report.totalPages}
-- Total de campos: ${report.totalFields}
-- Páginas com campos: ${report.pagesWithFields}
-- Páginas vazias: ${report.emptyPages}

-- ==========================================
-- INSTRUÇÕES PARA INSERIR NOVAS PÁGINAS
-- ==========================================

-- 1. Para inserir uma nova página:
INSERT INTO public.form_pages (page_number, title, description) VALUES 
(NUMERO_DA_PAGINA, 'TITULO_DA_PAGINA', 'DESCRICAO_DA_PAGINA');

-- 2. Para inserir campos em uma página:
INSERT INTO public.form_fields (page_id, field_order, field_type, label, placeholder, required, options) VALUES 
((SELECT id FROM public.form_pages WHERE page_number = NUMERO_DA_PAGINA), ORDEM_DO_CAMPO, 'TIPO_DO_CAMPO', 'LABEL_DO_CAMPO', 'PLACEHOLDER', true/false, null);

-- ==========================================
-- TIPOS DE CAMPO DISPONÍVEIS
-- ==========================================
-- 'section_header' - Cabeçalho da Seção (não é pergunta, apenas título)
-- 'text' - Campo de Texto (uma linha)
-- 'number' - Campo Numérico (apenas números)
-- 'textarea' - Área de Texto (múltiplas linhas)
-- 'date' - Campo de Data
-- 'select' - Campo de Seleção (dropdown)
-- 'radio' - Escolha Única (botões de opção)
-- 'checkbox' - Múltipla Escolha (caixas de seleção)

-- ==========================================
-- EXEMPLO PRÁTICO - PÁGINA 22
-- ==========================================
-- Inserir nova página
INSERT INTO public.form_pages (page_number, title, description) VALUES 
(22, 'Exemplo de Nova Página', 'Descrição da nova página de exemplo');

-- Inserir campos na página
INSERT INTO public.form_fields (page_id, field_order, field_type, label, placeholder, required) VALUES 
((SELECT id FROM public.form_pages WHERE page_number = 22), 1, 'section_header', 'Cabeçalho da Nova Seção', 'Instruções para preenchimento', false),
((SELECT id FROM public.form_pages WHERE page_number = 22), 2, 'text', 'Nome Completo', 'Digite seu nome completo', true),
((SELECT id FROM public.form_pages WHERE page_number = 22), 3, 'number', 'Idade', 'Digite sua idade', true),
((SELECT id FROM public.form_pages WHERE page_number = 22), 4, 'textarea', 'Observações', 'Digite observações adicionais', false),
((SELECT id FROM public.form_pages WHERE page_number = 22), 5, 'date', 'Data de Nascimento', null, true);

-- ==========================================
-- CAMPOS COM OPÇÕES (SELECT, RADIO, CHECKBOX)
-- ==========================================
-- Para campos que precisam de opções, use o campo 'options' com JSON:
INSERT INTO public.form_fields (page_id, field_order, field_type, label, required, options) VALUES 
((SELECT id FROM public.form_pages WHERE page_number = 22), 6, 'select', 'Estado Civil', true, '{"opcoes": ["Solteiro", "Casado", "Divorciado", "Viúvo"]}'),
((SELECT id FROM public.form_pages WHERE page_number = 22), 7, 'radio', 'Sexo', true, '{"opcoes": ["Masculino", "Feminino", "Outro"]}'),
((SELECT id FROM public.form_pages WHERE page_number = 22), 8, 'checkbox', 'Hobbies', false, '{"opcoes": ["Leitura", "Esportes", "Música", "Cinema", "Viagem"]}');

-- ==========================================
-- ESTRUTURA ATUAL DAS PÁGINAS
-- ==========================================
${report.detailedStructure.map(page => `
-- Página ${page.pageNumber}: ${page.title}
-- Campos: ${page.fieldCount}
${page.fields.map(field => `--   ${field.order}. [${field.type.toUpperCase()}] ${field.label} ${field.required ? '(Obrigatório)' : '(Opcional)'}`).join('\n')}
`).join('')}

-- ==========================================
-- CAMPOS POR TIPO
-- ==========================================
${Object.entries(report.fieldsByType).map(([type, count]) => `-- ${getFieldTypeDisplay(type)}: ${count} campo${count > 1 ? 's' : ''}`).join('\n')}

-- ==========================================
-- OBSERVAÇÕES IMPORTANTES
-- ==========================================
-- 1. Sempre use o ID da página (SELECT id FROM form_pages WHERE page_number = X) em vez de hardcode
-- 2. A ordem dos campos deve ser sequencial dentro de cada página
-- 3. Campos obrigatórios devem ter required = true
-- 4. Use placeholder apenas para campos que aceitam texto
-- 5. Para campos com opções, o JSON deve seguir o formato: {"opcoes": ["op1", "op2", "op3"]}
-- 6. Teste sempre após inserir para verificar se os dados estão corretos
`;

    console.log("SQL Template:", sqlTemplate);
    return sqlTemplate;
  };

  if (loading) {
    return (
      <div className="bg-black/40 backdrop-blur-xl rounded-2xl p-8 border border-white/10">
        <div className="text-white text-center">Carregando formulários...</div>
      </div>
    );
  }

  const report = generateStructureReport();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-black/40 backdrop-blur-xl rounded-2xl p-6 border border-white/10">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white mb-2">Visualizador de Formulários</h2>
            <p className="text-white/60">Gerencie as páginas e questões do formulário</p>
          </div>
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setShowStructureReport(!showStructureReport)}
              className="flex items-center px-4 py-2 bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 rounded-lg transition-colors"
            >
              <Eye size={16} className="mr-2" />
              {showStructureReport ? 'Ocultar' : 'Ver'} Relatório
            </button>
            <button
              onClick={() => {
                const sql = exportSQLInstructions();
                navigator.clipboard.writeText(sql);
                alert('Instruções SQL copiadas para a área de transferência!');
              }}
              className="flex items-center px-4 py-2 bg-green-500/20 hover:bg-green-500/30 text-green-200 rounded-lg transition-colors"
            >
              <Download size={16} className="mr-2" />
              Exportar SQL
            </button>
            <span className="text-white/80 text-sm">
              Total: {report.totalPages} páginas, {report.totalFields} campos
            </span>
          </div>
        </div>
      </div>

      {/* Structure Report */}
      {showStructureReport && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-black/40 backdrop-blur-xl rounded-2xl p-6 border border-white/10"
        >
          <h3 className="text-xl font-bold text-white mb-4">Relatório da Estrutura do Formulário</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-500/20 rounded-lg p-4">
              <div className="text-2xl font-bold text-blue-200">{report.totalPages}</div>
              <div className="text-blue-300 text-sm">Total de Páginas</div>
            </div>
            <div className="bg-green-500/20 rounded-lg p-4">
              <div className="text-2xl font-bold text-green-200">{report.totalFields}</div>
              <div className="text-green-300 text-sm">Total de Campos</div>
            </div>
            <div className="bg-purple-500/20 rounded-lg p-4">
              <div className="text-2xl font-bold text-purple-200">{report.pagesWithFields}</div>
              <div className="text-purple-300 text-sm">Páginas Preenchidas</div>
            </div>
            <div className="bg-red-500/20 rounded-lg p-4">
              <div className="text-2xl font-bold text-red-200">{report.emptyPages}</div>
              <div className="text-red-300 text-sm">Páginas Vazias</div>
            </div>
          </div>

          <div className="mb-6">
            <h4 className="text-lg font-semibold text-white mb-3">Campos por Tipo</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {Object.entries(report.fieldsByType).map(([type, count]) => (
                <div key={type} className="bg-white/5 rounded-lg p-3 text-center">
                  <div className="text-sm text-white/60">{getFieldTypeDisplay(type)}</div>
                  <div className="text-lg font-bold text-white">{count}</div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-lg font-semibold text-white mb-3">Status das Páginas</h4>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {report.detailedStructure.map((page) => (
                <div key={page.pageNumber} className="flex items-center justify-between bg-white/5 rounded-lg p-3">
                  <div>
                    <span className="text-white font-medium">Página {page.pageNumber}</span>
                    <span className="text-white/60 ml-2">{page.title}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-1 rounded text-xs ${
                      page.fieldCount > 0 
                        ? 'bg-green-500/20 text-green-200' 
                        : 'bg-red-500/20 text-red-200'
                    }`}>
                      {page.fieldCount} campo{page.fieldCount !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Pages List */}
        <div className="lg:col-span-1">
          <div className="bg-black/40 backdrop-blur-xl rounded-2xl p-4 border border-white/10 sticky top-4">
            <h3 className="text-lg font-semibold text-white mb-4">Páginas</h3>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {pages.map((page) => (
                <button
                  key={page.id}
                  onClick={() => setSelectedPage(page.page_number)}
                  className={`w-full text-left p-3 rounded-lg transition-all ${
                    selectedPage === page.page_number
                      ? 'bg-blue-500/20 border border-blue-500/30 text-blue-200'
                      : 'bg-white/5 hover:bg-white/10 text-white/80 hover:text-white'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <FileText size={16} />
                    <div>
                      <div className="font-medium">Página {page.page_number}</div>
                      <div className="text-xs opacity-75 truncate">
                        {page.fields.length} campo{page.fields.length !== 1 ? 's' : ''}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Page Content */}
        <div className="lg:col-span-3">
          {currentPage ? (
            <div className="bg-black/40 backdrop-blur-xl rounded-2xl p-6 border border-white/10">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-bold text-white">{currentPage.title}</h3>
                  <p className="text-white/60 text-sm mt-1">{currentPage.description}</p>
                </div>
                <div className="text-white/60 text-sm">
                  Página {currentPage.page_number} de {pages.length}
                </div>
              </div>

              {/* Fields List */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-lg font-semibold text-white">
                    Campos ({currentPage.fields.length})
                  </h4>
                </div>

                {currentPage.fields.length === 0 ? (
                  <div className="text-center py-8">
                    <FileText className="mx-auto h-12 w-12 text-white/30 mb-4" />
                    <h3 className="text-lg font-medium text-white/60 mb-2">Nenhum campo configurado</h3>
                    <p className="text-white/40">Esta página ainda não possui campos configurados.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {currentPage.fields.map((field) => (
                      <motion.div
                        key={field.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white/5 rounded-lg p-4 border border-white/10"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <span className="text-xs bg-blue-500/20 text-blue-200 px-2 py-1 rounded">
                                #{field.field_order}
                              </span>
                              <span className="text-xs bg-purple-500/20 text-purple-200 px-2 py-1 rounded">
                                {getFieldTypeDisplay(field.field_type)}
                              </span>
                              {field.required && (
                                <span className="text-xs bg-red-500/20 text-red-200 px-2 py-1 rounded">
                                  Obrigatório
                                </span>
                              )}
                            </div>
                            <h5 className="font-medium text-white mb-1">{field.label}</h5>
                            {field.placeholder && (
                              <p className="text-white/60 text-sm">{field.placeholder}</p>
                            )}
                          </div>
                          <button
                            onClick={() => setEditingField(editingField === field.id ? null : field.id)}
                            className="p-2 text-white/60 hover:text-white hover:bg-white/10 rounded-lg transition-all"
                          >
                            <Edit size={16} />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-black/40 backdrop-blur-xl rounded-2xl p-8 border border-white/10 text-center">
              <FileText className="mx-auto h-12 w-12 text-white/30 mb-4" />
              <h3 className="text-lg font-medium text-white/60">Selecione uma página</h3>
              <p className="text-white/40">Escolha uma página na lista ao lado para visualizar seus campos.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
