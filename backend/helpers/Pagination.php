<?php

declare(strict_types=1);

class Pagination
{
    /** @return array{0:int,1:int,2:int} [page, perPage, offset] */
    public static function params(int $defaultPerPage = 15): array
    {
        $page = max(1, (int) Request::queryParam('page', 1));
        $perPage = (int) Request::queryParam('per_page', $defaultPerPage);
        $perPage = min(100, max(1, $perPage));
        return [$page, $perPage, ($page - 1) * $perPage];
    }

    public static function meta(int $total, int $page, int $perPage): array
    {
        return [
            'page' => $page,
            'per_page' => $perPage,
            'total' => $total,
            'total_pages' => $total > 0 ? (int) ceil($total / $perPage) : 0,
        ];
    }
}
