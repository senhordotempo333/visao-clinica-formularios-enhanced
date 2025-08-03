
import { useState, useEffect } from "react";
import { LoginScreen } from "@/components/LoginScreen";
import { AdminDashboard } from "@/components/AdminDashboard";
import { PatientForm } from "@/components/PatientForm";
import { useAuth } from "@/hooks/useAuth";

interface User {
  id: string;
  type: 'admin' | 'patient';
  name?: string;
}

const Index = () => {
  const [user, setUser] = useState<User | null>(null);
  const { user: authUser, profile, loading } = useAuth();

  useEffect(() => {
    console.log('Index useEffect - authUser:', authUser, 'profile:', profile);
    
    if (authUser && profile) {
      const userData = {
        id: profile.patient_id || profile.id,
        type: profile.type,
        name: profile.name
      };
      console.log('Setting user:', userData);
      setUser(userData);
    } else {
      console.log('Clearing user');
      setUser(null);
    }
  }, [authUser, profile]);

  const handleLogin = (userData: User) => {
    console.log('Login handler called with:', userData);
    setUser(userData);
  };

  const handleLogout = () => {
    console.log('Logout handler called');
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Carregando...</div>
      </div>
    );
  }

  console.log('Current user state:', user);

  if (!user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  if (user.type === 'admin') {
    return <AdminDashboard user={user} onLogout={handleLogout} />;
  }

  return <PatientForm user={user} onLogout={handleLogout} />;
};

export default Index;
