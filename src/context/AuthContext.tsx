import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  login: (email: string, role?: 'customer' | 'admin', name?: string) => void;
  loginWithPhone: (phone: string, name?: string, email?: string) => void;
  adminLogin: (phoneOrEmail: string, password: string) => Promise<User>;
  register: (name: string, email: string, phone: string) => void;
  logout: () => void;
  isAdmin: boolean;
  loginAsDemoCustomer: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const DEMO_ADMIN: User = {
  id: 'usr-admin-owner',
  name: 'Platforma Egasi (Admin)',
  email: 'b18193821@gmail.com',
  role: 'admin',
  phone: '+998 70 038 08 15',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&q=80'
};

export const DEMO_CUSTOMER: User = {
  id: 'usr-demo-1',
  name: 'Xaridor',
  email: 'b18193821@gmail.com',
  role: 'customer',
  phone: '+998 70 038 08 15',
  address: 'Toshkent shahri',
  avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80'
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('auramarket_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
    
  });

  useEffect(() => {
    if (user) {
      localStorage.setItem('auramarket_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('auramarket_user');
    }
  }, [user]);

  const loginWithPhone = (phone: string, name?: string, email?: string) => {
    const newUser: User = {
      id: 'usr-' + Date.now(),
      name: name?.trim() || 'Foydalanuvchi',
      phone: phone.trim(),
      email: email?.trim() || 'b18193821@gmail.com',
      role: 'customer',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80'
    };
    setUser(newUser);
  };

  const adminLogin = async (phoneOrEmail: string, password: string): Promise<User> => {
    const res = await api.adminLogin(phoneOrEmail, password);
    if (res.success && res.user) {
      setUser(res.user);
      return res.user;
    }
    throw new Error('Admin avtorizatsiyasida xatolik');
  };

  const login = (email: string, role: 'customer' | 'admin' = 'customer', name?: string) => {
    if (role === 'admin' || email.toLowerCase().includes('admin')) {
      setUser(DEMO_ADMIN);
    } else {
      setUser({
        id: 'usr-' + Date.now(),
        name: name || email.split('@')[0],
        email,
        role: 'customer',
        phone: '+998 70 038 08 15'
      });
    }
  };

  const register = (name: string, email: string, phone: string) => {
    const newUser: User = {
      id: 'usr-' + Date.now(),
      name,
      email: email || 'b18193821@gmail.com',
      phone: phone || '+998 70 038 08 15',
      role: 'customer'
    };
    setUser(newUser);
  };

  const logout = () => {
    setUser(null);
  };

  const loginAsDemoCustomer = () => {
    setUser(DEMO_CUSTOMER);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        loginWithPhone,
        adminLogin,
        register,
        logout,
        isAdmin: user?.role === 'admin',
        loginAsDemoCustomer
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
