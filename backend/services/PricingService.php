<?php

declare(strict_types=1);

/**
 * Central pricing calculator for diagnostic tests.
 *
 * Selling Amount = Net Amount x (1 + Markup % / 100)   (default markup 50%)
 * Profit Amount  = Selling Amount - Net Amount
 * Profit Margin  = Profit Amount / Selling Amount x 100  (minimum 20%)
 * Discount       = Standard Amount - Selling Amount (never negative)
 * Discount %     = Discount / Standard Amount x 100
 *
 * tests.price stores the Selling Amount (final customer price).
 */
class PricingService
{
    public const DEFAULT_MARKUP_PERCENT = 50.0;
    public const MIN_PROFIT_MARGIN_PERCENT = 20.0;

    public static function toMoney(mixed $value): ?float
    {
        if ($value === null || $value === '') {
            return null;
        }
        if (!is_numeric($value)) {
            return null;
        }
        return round((float) $value, 2);
    }

    public static function toPercent(mixed $value): ?float
    {
        if ($value === null || $value === '') {
            return null;
        }
        if (!is_numeric($value)) {
            return null;
        }
        return round((float) $value, 2);
    }

    /**
     * Pure calculation. Input keys:
     *   net_amount (nullable), standard_amount (nullable), markup_percent (nullable, default 50),
     *   selling_amount | price (nullable), existing_selling (nullable fallback when net is missing)
     *
     * When net_amount is missing the test is "incomplete": selling falls back to the supplied
     * selling amount / existing selling price, and profit/margin stay null.
     * When net_amount is present and the supplied selling amount differs from the markup-derived
     * amount, the selling amount is treated as a manual override and the markup is derived from it.
     */
    public static function compute(array $input): array
    {
        $net = self::toMoney($input['net_amount'] ?? null);
        $standard = self::toMoney($input['standard_amount'] ?? null);
        $markupGiven = self::toPercent($input['markup_percent'] ?? null);
        $markup = $markupGiven ?? self::DEFAULT_MARKUP_PERCENT;
        $sellingProvided = self::toMoney($input['selling_amount'] ?? $input['price'] ?? null);
        $fallbackSelling = self::toMoney($input['existing_selling'] ?? null);

        $discountAmount = null;
        $discountPercent = null;
        $profitAmount = null;
        $profitMargin = null;

        if ($net === null || $net <= 0) {
            $selling = $sellingProvided ?? $fallbackSelling ?? 0.0;
            $status = 'incomplete';
        } else {
            $fromMarkup = round($net * (1 + $markup / 100), 2);
            if ($sellingProvided !== null && abs($sellingProvided - $fromMarkup) >= 0.01) {
                $selling = $sellingProvided;
                $markup = round((($selling / $net) - 1) * 100, 2);
            } else {
                $selling = $fromMarkup;
            }
            $profitAmount = round($selling - $net, 2);
            $profitMargin = $selling > 0 ? round(($profitAmount / $selling) * 100, 2) : 0.0;
            $status = $profitMargin >= self::MIN_PROFIT_MARGIN_PERCENT ? 'valid' : 'below_minimum_margin';
        }

        if ($standard !== null && $standard > 0 && $selling > 0) {
            $discountAmount = round(max(0.0, $standard - $selling), 2);
            $discountPercent = round(($discountAmount / $standard) * 100, 2);
        }

        $discountAvailable = $discountAmount !== null && $discountAmount > 0;
        $sellingAboveStandard = $standard !== null && $standard > 0 && $selling > $standard;

        $warnings = [];
        if ($status === 'incomplete') {
            $warnings[] = 'Add the net amount to calculate profit and margin.';
        }
        if ($status === 'below_minimum_margin') {
            $warnings[] = sprintf(
                'Profit margin of %.2f%% is below the minimum %.0f%%.',
                (float) $profitMargin,
                self::MIN_PROFIT_MARGIN_PERCENT
            );
        }
        if ($sellingAboveStandard) {
            $warnings[] = 'Selling amount is higher than the standard amount.';
        }

        return [
            'net_amount' => $net,
            'standard_amount' => $standard,
            'markup_percent' => $markup,
            'selling_amount' => $selling,
            'discount_amount' => $discountAmount,
            'discount_percent' => $discountPercent,
            'profit_amount' => $profitAmount,
            'profit_margin_percent' => $profitMargin,
            'pricing_status' => $status,
            'discount_available' => $discountAvailable,
            'selling_above_standard' => $sellingAboveStandard,
            'margin_valid' => $status === 'valid',
            'warnings' => $warnings,
        ];
    }

