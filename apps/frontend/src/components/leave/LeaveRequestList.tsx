'use client';
import { useState, useEffect } from 'react';
import { leaveApi } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';
import { LeaveRequest } from '../../types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';
import { getApiErrorMessage } from '../../lib/errors';
import { format } from 'date-fns';
import { Skeleton } from '../ui/LoadingScreen';

const statusVariant = (status: string) => {
  switch (status) {
    case 'APPROVED': return 'success' as const;
    case 'REJECTED': return 'danger' as const;
    case 'PENDING': return 'warning' as const;
    default: return 'neutral' as const;
  }
};

export const LeaveRequestList = () => {
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string | undefined>(undefined);
  const [error, setError] = useState('');
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const user = useAuthStore((s) => s.user);
  const canReview = user?.role === 'TIER1_GLOBAL_ADMIN' || user?.role === 'TIER2_BRAND_MANAGER';

  const fetchLeaves = () => {
    setLoading(true);
    setError('');
    leaveApi.list(filter)
      .then(({ data }) => setLeaves(Array.isArray(data) ? data : []))
      .catch((err: unknown) => {
        setLeaves([]);
        setError(getApiErrorMessage(err, 'Could not load leave requests.'));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchLeaves(); }, [filter]);

  const handleReview = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    setReviewingId(id);
    setError('');
    try {
      await leaveApi.review(id, { status });
      fetchLeaves();
    } catch (e: unknown) {
      setError(getApiErrorMessage(e, `Could not ${status === 'APPROVED' ? 'approve' : 'reject'} the leave request.`));
    } finally {
      setReviewingId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex gap-2">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-8 w-24" />
          ))}
        </div>
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="rounded-xl border border-gray-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-6 w-20 rounded-full" />
                  <Skeleton className="h-4 w-24" />
                </div>
                <Skeleton className="h-3 w-20" />
              </div>
              <Skeleton className="mt-4 h-4 w-44" />
              <Skeleton className="mt-3 h-4 w-full" />
              <Skeleton className="mt-2 h-3 w-56" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && <ErrorMessage message={error} onRetry={fetchLeaves} />}

      <div className="flex gap-2">
        {['PENDING', 'APPROVED', 'REJECTED'].map((s) => (
          <Button
            key={s}
            variant={filter === s ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setFilter(filter === s ? undefined : s)}
          >
            {s}
          </Button>
        ))}
        {filter && (
          <Button variant="ghost" size="sm" onClick={() => setFilter(undefined)}>Clear</Button>
        )}
      </div>

      {leaves.length === 0 ? (
        <div className="text-center py-8 text-gray-500">No leave requests found.</div>
      ) : (
        <div className="space-y-3">
          {leaves.map((leave) => (
            <div key={leave.id} className="bg-white rounded-xl border border-gray-200 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant={statusVariant(leave.status)}>{leave.status}</Badge>
                  <span className="text-sm font-medium text-gray-900">{leave.type}</span>
                </div>
                <span className="text-xs text-gray-500">{format(new Date(leave.createdAt), 'MMM d, yyyy')}</span>
              </div>
              <p className="text-sm text-gray-600">
                {format(new Date(leave.startDate), 'MMM d')} — {format(new Date(leave.endDate), 'MMM d, yyyy')}
              </p>
              <p className="text-sm text-gray-700">{leave.reason}</p>
              {leave.user && (
                <p className="text-xs text-gray-500">
                  by {leave.user.firstName} {leave.user.lastName} ({leave.user.email})
                </p>
              )}
              {leave.reviewNote && (
                <p className="text-xs text-gray-500 italic">Review note: {leave.reviewNote}</p>
              )}
              {canReview && leave.status === 'PENDING' && leave.userId !== user?.id && (
                <div className="flex gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="primary"
                    loading={reviewingId === leave.id}
                    disabled={reviewingId !== null}
                    onClick={() => handleReview(leave.id, 'APPROVED')}
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={reviewingId !== null}
                    onClick={() => handleReview(leave.id, 'REJECTED')}
                  >
                    Reject
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
