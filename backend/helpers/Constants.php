<?php

declare(strict_types=1);

class Constants
{
    public const APPOINTMENT_STATUSES = [
        'booking_confirmed' => 'Booking Confirmed',
        'appointment_scheduled' => 'Appointment Scheduled',
        'collection_agent_assigned' => 'Collection Agent Assigned',
        'sample_collection_pending' => 'Sample Collection Pending',
        'sample_collected' => 'Sample Collected',
        'sample_received' => 'Sample Received at Laboratory',
        'testing_in_progress' => 'Testing in Progress',
        'quality_check' => 'Quality Check',
        'report_ready' => 'Report Ready',
        'report_delivered' => 'Report Delivered',
        'cancelled' => 'Cancelled',
    ];

    /** Forward-only progression used for the visual tracker (excludes Cancelled). */
    public const TRACKING_FLOW = [
        'booking_confirmed' => 'Booking Confirmed',
        'appointment_scheduled' => 'Appointment Scheduled',
        'collection_agent_assigned' => 'Collection Agent Assigned',
        'sample_collection_pending' => 'Sample Collection Pending',
        'sample_collected' => 'Sample Collected',
        'sample_received' => 'Sample Received at Laboratory',
        'testing_in_progress' => 'Testing in Progress',
        'quality_check' => 'Quality Check',
        'report_ready' => 'Report Ready',
        'report_delivered' => 'Report Delivered',
    ];

    public const SAMPLE_COLLECTION_STATUSES = [
        'assigned' => 'Assigned',
        'pending' => 'Pending',
        'collected' => 'Collected',
        'not_collected' => 'Not Collected',
        'rescheduled' => 'Rescheduled',
        'received_at_lab' => 'Received at Lab',
    ];

    public const LAB_SAMPLE_STATUSES = [
        'pending' => 'Pending',
        'received' => 'Received',
        'processing' => 'Processing',
        'quality_check' => 'Quality Check',
        'completed' => 'Completed',
    ];

    public const REPORT_STATUSES = [
        'pending' => 'Pending',
        'uploaded' => 'Uploaded',
        'verified' => 'Verified',
        'published' => 'Published',
        'delivered' => 'Delivered',
    ];

    public const PAYMENT_METHODS = [
        'cash' => 'Cash',
        'online' => 'Online Payment',
        'pay_at_lab' => 'Pay at Lab',
    ];

    public const PAYMENT_STATUSES = [
        'pending' => 'Pending',
        'paid' => 'Paid',
        'refunded' => 'Refunded',
    ];

    public const COLLECTION_METHODS = [
        'lab_visit' => 'Lab Visit',
        'home_collection' => 'Home Collection',
    ];

    public const ROLES = [
        'super_admin' => 'Super Admin',
        'lab_admin' => 'Laboratory Admin',
        'receptionist' => 'Receptionist',
        'lab_technician' => 'Lab Technician',
        'collection_staff' => 'Sample Collection Staff',
        'patient' => 'Patient',
    ];

    /** Operational roles allowed into the staff/admin area. */
    public const STAFF_ROLES = [
        'super_admin',
        'lab_admin',
        'receptionist',
        'lab_technician',
        'collection_staff',
    ];

    public static function appointmentStatusLabel(string $status): string
    {
        return self::APPOINTMENT_STATUSES[$status] ?? ucwords(str_replace('_', ' ', $status));
    }

    public static function appointmentStatusOrder(string $status): int
    {
        $order = array_flip(array_keys(self::TRACKING_FLOW));
        return ($order[$status] ?? -1) + 1;
    }

    public static function sampleStatusLabel(string $status): string
    {
        return self::SAMPLE_COLLECTION_STATUSES[$status] ?? ucwords(str_replace('_', ' ', $status));
    }

    public static function reportStatusLabel(string $status): string
    {
        return self::REPORT_STATUSES[$status] ?? ucwords(str_replace('_', ' ', $status));
    }

    public static function paymentMethodLabel(string $method): string
    {
        return self::PAYMENT_METHODS[$method] ?? $method;
    }

    public static function paymentStatusLabel(string $status): string
    {
        return self::PAYMENT_STATUSES[$status] ?? $status;
    }

    public static function collectionMethodLabel(string $method): string
    {
        return self::COLLECTION_METHODS[$method] ?? $method;
    }
}