    /**
     * Server-side validation. Blocks saving a test with a margin below 20% and blocks
     * publishing a test whose pricing is incomplete.
     */
    public static function assertSavable(array $computed, ?array $existing, string $resultingStatus, array $input = []): void
    {
        if ($computed['pricing_status'] === 'below_minimum_margin') {
            $message = sprintf(
                'Profit margin is %.2f%%, below the minimum %.0f%%. Increase the markup or selling amount.',
                (float) $computed['profit_margin_percent'],
                self::MIN_PROFIT_MARGIN_PERCENT
            );
            throw new HttpException($message, 422, [
                'markup_percent' => $message,
                'selling_amount' => $message,
            ]);
        }

        if ($computed['pricing_status'] !== 'incomplete') {
            return;
        }

        // Incomplete pricing may only remain on a test that is not being (re)published.
        if ($resultingStatus !== 'active') {
            return;
        }

        $grandfathered = $existing !== null
            && ($existing['status'] ?? '') === 'active'
            && ($existing['pricing_status'] ?? '') === 'incomplete'
            && !self::pricingTouched($existing, $computed);

        if ($grandfathered) {
            return;
        }

        $message = 'Enter the net amount so a valid profit margin can be calculated before publishing this test.';
        throw new HttpException($message, 422, ['net_amount' => $message]);
    }

    private static function pricingTouched(array $existing, array $computed): bool
    {
        $pairs = [
            'price' => $computed['selling_amount'],
            'net_amount' => $computed['net_amount'],
            'standard_amount' => $computed['standard_amount'],
            'markup_percent' => $computed['markup_percent'],
        ];
        foreach ($pairs as $column => $newValue) {
            $oldValue = self::toMoney($existing[$column] ?? null);
            $newValue = self::toMoney($newValue);
            if ($oldValue === null && $newValue === null) {
                continue;
            }
            if ($oldValue === null || $newValue === null || abs($oldValue - $newValue) >= 0.01) {
                return true;
            }
        }
        return false;
    }

    /**
     * Columns persisted on the tests table for a computed pricing result.
     */
    public static function storageColumns(array $computed): array
    {
        return [
            'price' => $computed['selling_amount'],
            'net_amount' => $computed['net_amount'],
            'standard_amount' => $computed['standard_amount'],
            'markup_percent' => $computed['markup_percent'],
            'profit_amount' => $computed['profit_amount'],
            'profit_margin_percent' => $computed['profit_margin_percent'],
            'discount_amount' => $computed['discount_amount'],
            'discount_percent' => $computed['discount_percent'],
            'pricing_status' => $computed['pricing_status'],
        ];
    }

    /**
     * Normalise a tests row for admin responses (typed numbers + flags + label).
     */
    public static function adminRow(array $row): array
    {
        foreach (['price', 'net_amount', 'standard_amount', 'markup_percent', 'profit_amount', 'profit_margin_percent', 'discount_amount', 'discount_percent'] as $key) {
            if (array_key_exists($key, $row) && $row[$key] !== null) {
                $row[$key] = (float) $row[$key];
            }
        }
        $row['selling_amount'] = isset($row['price']) ? (float) $row['price'] : null;
        $row['discount_available'] = isset($row['discount_amount']) && $row['discount_amount'] !== null && (float) $row['discount_amount'] > 0;
        $row['selling_above_standard'] = isset($row['standard_amount'], $row['price'])
            && $row['standard_amount'] !== null
            && (float) $row['standard_amount'] > 0
            && (float) $row['price'] > (float) $row['standard_amount'];
        if (isset($row['pricing_status'])) {
            $row['pricing_status_label'] = Constants::pricingStatusLabel((string) $row['pricing_status']);
        }
        return $row;
    }

    /**
     * Customer-safe pricing fields for a tests / package-items row.
     * Never includes net amount, markup, profit or margin.
     */
    public static function publicRow(array $row): array
    {
        $selling = isset($row['price']) ? (float) $row['price'] : (float) ($row['selling_amount'] ?? 0);
        $standard = isset($row['standard_amount']) && $row['standard_amount'] !== null ? (float) $row['standard_amount'] : null;
        $discountAmount = isset($row['discount_amount']) && $row['discount_amount'] !== null ? (float) $row['discount_amount'] : null;
        $discountPercent = isset($row['discount_percent']) && $row['discount_percent'] !== null ? (float) $row['discount_percent'] : null;

        if ($discountAmount === null && $standard !== null && $standard > 0) {
            $discountAmount = round(max(0.0, $standard - $selling), 2);
            $discountPercent = round(($discountAmount / $standard) * 100, 2);
        }

        $out = ['price' => $selling, 'selling_amount' => $selling];
        if ($standard !== null) {
            $out['standard_amount'] = $standard;
            $out['discount_amount'] = $discountAmount ?? 0.0;
            $out['discount_percent'] = $discountPercent ?? 0.0;
            $out['discount_available'] = ($discountAmount ?? 0.0) > 0;
        } else {
            $out['standard_amount'] = null;
            $out['discount_amount'] = null;
            $out['discount_percent'] = null;
            $out['discount_available'] = false;
        }
        return $out;
    }
}
