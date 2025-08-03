import { motion } from "framer-motion";
import { useState } from "react";
import { 
  User, Calendar, MapPin, Phone, Eye, Heart, Brain, Camera, Target, Settings,
  Zap, Shield, Activity, Stethoscope, Glasses, Sun, Moon, Star, FileText, LogOut,
  Baby, Droplets, Scissors, Shield as VirusIcon, Bed, TrendingUp, Users, Utensils, 
  Smile, Hand, Headphones, Pill, ClipboardList, FileCheck
} from "lucide-react";

interface SimplifiedHeaderProps {
  currentPage: number;
  totalPages: number;
  progress: number;
  userName?: string;
  patientId?: string;
  onLogout: () => void;
  onNavigateToPage?: (pageNumber: number) => void;
  completedPages?: number[];
}

export const SimplifiedHeader = ({ 
  currentPage, 
  totalPages, 
  progress, 
  userName, 
  patientId, 
  onLogout,
  onNavigateToPage,
  completedPages = []
}: SimplifiedHeaderProps) => {
  const [showingTitle, setShowingTitle] = useState<number | null>(null);
  const [touchTimer, setTouchTimer] = useState<NodeJS.Timeout | null>(null);
  // Map specific icons to page topics
  const pageIcons = [
    User,        // 1. Dados Pessoais
    Stethoscope, // 2. Histórico Médico e Visão
    Droplets,    // 3. Análise de Urina e Hidratação
    Scissors,    // 4. Cabelos, Pele e Unhas
    VirusIcon,   // 5. COVID, Vacinas e Saúde Recente
    Bed,         // 6. Hábitos e Sono
    TrendingUp,  // 7. Desenvolvimento Motor
    Users,       // 8. Histórico Familiar
    Baby,        // 9. Gravidez e Gestação
    Heart,       // 10. Nascimento e Parto
    Utensils,    // 11. Hábitos Alimentares
    Smile,       // 12. Personalidade e Atividades
    Hand,        // 13. Habilidades e Lateralidade
    Brain,       // 14. Processamento Sensorial - Parte 1
    Zap,         // 15. Processamento Sensorial - Parte 2
    Pill,        // 16. Vitaminas e Desenvolvimento Infantil
    Eye,         // 17. Triagem Visual - Parte 1
    Glasses,     // 18. Triagem Visual - Parte 2
    FileText,    // 19. Triagem de Dislexia
    Headphones,  // 20. Triagem DPAC e Aspectos Psicológicos
    FileCheck    // 21. Finalização e Termos de Consentimento
  ];
  
  const pageTitles = [
    "Dados Pessoais",
    "Histórico Médico e Visão", 
    "Análise de Urina e Hidratação",
    "Cabelos, Pele e Unhas",
    "COVID, Vacinas e Saúde Recente",
    "Hábitos e Sono",
    "Desenvolvimento Motor",
    "Histórico Familiar",
    "Gravidez e Gestação",
    "Nascimento e Parto",
    "Hábitos Alimentares",
    "Personalidade e Atividades",
    "Habilidades e Lateralidade",
    "Processamento Sensorial - Parte 1",
    "Processamento Sensorial - Parte 2",
    "Vitaminas e Desenvolvimento Infantil",
    "Triagem Visual - Parte 1",
    "Triagem Visual - Parte 2",
    "Triagem de Dislexia",
    "Triagem DPAC e Aspectos Psicológicos",
    "Finalização e Termos de Consentimento"
  ];
  
  const CurrentIcon = pageIcons[(currentPage - 1) % pageIcons.length];
  
  return (
    <div className="fixed top-0 left-0 right-0 z-[100] bg-black/40 backdrop-blur-md border-b border-white/20 shadow-lg">
      {/* Top section */}
      <div className="flex items-center justify-between px-4 py-3">
        {/* Left: Page info with icon */}
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-white/10 rounded-full">
            <CurrentIcon size={16} className="text-white" />
          </div>
          <div className="text-white">
            <div className="text-sm font-medium">
              {String(currentPage).padStart(2, '0')}/{String(totalPages).padStart(2, '0')}
            </div>
            <div className="text-xs text-white/60">
              {Math.round(progress)}% concluído
            </div>
          </div>
        </div>

        {/* Center: Progress bar (hidden on mobile) */}
        <div className="hidden md:flex flex-1 max-w-xs mx-8">
          <div className="w-full bg-white/20 rounded-full h-1.5">
            <motion.div
              className="bg-gradient-to-r from-blue-400 to-green-400 h-1.5 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>

        {/* Right: User info and logout */}
        <div className="flex items-center space-x-3">
          <div className="hidden sm:block text-right">
            <div className="text-white text-sm font-medium">{userName}</div>
            <div className="text-white/60 text-xs">{patientId}</div>
          </div>
          <button
            onClick={onLogout}
            className="p-2 bg-red-500/20 hover:bg-red-500/30 text-red-200 rounded-full transition-colors"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>

      {/* Mobile progress bar */}
      <div className="md:hidden px-4 pb-1">
        <div className="w-full bg-white/20 rounded-full h-1">
          <motion.div
            className="bg-gradient-to-r from-blue-400 to-green-400 h-1 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>

      {/* Bottom section: Page icons */}
      <div className="pt-2 pb-4 border-t border-white/10 relative">
        {/* Title display for touch and hold */}
        {showingTitle && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute top-1 left-1/2 transform -translate-x-1/2 bg-black/90 text-white text-xs px-3 py-1 rounded-full whitespace-nowrap z-20"
          >
            {showingTitle}. {pageTitles[showingTitle - 1] || `Página ${showingTitle}`}
          </motion.div>
        )}
        <div className="flex space-x-1 overflow-x-auto pb-1 px-4 scrollbar-hide mt-2">
          {Array.from({ length: totalPages }, (_, index) => {
            const pageNum = index + 1;
            const PageIcon = pageIcons[index % pageIcons.length];
            const isCurrentPage = pageNum === currentPage;
            const isCompleted = pageNum < currentPage;
            
            const canNavigate = pageNum === 1 || completedPages.includes(pageNum - 1) || pageNum === currentPage;
            
            const handleTouchStart = () => {
              const timer = setTimeout(() => {
                setShowingTitle(pageNum);
              }, 500); // Show after 500ms hold
              setTouchTimer(timer);
            };

            const handleTouchEnd = () => {
              if (touchTimer) {
                clearTimeout(touchTimer);
                setTouchTimer(null);
              }
              // Hide title after a delay
              setTimeout(() => setShowingTitle(null), 2000);
            };

            const handleMouseEnter = () => {
              setShowingTitle(pageNum);
            };

            const handleMouseLeave = () => {
              setShowingTitle(null);
            };
            
            return (
              <div
                key={pageNum}
                onClick={() => canNavigate && onNavigateToPage?.(pageNum)}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                className={`group relative flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-full transition-all ${
                  canNavigate ? 'cursor-pointer hover:scale-110' : 'cursor-not-allowed opacity-50'
                } ${
                  isCurrentPage
                    ? 'bg-blue-500/30 ring-2 ring-blue-400/50'
                    : isCompleted
                    ? 'bg-green-500/20'
                    : 'bg-white/10'
                }`}
              >
                <PageIcon 
                  size={14} 
                  className={`${
                    isCurrentPage
                      ? 'text-blue-200'
                      : isCompleted
                      ? 'text-green-200'
                      : 'text-white/60'
                  }`}
                />
                {/* Page number overlay */}
                <div className={`absolute -bottom-1 -right-1 text-[8px] font-bold px-1 py-0.5 rounded-full ${
                  isCurrentPage
                    ? 'bg-blue-500 text-white'
                    : isCompleted
                    ? 'bg-green-500 text-white'
                    : 'bg-gray-600 text-gray-300'
                }`}>
                  {pageNum}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};