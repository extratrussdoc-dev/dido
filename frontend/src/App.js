import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import './App.css';
import LoginPage from './components/LoginPage';
import Dashboard from './components/Dashboard';
import SalesPage from './components/SalesPage';
import PurchasesPage from './components/PurchasesPage';
import ExpensesPage from './components/ExpensesPage';
import ContactsPage from './components/ContactsPage';
import InventoryPage from './components/InventoryPage';
import ReportsPage from './components/ReportsPage';
import Sidebar from './components/Sidebar';
import { Toaster } from './components/ui/sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentCompany, setCurrentCompany] = useState(null);
  const [dataRefreshTrigger, setDataRefreshTrigger] = useState(0);

  useEffect(() => {
    // Check if token exists in localStorage
    const savedToken = localStorage.getItem('kledo_token');
    const savedCompany = localStorage.getItem('kledo_current_company');
    
    if (savedToken) {
      setToken(savedToken);
      setIsAuthenticated(true);
      // Set default axios authorization header
      axios.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`;
    }
    
    if (savedCompany) {
      try {
        setCurrentCompany(JSON.parse(savedCompany));
      } catch (error) {
        console.error('Error parsing saved company:', error);
      }
    }
    
    setLoading(false);
  }, []);

  const handleLogin = (newToken, company = null) => {
    setToken(newToken);
    setIsAuthenticated(true);
    localStorage.setItem('kledo_token', newToken);
    axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    
    if (company) {
      setCurrentCompany(company);
      localStorage.setItem('kledo_current_company', JSON.stringify(company));
    }
  };

  const handleLogout = () => {
    setToken(null);
    setIsAuthenticated(false);
    setCurrentCompany(null);
    localStorage.removeItem('kledo_token');
    localStorage.removeItem('kledo_current_company');
    localStorage.removeItem('kledo_companies');
    delete axios.defaults.headers.common['Authorization'];
  };

  const handleCompanyChange = (company, refresh = false) => {
    setCurrentCompany(company);
    localStorage.setItem('kledo_current_company', JSON.stringify(company));
    
    if (refresh) {
      // Trigger data refresh in all components
      setDataRefreshTrigger(prev => prev + 1);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage onLogin={handleLogin} API={API} />;
  }

  return (
    <BrowserRouter>
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar 
          onLogout={handleLogout} 
          API={API}
          currentCompany={currentCompany}
          onCompanyChange={handleCompanyChange}
        />
        <main className="flex-1 ml-64 p-8">
          <Routes>
            <Route path="/" element={<Dashboard API={API} currentCompany={currentCompany} refreshTrigger={dataRefreshTrigger} />} />
            <Route path="/dashboard" element={<Dashboard API={API} currentCompany={currentCompany} refreshTrigger={dataRefreshTrigger} />} />
            <Route path="/sales" element={<SalesPage API={API} currentCompany={currentCompany} refreshTrigger={dataRefreshTrigger} />} />
            <Route path="/purchases" element={<PurchasesPage API={API} currentCompany={currentCompany} refreshTrigger={dataRefreshTrigger} />} />
            <Route path="/expenses" element={<ExpensesPage API={API} currentCompany={currentCompany} refreshTrigger={dataRefreshTrigger} />} />
            <Route path="/contacts" element={<ContactsPage API={API} currentCompany={currentCompany} refreshTrigger={dataRefreshTrigger} />} />
            <Route path="/inventory" element={<InventoryPage API={API} currentCompany={currentCompany} refreshTrigger={dataRefreshTrigger} />} />
            <Route path="/reports" element={<ReportsPage API={API} currentCompany={currentCompany} refreshTrigger={dataRefreshTrigger} />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
        <Toaster />
      </div>
    </BrowserRouter>
  );
}

export default App;