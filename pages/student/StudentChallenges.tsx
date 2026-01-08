import React from 'react';

const StudentChallenges: React.FC = () => {
  return (
    <div>
        <h2 className="text-2xl font-bold text-text-primary mb-6">Weekly Challenges</h2>
        <div className="p-12 text-center bg-bg-card rounded-xl border border-dashed border-primary-medium">
            <p className="text-text-secondary">Weekly challenge details and submission area.</p>
        </div>
    </div>
  );
};
export default StudentChallenges;