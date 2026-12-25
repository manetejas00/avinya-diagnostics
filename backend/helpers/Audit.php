<?php

declare(strict_types=1);

class Audit
{
    public static function log(?int $userId, string $action, ?string $entityType = null, $entityId = null, array $metadata = []): void
    {
        try {
            Database::execute(
                'INSERT INTO audit_logs (user_id, action, entity_type, entity_id, ip_address, user_agent, metadata, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, NOW())',
                [
                    $userId,
                    $action,
                    $entityType,
                    $entityId === null ? null : (string) $entityId,
                    Request::ip(),
                    Request::userAgent(),
                    $metadata === [] ? null : json_encode($metadata, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                ]
            );
        } catch (Throwable $e) {
            Logger::error('Audit log failed', ['message' => $e->getMessage()]);
        }
    }
}
