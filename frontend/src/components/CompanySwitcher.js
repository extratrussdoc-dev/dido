import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { 
  Building, 
  ChevronDown, 
  Check,
  RefreshCw 
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

const CompanySwitcher = ({ API, currentCompany, onCompanyChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    // Load companies from localStorage or fetch them
    const savedCompanies = localStorage.getItem('kledo_companies');
    if (savedCompanies) {
      try {
        setCompanies(JSON.parse(savedCompanies));
      } catch (error) {
        console.error('Error parsing saved companies:', error);
      }
    }
  }, []);

  const handleCompanySwitch = async (company) => {
    if (company.id === currentCompany?.id) {
      setIsOpen(false);
      return;
    }

    setSwitching(true);
    try {
      const token = localStorage.getItem('kledo_token');
      const response = await axios.post(`${API}/kledo/select-company`, {
        company_id: company.id,
        token: token
      });

      if (response.data.success) {
        // Update the token if a new one is provided
        if (response.data.token) {
          localStorage.setItem('kledo_token', response.data.token);
          axios.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
        }
        
        // Update current company in localStorage
        localStorage.setItem('kledo_current_company', JSON.stringify(company));
        
        toast.success(`Berhasil beralih ke ${company.name}`);
        onCompanyChange(company);
        setIsOpen(false);
      } else {
        toast.error('Gagal beralih perusahaan. Silakan coba lagi.');
      }
    } catch (error) {
      console.error('Company switch error:', error);
      toast.error('Terjadi kesalahan saat beralih perusahaan.');
    } finally {
      setSwitching(false);
    }
  };

  const refreshData = () => {
    if (onCompanyChange && currentCompany) {
      onCompanyChange(currentCompany, true); // true indicates refresh
    }
  };

  if (!companies.length || !currentCompany) {
    return null;
  }

  return (
    <div className="relative">
      <Button
        onClick={() => setIsOpen(!isOpen)}
        variant="outline"
        className="w-full justify-between bg-white border-gray-300 hover:bg-gray-50"
        disabled={switching}
      >
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
            {currentCompany.logo ? (
              <img 
                src={currentCompany.logo} 
                alt={currentCompany.name}
                className="w-6 h-6 rounded"
              />
            ) : (
              <Building className="w-4 h-4 text-blue-600" />
            )}
          </div>
          <div className="text-left">
            <p className="font-medium text-gray-900 text-sm truncate max-w-32">
              {currentCompany.name}
            </p>
            <p className="text-xs text-gray-500 truncate max-w-32">
              {currentCompany.domain}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            onClick={(e) => {
              e.stopPropagation();
              refreshData();
            }}
            variant="ghost"
            size="sm"
            className="p-1 h-6 w-6"
            title="Refresh Data"
          >
            <RefreshCw className="w-3 h-3" />
          </Button>
          <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </div>
      </Button>

      {isOpen && (
        <>
          {/* Overlay to close dropdown when clicking outside */}
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)}
            style={{ pointerEvents: 'auto' }}
          />
          <div className="absolute top-full left-0 right-0 mt-2 z-50">
            <Card className="shadow-lg border-0">
              <CardContent className="p-2">
                <div className="space-y-1">
                  {companies.map((company) => (
                  <Button
                    key={company.id}
                    onClick={() => handleCompanySwitch(company)}
                    variant="ghost"
                    className={`w-full justify-start h-auto p-3 ${
                      company.id === currentCompany.id 
                        ? 'bg-blue-50 text-blue-700' 
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                    disabled={switching}
                  >
                    <div className="flex items-center space-x-3 w-full">
                      <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                        {company.logo ? (
                          <img 
                            src={company.logo} 
                            alt={company.name}
                            className="w-6 h-6 rounded"
                          />
                        ) : (
                          <Building className="w-4 h-4 text-blue-600" />
                        )}
                      </div>
                      <div className="text-left flex-1">
                        <p className="font-medium text-sm">{company.name}</p>
                        <p className="text-xs text-gray-500">{company.domain}</p>
                      </div>
                      {company.id === currentCompany.id && (
                        <Check className="w-4 h-4 text-blue-600" />
                      )}
                    </div>
                  </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {switching && (
        <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center rounded">
          <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}
    </div>
  );
};

export default CompanySwitcher;