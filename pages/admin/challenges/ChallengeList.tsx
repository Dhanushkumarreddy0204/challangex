
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { challengeService } from '../../../services/challengeService';
import { Challenge } from '../../../types';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Icons } from '../../../components/ui/Icons';
import { Modal } from '../../../components/ui/Modal';
import { useAuth } from '../../../contexts/AuthContext';

const AdminChallengeList: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    loadChallenges();
  }, [user]);

  const loadChallenges = async () => {
    if (!user?.id) return;
    setLoading(true);
    const data = await challengeService.getChallenges(user.id, 'admin');
    setChallenges(data);
    setLoading(false);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    setIsDeleting(true);
    try {
        await challengeService.deleteChallenge(deleteId);
        await loadChallenges();
    } catch (e) {
        console.error(e);
    } finally {
        setIsDeleting(false);
        setDeleteId(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Live': return 'success';
      case 'Scheduled': return 'info';
      case 'Draft': return 'warning';
      case 'Closed': return 'neutral';
      default: return 'neutral';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text-primary">Weekly Challenges</h2>
          <p className="text-text-secondary">Manage coding challenges and assignments.</p>
        </div>
        <div className="flex gap-2">
            <Button className="w-auto" variant="secondary" onClick={() => {}}>
                <Icons.TrendingUp className="w-4 h-4 mr-2" /> Export
            </Button>
            <Button className="w-auto" onClick={() => navigate('/admin/challenges/create')}>
                <Icons.Code className="w-4 h-4 mr-2" /> Create Challenge
            </Button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent-blue inline-block"></div></div>
      ) : (
        <div className="bg-bg-card rounded-xl shadow-lg border border-primary-medium overflow-hidden">
          <table className="min-w-full divide-y divide-primary-medium">
            <thead className="bg-bg-app">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Title</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Problems</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Date Range</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-text-secondary uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-bg-card divide-y divide-primary-medium">
              {challenges.map((c) => (
                <tr key={c.id} className="hover:bg-bg-hover">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-text-primary">{c.title}</div>
                    <div className="text-xs text-text-secondary">{c.assignedLanguages?.join(', ')}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge variant={getStatusColor(c.status)}>{c.status}</Badge>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-text-secondary">
                    {c.problems?.length || 0}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-xs text-text-secondary">
                    <div>Start: {new Date(c.startDate).toLocaleDateString()}</div>
                    <div>End: {new Date(c.endDate).toLocaleDateString()}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                    <button onClick={() => navigate(`/admin/challenges/${c.id}/submissions`)} className="text-accent-blue hover:text-white">Submissions</button>
                    <button onClick={() => navigate(`/admin/challenges/create`, { state: { challenge: c } })} className="text-text-primary hover:text-accent-blue">Edit</button>
                    <button onClick={() => setDeleteId(c.id)} className="text-status-danger hover:text-red-400">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {challenges.length === 0 && <div className="p-8 text-center text-text-disabled">No challenges found.</div>}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Delete Challenge">
          <div className="space-y-4">
              <p className="text-text-secondary leading-relaxed">
                  Are you sure you want to permanently delete this challenge? This action will also remove all associated student submissions.
              </p>
              <div className="flex justify-end gap-3 pt-4">
                  <Button variant="secondary" onClick={() => setDeleteId(null)} className="w-auto px-6">Cancel</Button>
                  <Button variant="danger" onClick={confirmDelete} isLoading={isDeleting} className="w-auto px-8">Delete Permanently</Button>
              </div>
          </div>
      </Modal>
    </div>
  );
};

export default AdminChallengeList;
