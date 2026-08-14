import { useMemo, useState } from 'react';
import axios from 'axios';

const initialSignup = {
  name: '',
  email: '',
  password: '',
  role: 'anganwadi_worker',
  center_code: '',
  district: '',
};

const initialLogin = {
  email: '',
  password: '',
};

const AuthPanel = ({ apiBase, onAuthSuccess, authMessage }) => {
  const [mode, setMode] = useState('login');
  const [formData, setFormData] = useState(initialLogin);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [selectedPortal, setSelectedPortal] = useState('worker');

  const portalOptions = [
    { id: 'worker', label: 'Anganwadi Worker', description: 'Child record and kit distribution entry', role: 'anganwadi_worker' },
    { id: 'inventory', label: 'Inventory', description: 'Stock and inventory view', role: 'admin_officer' },
    { id: 'checker', label: 'Checker', description: 'Checker monitoring view', role: 'admin_officer' },
  ];

  const selectedPortalConfig = portalOptions.find((option) => option.id === selectedPortal) || portalOptions[0];

  const endpoint = useMemo(() => {
    if (mode === 'forgot') {
      return `${apiBase}/auth/forgot-password`;
    }
    return `${apiBase}/auth/${mode === 'login' ? 'login' : 'signup'}`;
  }, [apiBase, mode]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage('');

    try {
      const payload = mode === 'signup'
        ? {
            ...formData,
            role: selectedPortalConfig.role,
            center_code: formData.center_code?.trim() || '',
            district: formData.district?.trim() || '',
          }
        : mode === 'forgot'
          ? { email: formData.email, newPassword: formData.password }
          : formData;

      const response = await axios.post(endpoint, payload);

      if (mode === 'forgot') {
        setMessage(response.data.message || 'Password reset successful.');
        setTimeout(() => {
          setMode('login');
          setFormData(initialLogin);
          setMessage('');
        }, 1800);
        return;
      }

      const { token, user } = response.data;
      onAuthSuccess?.(user, token, rememberMe, selectedPortal);
      setMessage(mode === 'login' ? 'Signed in successfully.' : 'Account created successfully.');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setFormData(nextMode === 'signup' ? { ...initialSignup, role: selectedPortalConfig.role } : initialLogin);
    setMessage('');
    setShowPassword(false);
  };

  const handlePortalSelect = (portalId) => {
    setSelectedPortal(portalId);
    setFormData((prev) => ({
      ...prev,
      role: portalId === 'worker' ? 'anganwadi_worker' : 'admin_officer',
    }));
    setMessage('');
  };

  return (
    <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex flex-col gap-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">Choose your portal</h2>
            <p className="text-sm text-slate-600">Sign in to access worker, inventory, or checker features.</p>
          </div>
          <div className="mb-6">
            <div className='flex rounded-full bg-slate p-1 mb-4'>
              <button type="button"
                
                className={`w-1/2 rounded-full px-3 py-.5 text-sm font-medium transition-all ${mode === 'login' ? 'bg-teal-600 text-white shadow-sm':'text-slate-600 hover:text-slate-900'}`}
                onClick={() => switchMode('login')}
              >
                Login
              </button>
              <button type="button"
                className={`w-1/2 rounded-full px-3 py-.5 text-sm font-medium transition-all ${mode === 'signup' ? 'bg-teal-600 text-white shadow-sm':'text-slate-600 hover:text-slate-900'}`}
                onClick={() => switchMode('signup')}
              >
                Sign Up
              </button>
            </div>
            <div className='text-right'>
              <button type="button"
                className="text-xs font-medium text-teal-600 hover:undeerline"
                onClick={() => switchMode('forgot')}
              >
                Forgot Password?
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-2 md:grid-cols-3">
          {portalOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => handlePortalSelect(option.id)}
              className={`rounded-xl border px-3 py-2 text-left ${selectedPortal === option.id ? 'border-teal-600 bg-teal-50 text-teal-700' : 'border-slate-200 bg-white text-slate-700'}`}
            >
              <p className="text-sm font-semibold">{option.label}</p>
              <p className="text-xs text-slate-500">{option.description}</p>
            </button>
          ))}
        </div>
      </div>

      {authMessage ? <p className="mb-3 text-sm text-slate-600">{authMessage}</p> : null}

      <form onSubmit={handleSubmit} className="grid gap-3 md:grid-cols-2">
        {mode === 'signup' && (
          <>
            <label className="text-sm font-medium text-slate-700">
              Name
              <input name="name" value={formData.name || ''} onChange={handleChange} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Access type
              <div className="mt-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-600">
                {selectedPortalConfig.label}
              </div>
            </label>
            <label className="text-sm font-medium text-slate-700">
              Center Code
              <input name="center_code" value={formData.center_code || ''} onChange={handleChange} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="text-sm font-medium text-slate-700">
              District
              <input name="district" value={formData.district || ''} onChange={handleChange} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
          </>
        )}

        <label className="text-sm font-medium text-slate-700">
          Email
          <input type="email" name="email" value={formData.email || ''} onChange={handleChange} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
        </label>

        {(mode === 'login' || mode === 'signup' || mode === 'forgot') && (
          <label className="text-sm font-medium text-slate-700">
            {mode === 'forgot' ? 'New password' : 'Password'}
            <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2">
              <input type={showPassword ? 'text' : 'password'} name="password" value={formData.password || ''} onChange={handleChange} required className="w-full outline-none" />
              <button type="button" onClick={() => setShowPassword((prev) => !prev)} className="text-sm font-medium text-teal-700">
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </label>
        )}

        <div className="md:col-span-2 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {mode !== 'forgot' ? (
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={rememberMe} onChange={() => setRememberMe((prev) => !prev)} className="h-4 w-4 rounded border-slate-300" />
              Keep me signed in
            </label>
          ) : <span className="text-sm text-slate-500">Set a new password for your account.</span>}
          <div className="flex items-center gap-3">
            <button type="submit" disabled={isSubmitting} className="rounded-lg bg-teal-600 px-4 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:bg-teal-400">
              {isSubmitting ? 'Working…' : mode === 'login' ? 'Login' : mode === 'forgot' ? 'Reset password' : 'Create account'}
            </button>
            {message ? <p className="text-sm text-slate-600">{message}</p> : null}
          </div>
        </div>
      </form>
    </div>
  );
};

export default AuthPanel;
