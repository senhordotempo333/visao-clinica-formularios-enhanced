
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { SignInPage } from "@/components/ui/sign-in-flow-1";

interface LoginScreenProps {
  onLogin: (userData: { id: string; type: 'admin' | 'patient'; name?: string }) => void;
}

export const LoginScreen = ({ onLogin }: LoginScreenProps) => {
  const [loginType, setLoginType] = useState<'admin' | 'patient'>('admin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [patientId, setPatientId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"select" | "admin" | "patient">("select");
  
  const { signInAdmin, signInPatient } = useAuth();

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    console.log('Admin login form submitted');

    const { error } = await signInAdmin(username, password);
    
    if (error) {
      console.error('Admin login error:', error.message);
      setError(error.message);
    } else {
      console.log('Admin login successful, calling onLogin');
      onLogin({ id: 'admin', type: 'admin', name: 'Administrator' });
    }
    
    setLoading(false);
  };

  const handlePatientLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    console.log('Patient login form submitted');

    const { error } = await signInPatient(patientId);
    
    if (error) {
      console.error('Patient login error:', error.message);
      setError(error.message);
    } else {
      console.log('Patient login successful, calling onLogin');
      onLogin({ id: patientId, type: 'patient', name: `Patient ${patientId}` });
    }
    
    setLoading(false);
  };

  return (
    <SignInPage 
      onAdminLogin={handleAdminLogin}
      onPatientLogin={handlePatientLogin}
      username={username}
      setUsername={setUsername}
      password={password}
      setPassword={setPassword}
      patientId={patientId}
      setPatientId={setPatientId}
      error={error}
      loading={loading}
      step={step}
      setStep={setStep}
      loginType={loginType}
      setLoginType={setLoginType}
    />
  );
};
