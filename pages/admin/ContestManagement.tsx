
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { contestService } from '../../services/contestService';
import { Contest, ChallengeType } from '../../types';
import { Button } from '../../components/ui/Button';
import { Icons } from '../../components/ui/Icons';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { useAuth } from '../../contexts/AuthContext';

const ContestManagement: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [contests, setContests] = useState<Contest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  
  // Delete Modal State
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    // Only subscribe if we have a valid admin user ID
    if (!user?.id) return;

    const unsubscribe = contestService.subscribeToContests(user.id, 'admin', (data) => {
        setContests(data);
        setLoading(false);
    });
    return () => unsubscribe();
  }, [user?.id]);

  const handleEdit = (contest: Contest) => {
    navigate('/admin/contests/create', { state: { contest } });
  };

  const handleSubmissions = (contestId: string) => {
    navigate(`/admin/contests/${contestId}/submissions`);
  };

  const onRequestDelete = (id: string) => {
    setDeleteId(id);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    setIsDeleting(true);
    try {
        await contestService.deleteContest(deleteId);
    } catch (error) {
        console.error("Failed to delete", error);
    } finally {
        setIsDeleting(false);
        setDeleteId(null);
    }
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'Published': return 'success';
      case 'Archived': return 'neutral';
      case 'Draft': return 'warning';
      default: return 'info';
    }
  };

  const getContestContentSummary = (contest: Contest) => {
    if (contest.status === 'Draft') return null;

    switch (contest.type) {
      case ChallengeType.CODE:
        return `${contest.problems?.length || 0} Problems`;
      case ChallengeType.QUIZ:
        return `${contest.quizQuestions?.length || 0} Questions`;
      default:
        return "Requirements defined";
    }
  };

  const filteredContests = filter === 'All' 
    ? contests 
    : contests.filter(c => c.status === filter);

  return (
    <div className="space-y-6 min-h-[calc(100vh-100px)]">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-primary-medium pb-6">
        <div>
          <h2 className="text-2xl font-bold text-text-primary">Contest Management</h2>
          <p className="text-text-secondary">Create, edit, and manage programming contests.</p>
        </div>
        <Button 
            className="w-full sm:w-auto"
            onClick={() => navigate('/admin/contests/create')}
        >
          <Icons.Code className="w-4 h-4 mr-2" />
          Create New Contest
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {['All', 'Draft', 'Published', 'Archived'].map(status => (
            <button 
                key={status}
                onClick={() => setFilter(status)}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap border ${
                    filter === status 
                    ? 'bg-accent-blue text-white border-accent-blue' 
                    : 'bg-bg-card text-text-secondary border-primary-medium hover:bg-bg-hover hover:text-text-primary'
                }`}
            >
                {status}
            </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent-blue"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredContests.length === 0 ? (
              <div className="col-span-full py-12 text-center border-2 border-dashed border-primary-medium rounded-xl bg-bg-card/50">
                  <p className="text-text-secondary">No contests found.</p>
              </div>
          ) : (
            filteredContests.map((contest) => {
                const isDraft = contest.status === 'Draft';
                const summaryText = getContestContentSummary(contest);
                
                return (
                    <div key={contest.id} className="bg-bg-card rounded-xl shadow-lg border border-primary-medium p-5 flex flex-col justify-between hover:border-accent-blue/50 transition-all">
                    <div>
                        <div className="flex justify-between items-start mb-3">
                            <Badge variant={getStatusVariant(contest.status)}>{contest.status}</Badge>
                            <span className={`text-xs font-semibold px-2 py-1 rounded border ${
                                contest.difficulty === 'Easy' ? 'bg-status-success/10 text-status-success border-status-success/20' :
                                contest.difficulty === 'Medium' ? 'bg-status-warning/10 text-status-warning border-status-warning/20' :
                                'bg-status-danger/10 text-status-danger border-status-danger/20'
                            }`}>
                                {contest.difficulty}
                            </span>
                        </div>
                        <h3 className="font-bold text-lg text-text-primary mb-2 line-clamp-1">{contest.title}</h3>
                        <p className="text-sm text-text-secondary line-clamp-2 mb-4">{contest.description}</p>
                        
                        <div className="space-y-2 mb-4 text-xs text-text-disabled border-t border-primary-medium pt-3">
                            {summaryText && (
                                <div className="flex items-center gap-2">
                                     <Icons.Code className="w-3 h-3" />
                                     <span className="font-medium text-text-secondary">Content:</span> 
                                     {summaryText}
                                </div>
                            )}
                            <div className="flex items-center gap-2">
                                 <Icons.User className="w-3 h-3" />
                                 <span className="font-medium text-text-secondary">Status:</span> {contest.winners ? 'Ended' : isDraft ? 'Drafting' : 'Active'}
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col gap-2 pt-4 border-t border-primary-medium mt-2">
                        <button 
                            onClick={() => handleSubmissions(contest.id)}
                            disabled={isDraft}
                            className={`w-full px-3 py-2 text-sm font-medium text-white rounded transition-colors flex items-center justify-center gap-2 shadow-lg ${isDraft ? 'bg-primary-medium text-text-disabled cursor-not-allowed shadow-none' : 'bg-status-success hover:bg-opacity-90 shadow-green-900/20'}`}
                        >
                            <Icons.Trophy className="w-3 h-3" /> Evaluation & Submissions
                        </button>
                        <div className="flex gap-2">
                          <button 
                              onClick={() => handleEdit(contest)}
                              className="flex-1 px-3 py-2 text-sm font-medium text-accent-blue bg-accent-blue/10 border border-accent-blue/20 rounded hover:bg-accent-blue/20 transition-colors flex items-center justify-center gap-2"
                          >
                              <Icons.Settings className="w-3 h-3" /> Edit
                          </button>
                          <button 
                              onClick={() => onRequestDelete(contest.id)}
                              className="px-3 py-2 text-sm font-medium text-status-danger bg-status-danger/10 border border-status-danger/20 rounded hover:bg-status-danger/20 transition-colors flex items-center justify-center"
                              title="Delete Contest"
                          >
                              <Icons.X className="w-4 h-4" />
                          </button>
                        </div>
                    </div>
                    </div>
                );
            })
          )}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal 
        isOpen={!!deleteId} 
        onClose={() => setDeleteId(null)} 
        title="Delete Contest"
      >
        <div className="space-y-4">
            <p className="text-text-secondary">
                Are you sure you want to permanently delete this contest? 
                This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3 mt-6">
                <Button 
                    variant="secondary" 
                    onClick={() => setDeleteId(null)}
                    className="w-auto"
                >
                    Cancel
                </Button>
                <Button 
                    onClick={confirmDelete} 
                    isLoading={isDeleting}
                    variant="danger"
                    className="w-auto"
                >
                    Delete Permanently
                </Button>
            </div>
        </div>
      </Modal>
    </div>
  );
};

export default ContestManagement;
