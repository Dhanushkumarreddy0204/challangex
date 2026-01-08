
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { adminProfileService } from '../../services/adminProfileService';
import { AdminProfile as IAdminProfile } from '../../types';
import { Icons } from '../../components/ui/Icons';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';

const AdminProfile: React.FC = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<IAdminProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  
  // Name Editing State
  const [isEditingName, setIsEditingName] = useState(false);
  const [editNameValue, setEditNameValue] = useState('');
  const [isSavingName, setIsSavingName] = useState(false);

  useEffect(() => {
    loadProfile();
  }, [user?.id]);

  const loadProfile = async () => {
    if (user?.id) {
      setLoading(true);
      const data = await adminProfileService.getMyProfile(user.id);
      setProfile(data);
      
      // Auto-trigger edit if name is missing or placeholder
      if (data && (!data.fullName || data.fullName.trim() === '')) {
          setEditNameValue('');
          setIsEditingName(true);
      } else if (data) {
          setEditNameValue(data.fullName);
      }
      
      setLoading(false);
    }
  };

  const handleCopyCode = () => {
    if (profile?.adminCode) {
      navigator.clipboard.writeText(profile.adminCode.toString());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSaveName = async () => {
      if (!user?.id || !editNameValue.trim()) return;
      setIsSavingName(true);
      try {
          await adminProfileService.updateProfileName(user.id, editNameValue.trim());
          setProfile(prev => prev ? { ...prev, fullName: editNameValue.trim() } : null);
          setIsEditingName(false);
      } catch (error) {
          console.error("Failed to save name", error);
      } finally {
          setIsSavingName(false);
      }
  };

  const formatDate = (isoString?: string) => {
      if (!isoString) return 'Not Available';
      try {
          return new Date(isoString).toLocaleString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
          });
      } catch (e) {
          return 'Invalid Date';
      }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-accent-blue"></div>
      </div>
    );
  }

  // Fallback displays
  const displayEmail = profile?.email || user?.email || 'No Email';
  const displayName = profile?.fullName || "Admin (Setup Required)";

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-text-primary mb-2">Admin Profile</h2>
        <p className="text-text-secondary">Manage your secure administrator identity.</p>
      </div>

      <div className="bg-bg-card border border-primary-medium rounded-2xl p-8 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-accent-blue/5 rounded-full blur-[100px] pointer-events-none -mr-20 -mt-20"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row gap-8 items-start">
          {/* Avatar Section */}
          <div className="flex flex-col items-center gap-4">
            <div className="w-32 h-32 rounded-full bg-bg-app border-4 border-primary-medium flex items-center justify-center text-6xl font-black text-transparent bg-clip-text bg-gradient-to-br from-accent-blue to-accent-purple shadow-xl">
              {displayName.charAt(0)}
            </div>
            <div className="flex flex-col items-center">
               <Badge variant={profile?.status === 'active' ? 'success' : 'danger'}>
                  {profile?.status?.toUpperCase() || 'UNKNOWN'}
               </Badge>
            </div>
          </div>

          {/* Details Section */}
          <div className="flex-1 space-y-6 w-full">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-text-disabled uppercase tracking-wider">Full Name</label>
                    <button 
                        onClick={() => { setEditNameValue(profile?.fullName || ''); setIsEditingName(true); }}
                        className="text-[10px] text-accent-blue hover:underline uppercase font-bold"
                    >
                        Edit
                    </button>
                </div>
                <div className="text-lg font-medium text-text-primary border-b border-primary-medium pb-2 truncate">
                  {displayName}
                </div>
              </div>
              
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-text-disabled uppercase tracking-wider">Email Address</label>
                <div className="text-lg font-medium text-text-primary border-b border-primary-medium pb-2 truncate">
                  {displayEmail}
                </div>
              </div>
            </div>

            {/* Admin Code Card */}
            <div className="bg-bg-app rounded-xl p-6 border border-primary-medium mt-4">
              <div className="flex justify-between items-center mb-3">
                <label className="text-xs font-black text-accent-blue uppercase tracking-widest flex items-center gap-2">
                  <Icons.Lock className="w-3 h-3" />
                  Unique Admin Code
                </label>
                {copied && <span className="text-xs text-status-success font-bold animate-in fade-in">Copied!</span>}
              </div>
              
              <div className="flex items-center gap-3">
                <div className="flex-1 bg-[#0F0F15] text-accent-blue font-mono text-3xl font-bold px-4 py-4 rounded-lg border border-primary-medium tracking-[0.5em] text-center shadow-inner select-all">
                  {profile?.adminCode || '----'}
                </div>
                <button 
                  onClick={handleCopyCode}
                  className="p-4 bg-primary-medium hover:bg-accent-blue text-text-secondary hover:text-white rounded-lg transition-colors shadow-lg"
                  title="Copy Code"
                  disabled={!profile?.adminCode}
                >
                  {copied ? <Icons.Zap className="w-6 h-6" /> : <Icons.Layers className="w-6 h-6" />}
                </button>
              </div>
              <p className="text-xs text-text-disabled mt-3 leading-relaxed">
                This code is generated uniquely for your account and cannot be changed. 
                Use it for verifying your identity in system logs and internal audits.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2">
               <div className="bg-bg-app/50 p-3 rounded-lg border border-primary-medium">
                  <span className="block text-[10px] text-text-disabled uppercase font-bold">Account Created</span>
                  <span className="text-sm text-text-secondary">
                    {formatDate(profile?.createdAt)}
                  </span>
               </div>
               <div className="bg-bg-app/50 p-3 rounded-lg border border-primary-medium">
                  <span className="block text-[10px] text-text-disabled uppercase font-bold">Last Login</span>
                  <span className="text-sm text-text-secondary">
                    {formatDate(profile?.lastLoginAt)}
                  </span>
               </div>
            </div>
          </div>
        </div>
      </div>

      {/* Name Edit Modal */}
      <Modal isOpen={isEditingName} onClose={() => { if(profile?.fullName) setIsEditingName(false); }} title="Update Profile Name">
          <div className="space-y-4">
              <p className="text-text-secondary text-sm">Please enter your full name for the administrator records.</p>
              <Input 
                label="Full Name" 
                value={editNameValue} 
                onChange={(e) => setEditNameValue(e.target.value)} 
                placeholder="e.g. John Doe"
                autoFocus
              />
              <div className="flex justify-end gap-3 pt-2">
                  {profile?.fullName && (
                      <Button variant="secondary" onClick={() => setIsEditingName(false)} className="w-auto">Cancel</Button>
                  )}
                  <Button onClick={handleSaveName} isLoading={isSavingName} className="w-auto">Save Changes</Button>
              </div>
          </div>
      </Modal>
    </div>
  );
};

export default AdminProfile;
