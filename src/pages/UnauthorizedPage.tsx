import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { roleHomePath } from '../lib/format';
import { Button } from '../components/ui/Button';

export const UnauthorizedPage: React.FC = () => {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm">
        <div className="h-12 w-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">Access Denied</h1>
        <p className="text-sm text-slate-500 mt-2">
          Your current account does not have permission to access this portal. Role permissions are strictly enforced on the backend.
        </p>
        <div className="mt-6 flex justify-center">
          <Link to={user ? roleHomePath(user.role) : '/login'}>
            <Button>Return to My Portal</Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
