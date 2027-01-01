'use client';

import { Check } from 'lucide-react';

const DEFAULT_LABELS = {
  booking_confirmed: 'Booking Confirmed',
  appointment_scheduled: 'Appointment Scheduled',
  collection_agent_assigned: 'Collection Agent Assigned',
  collector_on_the_way: 'Collector On The Way',
  collector_arrived: 'Collector Arrived',
  sample_collection_pending: 'Sample Collection Pending',
  sample_collected: 'Sample Collected',
  sample_received: 'Sample Received at Laboratory',
  testing_in_progress: 'Testing in Progress',
  quality_check: 'Quality Check',
  report_ready: 'Report Ready',
  report_delivered: 'Report Delivered',
};

/**
 * Horizontal status tracker. Accepts progress steps from the API:
 * [{ status, label, state: 'completed' | 'current' | 'pending' }].
 */
export default function ProgressTracker({ progress = [], status, cancelledReason }) {
  const steps = progress.length > 0
    ? progress
    : Object.keys(DEFAULT_LABELS).map((key) => ({
        status: key,
        label: DEFAULT_LABELS[key],
        state: 'pending',
      }));

  return (
    <div>
      {status === 'cancelled' && (
        <div className="alert alert-error">
          <span>This appointment was cancelled. {cancelledReason ? `Reason: ${cancelledReason}` : ''}</span>
        </div>
      )}
      <div className="tracker" role="list" aria-label="Appointment progress">
        {steps.map((step, index) => (
          <div className={`tracker-step ${step.state || 'pending'}`} key={step.status} role="listitem">
            <span className="tracker-dot" aria-hidden="true">
              {step.state === 'completed' ? <Check size={14} /> : index + 1}
            </span>
            <span className="tracker-label">{step.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
