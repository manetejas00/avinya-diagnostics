<?php

declare(strict_types=1);

class Constants
{
    public const APPOINTMENT_STATUSES = [
        'booking_confirmed' => 'Booking Confirmed',
        'appointment_scheduled' => 'Appointment Scheduled',
        'collection_agent_assigned' => 'Collection Agent Assigned',
        'collector_on_the_way' => 'Collector On The Way',
        'collector_arrived' => 'Collector Arrived',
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
        'collector_on_the_way' => 'Collector On The Way',
        'collector_arrived' => 'Collector Arrived',
        'sample_collection_pending' => 'Sample Collection Pending',
        'sample_collected' => 'Sample Collected',
        'sample_received' => 'Sample Received at Laboratory',
        'testing_in_progress' => 'Testing in Progress',
        'quality_check' => 'Quality Check',
        'report_ready' => 'Report Ready',
        'report_delivered' => 'Report Delivered',
    ];

    public const PRICING_STATUSES = [
        'valid' => 'Valid',
        'below_minimum_margin' => 'Below minimum margin',
        'incomplete' => 'Pricing incomplete',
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
        'cod' => 'Cash on Delivery (COD)',
        'card' => 'Card Payment',
        'online' => 'Pay Now / Online Payment',
        'cash' => 'Cash',
        'pay_at_lab' => 'Pay at Lab',
    ];

    /** Payment methods that require the temporary simulation mode (no live gateway yet). */
    public const SIMULATED_PAYMENT_METHODS = [
        'online',
        'card',
    ];

    public const PAYMENT_STATUSES = [
        'pending' => 'Pending',
        'paid' => 'Paid',
        'refunded' => 'Refunded',
    ];

    public const COLLECTION_METHODS = [
        'home_collection' => 'Home Collection',
    ];

    public const ROLES = [
        'super_admin' => 'Super Admin',
        'lab_admin' => 'Admin',
        'crm' => 'CRM',
        'lab_technician' => 'Lab Technician',
        'collection_staff' => 'Sample Collection Staff',
        'patient' => 'Patient',
    ];

    /** Operational roles allowed into the staff/admin area. */
    public const STAFF_ROLES = [
        'super_admin',
        'lab_admin',
        'crm',
        'lab_technician',
        'collection_staff',
    ];

    // ------------------------------------------------------------------
    // CRM
    // ------------------------------------------------------------------
    public const CRM_LEAD_STATUSES = [
        'new' => 'New',
        'contacted' => 'Contacted',
        'follow_up' => 'Follow-up',
        'qualified' => 'Qualified',
        'appointment_booked' => 'Appointment Booked',
        'converted' => 'Converted',
        'lost' => 'Lost',
    ];

    public const CRM_LEAD_SOURCES = [
        'website' => 'Website Enquiry',
        'phone' => 'Phone Enquiry',
        'walk_in' => 'Walk-in',
        'referral' => 'Referral',
        'instagram' => 'Instagram',
        'facebook' => 'Facebook',
        'google' => 'Google',
        'campaign' => 'Campaign',
        'other' => 'Other',
    ];

    public const CRM_LEAD_PRIORITIES = [
        'low' => 'Low',
        'medium' => 'Medium',
        'high' => 'High',
    ];

    public const CRM_ACTIVITY_TYPES = [
        'call' => 'Call',
        'email' => 'Email',
        'sms' => 'SMS',
        'meeting' => 'Meeting',
        'follow_up' => 'Follow-up',
        'note' => 'Note',
        'status_change' => 'Status Change',
    ];

    /** Activity types that can be created manually (status_change is system-generated). */
    public const CRM_CREATABLE_ACTIVITY_TYPES = [
        'call',
        'email',
        'sms',
        'meeting',
        'follow_up',
        'note',
    ];

    /** Staff roles that can be assigned CRM leads / activities. */
    public const CRM_ASSIGNABLE_ROLES = [
        'super_admin',
        'lab_admin',
        'crm',
    ];

    public static function crmLeadStatusLabel(string $status): string
    {
        return self::CRM_LEAD_STATUSES[$status] ?? ucwords(str_replace('_', ' ', $status));
    }

    public static function crmLeadSourceLabel(string $source): string
    {
        return self::CRM_LEAD_SOURCES[$source] ?? ucwords(str_replace('_', ' ', $source));
    }

    public static function crmPriorityLabel(string $priority): string
    {
        return self::CRM_LEAD_PRIORITIES[$priority] ?? ucfirst($priority);
    }

    public static function crmActivityTypeLabel(string $type): string
    {
        return self::CRM_ACTIVITY_TYPES[$type] ?? ucwords(str_replace('_', ' ', $type));
    }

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

    public static function pricingStatusLabel(string $status): string
    {
        return self::PRICING_STATUSES[$status] ?? ucwords(str_replace('_', ' ', $status));
    }
}
