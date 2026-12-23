import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { roleHomePath } from '../lib/format';
import { Button } from '../components/ui/Button';

export const UnauthorizedPage: React.FC = () => {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-[#F4F7F6] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-2xl border border-[#E0E8E5] p-8 text-center shadow-[0_12px_36px_-16px_rgba(7,59,53,0.14)]">
        <div className="h-12 w-12 rounded-2xl bg-[#FDECEC] text-[#DC2626] flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-[#182522]">Access Denied</h1>
        <p className="text-sm text-[#78847F] mt-2 leading-relaxed">
          Your current account does not have permission to access this portal. Role permissions are strictly enforced on the backend.
        </p>
        <div className="mt-6 flex justify-center">
          <Link to={user ? roleHomePath(user.role) : '/login'}>
            <Button variant="accent">Return to My Portal</Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
