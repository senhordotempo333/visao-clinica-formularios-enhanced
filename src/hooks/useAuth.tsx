
import { useState, useEffect } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

interface Profile {
  id: string;
  user_id?: string;
  name: string;
  type: 'admin' | 'patient';
  patient_id?: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
}

interface CustomUser {
  id: string;
  type: 'admin' | 'patient';
  name: string;
  patient_id?: string;
  user_id?: string; // Add user_id for proper database integration
}

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [customUser, setCustomUser] = useState<CustomUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      console.log('Initial session:', session);
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        fetchUserProfile(session.user.id);
      } else {
        // Check for custom auth session in localStorage
        checkCustomSession();
      }
      
      setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth state changed:', event, session);
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        await fetchUserProfile(session.user.id);
        // Clear custom session if Supabase auth is active
        localStorage.removeItem('custom_auth_session');
        setCustomUser(null);
      } else {
        setProfile(null);
        checkCustomSession();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserProfile = async (userId: string) => {
    try {
      const { data: profileData, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
        return;
      }

      console.log('Profile fetched:', profileData);
      setProfile(profileData);
    } catch (error) {
      console.error('Error in fetchUserProfile:', error);
    }
  };

  const checkCustomSession = () => {
    const customSession = localStorage.getItem('custom_auth_session');
    if (customSession) {
      try {
        const userData = JSON.parse(customSession);
        console.log('Found custom session:', userData);
        setCustomUser(userData);
        setProfile({
          ...userData,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
      } catch (error) {
        console.error('Error parsing custom session:', error);
        localStorage.removeItem('custom_auth_session');
      }
    }
  };

  const signInAdmin = async (username: string, password: string) => {
    console.log('Attempting admin login with:', username, password);
    
    try {
      // Check for fixed admin credentials
      if (username === 'appdavisao' && password === 'visao369') {
        console.log('Admin credentials correct, creating session...');
        
        // Create a temporary user in Supabase auth for proper integration
        const tempEmail = 'admin@appdavisao.com';
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
          email: tempEmail,
          password: 'admin123'
        });

        if (authError) {
          // If auth fails, try to sign up the admin user
          console.log('Admin not found, creating admin user...');
          const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
            email: tempEmail,
            password: 'admin123',
            options: {
              data: {
                name: 'Administrator',
                type: 'admin'
              }
            }
          });

          if (signUpError) {
            console.error('Error creating admin user:', signUpError);
            // Fallback to custom auth
            return createCustomAdminSession();
          }

          // Wait for profile creation trigger
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          // Update profile to admin type
          if (signUpData.user) {
            const { error: updateError } = await supabase
              .from('profiles')
              .update({ type: 'admin' })
              .eq('user_id', signUpData.user.id);

            if (updateError) {
              console.error('Error updating profile:', updateError);
            }
          }
        }
        
        console.log('Admin logged in successfully');
        return { error: null };
      } else {
        console.log('Invalid admin credentials');
        return { error: new Error('Credenciais inválidas') };
      }
    } catch (err: any) {
      console.error('Admin authentication error:', err);
      return createCustomAdminSession();
    }
  };

  const createCustomAdminSession = () => {
    try {
      const adminData: CustomUser = {
        id: 'admin-fixed-id',
        type: 'admin',
        name: 'Administrator',
        user_id: 'admin-fixed-id'
      };

      localStorage.setItem('custom_auth_session', JSON.stringify(adminData));
      setCustomUser(adminData);
      setProfile({
        id: 'admin-fixed-id',
        name: 'Administrator',
        type: 'admin',
        user_id: 'admin-fixed-id',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
      
      console.log('Custom admin session created');
      return { error: null };
    } catch (err: any) {
      console.error('Error creating custom admin session:', err);
      return { error: err };
    }
  };

  const signInPatient = async (patientId: string) => {
    console.log('Attempting patient login with ID:', patientId);
    
    try {
      // Check if patient ID exists in database
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('patient_id', patientId)
        .eq('type', 'patient')
        .single();
      
      if (profileError || !profileData) {
        console.error('Patient not found:', profileError);
        return { error: new Error('ID do paciente não encontrado') };
      }
      
      console.log('Patient found:', profileData);
      
      // If patient has a user_id, try to sign them in via Supabase
      if (profileData.user_id) {
        // For now, we'll create a custom session since we don't have the patient's actual auth credentials
        return createCustomPatientSession(profileData);
      } else {
        // Create custom session for patients without auth
        return createCustomPatientSession(profileData);
      }
    } catch (err: any) {
      console.error('Patient sign in error:', err);
      return { error: err };
    }
  };

  const createCustomPatientSession = (profileData: Profile) => {
    try {
      const customUserData: CustomUser = {
        id: profileData.id,
        type: 'patient',
        name: profileData.name,
        patient_id: profileData.patient_id,
        user_id: profileData.user_id || profileData.id // Use user_id if available, otherwise use profile id
      };

      localStorage.setItem('custom_auth_session', JSON.stringify(customUserData));
      setCustomUser(customUserData);
      setProfile(profileData);
      
      console.log('Custom patient session created');
      return { error: null };
    } catch (err: any) {
      console.error('Error creating custom patient session:', err);
      return { error: err };
    }
  };

  const signOut = async () => {
    try {
      console.log('Signing out...');
      
      // Sign out from Supabase if authenticated
      if (session) {
        await supabase.auth.signOut();
      }
      
      // Clear custom session
      localStorage.removeItem('custom_auth_session');
      setCustomUser(null);
      setProfile(null);
      setUser(null);
      setSession(null);
      
      console.log('Signed out successfully');
      return { error: null };
    } catch (err: any) {
      console.error('Sign out error:', err);
      return { error: err };
    }
  };

  // Return the appropriate user and ensure proper user_id is available
  const currentUser = user || customUser;
  const currentProfile = profile ? {
    ...profile,
    // Ensure we always have a user_id for database operations
    user_id: profile.user_id || user?.id || customUser?.user_id || customUser?.id
  } : null;

  return {
    user: currentUser,
    session,
    profile: currentProfile,
    loading,
    signInAdmin,
    signInPatient,
    signOut
  };
};
