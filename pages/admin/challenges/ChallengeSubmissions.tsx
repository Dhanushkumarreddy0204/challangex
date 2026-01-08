import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { challengeService } from '../../../services/challengeService';
import { Submission } from '../../../types';
import { Badge } from '../../../components/ui/Badge';

const ChallengeSubmissions: React.FC = () => {
  const { id } = useParams();
  const [submissions, setSubmissions] = useState<Submission[]>([]);

  useEffect(() => {
    if (id) {
        challengeService.getSubmissions(id).then(setSubmissions);
    }
  }, [id]);

  const getVerdictColor = (v: string) => {
      if (v === 'Accepted') return 'success';
      if (v === 'Pending') return 'warning';
      return 'danger';
  }

  return (
    <div className="space-y-6">
        <h2 className="text-2xl font-bold text-text-primary">Submissions</h2>
        <div className="bg-bg-card rounded-xl shadow-lg border border-primary-medium overflow-hidden">
            <table className="min-w-full divide-y divide-primary-medium">
                <thead className="bg-bg-app">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase">Student</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase">Problem ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase">Language</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase">Verdict</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase">Performance</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase">Time</th>
                    </tr>
                </thead>
                <tbody className="bg-bg-card divide-y divide-primary-medium">
                    {submissions.map(s => (
                        <tr key={s.id} className="hover:bg-bg-hover">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-text-primary">{s.userName}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-text-secondary">{s.problemId}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-text-secondary">{s.language}</td>
                            <td className="px-6 py-4 whitespace-nowrap">
                                <Badge variant={getVerdictColor(s.verdict)}>{s.verdict}</Badge>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-xs text-text-disabled">
                                {s.timeUsed} / {s.memoryUsed}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-text-disabled">
                                {new Date(s.submittedAt).toLocaleString()}
                            </td>
                        </tr>
                    ))}
                    {submissions.length === 0 && (
                        <tr><td colSpan={6} className="px-6 py-12 text-center text-text-disabled">No submissions yet.</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    </div>
  );
};

export default ChallengeSubmissions;