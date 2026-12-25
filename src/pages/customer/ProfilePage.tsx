import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppDispatch, useAppSelector } from '@/src/store/hooks';
import { logoutUser, updateUserProfile } from '@/src/store/authSlice';
import { formatDateDisplay, getInitials } from '@/src/utils/format';
import { Input } from '@/src/components/ui/Input';
import { Button } from '@/src/components/ui/Button';

export function ProfilePage() {
  const { user, isSubmitting } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [company, setCompany] = useState(user?.company ?? '');
  const [nameError, setNameError] = useState<string | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setNameError(null);
    if (fullName.trim().length < 2) {
      setNameError('Full name must be at least 2 characters.');
      return;
    }

    const result = await dispatch(
      updateUserProfile({
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
        company: company.trim() || undefined,
      })
    );

    if (updateUserProfile.fulfilled.match(result)) {
      toast.success('Profile updated.');
    } else {
      toast.error(result.payload ?? 'Unable to update profile.');
    }
  };

  const handleLogout = async () => {
    await dispatch(logoutUser());
    toast.success('Signed out successfully.');
    navigate('/login');
  };

  if (!user) return null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">
          Profile
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Keep your contact information up to date for upcoming appointment confirmations.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-5 bg-slate-50/60">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-700 text-base font-semibold text-white">
              {getInitials(user.fullName)}
            </div>
            <div>
              <h2 className="font-semibold text-slate-900">{user.fullName}</h2>
              <p className="text-sm text-slate-500">
                {user.email} · Joined {formatDateDisplay(user.createdAt.slice(0, 10), 'MMM yyyy')}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            leftIcon={<LogOut className="h-4 w-4" />}
          >
            Sign Out
          </Button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Input
              label="Full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              error={nameError ?? undefined}
              required
            />
            <Input
              label="Email address"
              value={user.email}
              disabled
              hint="Contact support to change your email address."
            />
            <Input
              label="Phone number"
              placeholder="+1 (555) 000-0000"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <Input
              label="Company or organization"
              placeholder="Optional"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-5">
            <Button type="submit" isLoading={isSubmitting}>
              Save Changes
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
