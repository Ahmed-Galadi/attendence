'use client';
import { useState } from 'react';
import { DashboardShell } from '../../../components/layout/DashboardShell';
import { LeaveRequestForm } from '../../../components/leave/LeaveRequestForm';
import { LeaveRequestList } from '../../../components/leave/LeaveRequestList';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { Card, CardHeader, CardContent } from '../../../components/ui/Card';
import { useAuthStore } from '../../../store/authStore';

export default function LeavePage() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const user = useAuthStore((state) => state.user);
  const canRequestLeave = Boolean(user?.brandId);

  return (
    <DashboardShell title="Leave Management">
      <div className="space-y-6">
        {canRequestLeave && (
          <div className="flex justify-end">
            <Button onClick={() => setIsFormOpen(true)}>
              New Leave Request
            </Button>
          </div>
        )}

        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900">Leave Requests</h3>
          </CardHeader>
          <CardContent>
            <LeaveRequestList key={refreshKey} />
          </CardContent>
        </Card>

        <Modal
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          title="New Leave Request"
        >
          <LeaveRequestForm onSuccess={() => { setIsFormOpen(false); setRefreshKey((k) => k + 1); }} />
        </Modal>
      </div>
    </DashboardShell>
  );
}
