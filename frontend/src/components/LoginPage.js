import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { toast } from 'sonner';
import { Eye, EyeOff, Shield, Database, Building } from 'lucide-react';
import axios from 'axios';

const LoginPage = ({ onLogin, API }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [loginToken, setLoginToken] = useState(''); // Store token from login
  const [showCompanySelection, setShowCompanySelection] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!email || !password) {
      toast.error('Email dan password harus diisi');
      return;
    }

    setLoading(true);
    
    try {
      const response = await axios.post(`${API}/kledo/login`, {
        email,
        password
      });

      if (response.data.success) {
        if (response.data.companies && response.data.companies.length > 0) {
          // Multiple companies - show selection
          setCompanies(response.data.companies);
          setLoginToken(response.data.token); // Store the universal token
          setShowCompanySelection(true);
          toast.success('Login berhasil! Silakan pilih perusahaan.');
        } else if (response.data.token) {
          // Direct login success (single company or token only)
          toast.success('Login berhasil! Mengarahkan ke dashboard...');
          onLogin(response.data.token);
        } else {
          toast.error('Tidak ada data perusahaan yang ditemukan.');
        }
      } else {
        toast.error(response.data.message || 'Login gagal. Periksa kredensial Anda.');
      }
    } catch (error) {
      console.error('Login error:', error);
      toast.error('Terjadi kesalahan saat login. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompanySelect = async (company) => {
    setSelectedCompany(company);
    setLoading(true);
    
    try {
      // Use the universal token from login
      const response = await axios.post(`${API}/kledo/select-company`, {
        company_id: company.id,
        token: loginToken
      });

      if (response.data.success && response.data.token) {
        // Save companies list for company switcher
        localStorage.setItem('kledo_companies', JSON.stringify(companies));
        
        toast.success(`Berhasil masuk ke ${company.name}!`);
        onLogin(response.data.token, company);
      } else {
        toast.error('Gagal mengakses perusahaan. Silakan coba lagi.');
      }
    } catch (error) {
      console.error('Company selection error:', error);
      toast.error('Terjadi kesalahan saat memilih perusahaan.');
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = () => {
    setShowCompanySelection(false);
    setCompanies([]);
    setSelectedCompany(null);
    setLoginToken('');
  };

  if (showCompanySelection) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cGF0dGVybiBpZD0iYSIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBwYXR0ZXJuVHJhbnNmb3JtPSJyb3RhdGUoNDUpIj48cGF0aCBkPSJtMCAwaDQwdjQwaC00MHoiIGZpbGw9Im5vbmUiLz48cGF0aCBkPSJtMCAwaDIwdjIwaC0yMHoiIGZpbGw9InJnYmEoNTksIDEzMCwgMjQ2LCAwLjAzKSIvPjwvcGF0dGVybj48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNhKSIvPjwvc3ZnPg==')] opacity-40"></div>
        
        <div className="relative z-10 w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-4 shadow-lg">
              <Building className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Pilih Perusahaan</h1>
            <p className="text-gray-600">Pilih perusahaan yang ingin Anda akses</p>
          </div>

          <Card className="glass-card shadow-2xl border-0">
            <CardHeader className="text-center pb-4">
              <CardTitle className="text-xl font-semibold text-gray-800">Daftar Perusahaan</CardTitle>
              <CardDescription className="text-gray-600">
                Email: {email}
              </CardDescription>
            </CardHeader>
            
            <CardContent>
              <div className="space-y-3">
                {companies.map((company) => (
                  <Button
                    key={company.id}
                    onClick={() => handleCompanySelect(company)}
                    disabled={loading}
                    variant="outline"
                    className="w-full h-16 justify-start border-gray-300 hover:bg-blue-50 hover:border-blue-300"
                  >
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                        {company.logo ? (
                          <img 
                            src={company.logo} 
                            alt={company.name}
                            className="w-8 h-8 rounded"
                          />
                        ) : (
                          <Building className="w-6 h-6 text-blue-600" />
                        )}
                      </div>
                      <div className="text-left">
                        <p className="font-medium text-gray-900">{company.name}</p>
                        <p className="text-sm text-gray-500">{company.domain}</p>
                      </div>
                    </div>
                  </Button>
                ))}
              </div>
              
              <div className="mt-6">
                <Button
                  onClick={handleBackToLogin}
                  variant="ghost"
                  className="w-full text-gray-600 hover:text-gray-800"
                  disabled={loading}
                >
                  ← Kembali ke Login
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cGF0dGVybiBpZD0iYSIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBwYXR0ZXJuVHJhbnNmb3JtPSJyb3RhdGUoNDUpIj48cGF0aCBkPSJtMCAwaDQwdjQwaC00MHoiIGZpbGw9Im5vbmUiLz48cGF0aCBkPSJtMCAwaDIwdjIwaC0yMHoiIGZpbGw9InJnYmEoNTksIDEzMCwgMjQ2LCAwLjAzKSIvPjwvcGF0dGVybj48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNhKSIvPjwvc3ZnPg==')] opacity-40"></div>
      
      <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-4 shadow-lg">
            <Database className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Kledo API Viewer</h1>
          <p className="text-gray-600">Masuk untuk mengakses data Kledo Anda</p>
        </div>

        <Card className="glass-card shadow-2xl border-0">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-2xl font-semibold text-gray-800">Masuk ke Akun</CardTitle>
            <CardDescription className="text-gray-600">
              Gunakan kredensial Kledo Anda untuk mengakses dashboard
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="nama@perusahaan.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  className="h-12 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    className="h-12 pr-12 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    disabled={loading}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
              
              <Button 
                type="submit" 
                className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl btn-hover"
                disabled={loading}
              >
                {loading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Memproses...</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <Shield className="w-5 h-5" />
                    <span>Masuk ke Dashboard</span>
                  </div>
                )}
              </Button>
            </form>
            
            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h4 className="text-sm font-medium text-blue-800 mb-2">Informasi Login:</h4>
              <ul className="text-xs text-blue-700 space-y-1">
                <li>• Gunakan email dan password akun Kledo Anda</li>
                <li>• Setelah login, pilih perusahaan yang ingin diakses</li>
                <li>• Token akan disimpan untuk sesi selanjutnya</li>
              </ul>
            </div>
          </CardContent>
        </Card>
        
        <div className="text-center mt-6 text-sm text-gray-500">
          Powered by <span className="font-semibold text-blue-600">Kledo API</span>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;