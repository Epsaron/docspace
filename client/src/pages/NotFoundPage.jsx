import { Link } from 'react-router-dom';
import { FileQuestion, ArrowLeft } from 'lucide-react';
import { Button } from '../components/common/Button.jsx';

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="text-center max-w-sm">
        <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
          <FileQuestion size={28} />
        </div>
        <h1 className="text-2xl font-semibold text-slate-900">Page not found</h1>
        <p className="text-sm text-slate-500 mt-2">
          The page you&apos;re looking for doesn&apos;t exist or may have been moved.
        </p>
        <Link to="/dashboard" className="inline-block mt-6">
          <Button size="sm" leftIcon={<ArrowLeft size={15} />}>
            Go to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}
