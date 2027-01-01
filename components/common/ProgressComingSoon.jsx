'use client';

import { BellRing } from 'lucide-react';

/**
 * Temporary inline "coming soon" card shown in place of the patient-facing
 * appointment progress tracker while TRACKING_COMING_SOON is enabled.
 * Contains no step list, booking status data or progress indicators.
 */
export default function ProgressComingSoon({
  title = 'Appointment progress tracking is coming soon',
}) {
  return (
    <div className="progress-cs" role="status">
      <span className="progress-cs-icon" aria-hidden="true"><BellRing size={22} /></span>
      <div className="progress-cs-body">
        <div className="progress-cs-top">
          <h3>{title}</h3>
          <span className="progress-cs-pill">Coming Soon</span>
        </div>
        <p>
          We are working on bringing you real-time updates on your diagnostic bookings, home sample
          collection and report status. Our tracking experience will be available soon.
        </p>
        <p className="progress-cs-note">
          Your booking details, report and invoice stay available on this page. Your current booking
          status is shown above.
        </p>
      </div>
    </div>
  );
}
