<?php

declare(strict_types=1);

/**
 * Shared-database compatibility layer for Avinya Diagnostics.
 *
 * When SHARED_DB_ENABLED=true, all Diagnostics queries against unprefixed
 * table names are transparently prefixed with avd_ so both websites can share
 * one MySQL database per environment without table-name collisions.
 * Central admin tables (adm_*) are never rewritten.
 */
final class PrefixedPDO extends PDO
{
    private const PREFIX = 'avd_';
    private const TABLES = [
        'roles', 'permissions', 'role_permissions', 'users', 'auth_tokens',
        'patients', 'patient_family_members', 'collection_staff', 'test_categories',
        'tests', 'test_packages', 'test_package_items', 'time_slots',
        'laboratory_settings', 'appointment_sequences', 'appointments',
        'appointment_tests', 'appointment_status_history', 'sample_collections',
        'collection_blocked_dates', 'schema_migrations', 'test_imports',
        'sample_tracking', 'laboratory_samples', 'reports', 'report_files',
        'invoices', 'payments', 'notifications', 'contact_messages', 'faqs',
        'audit_logs', 'rate_limits', 'crm_lead_sequences', 'crm_leads',
        'crm_activities', 'test_centers',
    ];

    private function prefixSql(string $sql): string
    {
        $pattern = '/\b(FROM|JOIN|INTO|UPDATE|TABLE)\s+`?(' . implode('|', self::TABLES) . ')`?\b/i';
        return preg_replace_callback(
            $pattern,
            static fn (array $m): string => $m[1] . ' `' . self::PREFIX . $m[2] . '`',
            $sql
        ) ?? $sql;
    }

    public function prepare(string $query, array $options = []): PDOStatement|false
    {
        return parent::prepare($this->prefixSql($query), $options);
    }

    public function query(string $query, ?int $fetchMode = null, mixed ...$fetchModeArgs): PDOStatement|false
    {
        return parent::query($this->prefixSql($query), $fetchMode, ...$fetchModeArgs);
    }

    public function exec(string $statement): int|false
    {
        return parent::exec($this->prefixSql($statement));
    }
}
