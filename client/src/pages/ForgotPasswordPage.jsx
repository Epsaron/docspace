import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Info, ArrowLeft } from 'lucide-react';
import { AuthLayout } from '../components/layout/AuthLayout.jsx';
import { Input } from '../components/common/Input.jsx';
import { Button } from '../components/common/Button.jsx';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email address to view password recovery options."
      footer={
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 font-medium text-indigo-600 hover:text-indigo-700"
        >
          <ArrowLeft size={15} />
          Back to sign in
        </Link>
      }
    >
      <div className="mb-4 rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-800 leading-relaxed flex items-start gap-2.5">
        <Info size={16} className="shrink-0 mt-0.5 text-amber-600" />
        <div>
          <p className="font-semibold text-amber-900">Scope Notice</p>
          <p className="mt-0.5">
            Outbound email delivery (SMTP/SendGrid/Resend) is not configured in this assessment environment, so automated password reset emails are intentionally disabled.
          </p>
        </div>
      </div>

      {submitted ? (
        <div className="space-y-4 text-sm text-slate-600 leading-relaxed">
          <p>
            You requested a reset for <span className="font-medium text-slate-900">{email}</span>. Because email delivery is not configured in this deployment, no email was sent.
          </p>
          <p className="text-xs text-slate-500">
            In production, this workflow would issue a short-lived signed token stored hashed in MongoDB and delivered via an email provider.
          </p>
          <Button variant="secondary" className="w-full" onClick={() => setSubmitted(false)}>
            Try another email
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Email address"
            type="email"
            placeholder="you@company.com"
            leftIcon={<Mail size={16} />}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError('');
            }}
            error={error}
          />
          <Button type="submit" className="w-full py-2.5">
            Continue
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
