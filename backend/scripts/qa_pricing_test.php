<?php

declare(strict_types=1);

/**
 * Dependency-free assertions for PricingService formulas and validation.
 * Run: php backend/scripts/qa_pricing_test.php
 */

require __DIR__ . '/../config/bootstrap.php';

$passed = 0;
$failed = 0;

function check(string $label, bool $condition, string $detail = ''): void
{
    global $passed, $failed;
    if ($condition) {
        $passed++;
        echo "  PASS  {$label}\n";
    } else {
        $failed++;
        echo "  FAIL  {$label}" . ($detail !== '' ? " — {$detail}" : '') . "\n";
    }
}

function near(?float $value, float $expected): bool
{
    return $value !== null && abs($value - $expected) < 0.005;
}

function expectBlocked(callable $fn): bool
{
    try {
        $fn();
        return false;
    } catch (HttpException $e) {
        return $e->getStatusCode() === 422;
    }
}

echo "PricingService formula checks\n";

// 1. Brief example: Net 100, Standard 250, Markup 50%
$c = PricingService::compute(['net_amount' => 100, 'standard_amount' => 250, 'markup_percent' => 50]);
check('100/250 @50% -> selling 150', near($c['selling_amount'], 150.00), var_export($c['selling_amount'], true));
check('100/250 @50% -> discount 100 (40%)', near($c['discount_amount'], 100.00) && near($c['discount_percent'], 40.00));
check('100/250 @50% -> profit 50, margin 33.33, valid', near($c['profit_amount'], 50.00) && near($c['profit_margin_percent'], 33.33) && $c['pricing_status'] === 'valid');
check('100/250 -> discount_available true', $c['discount_available'] === true);
check('100/250 -> selling above standard false', $c['selling_above_standard'] === false);

// 2. Net 500, Standard 600 -> selling 750 exceeds standard
$c = PricingService::compute(['net_amount' => 500, 'standard_amount' => 600, 'markup_percent' => 50]);
check('500/600 @50% -> selling 750', near($c['selling_amount'], 750.00));
check('500/600 -> selling above standard flagged, discount 0 (never negative)', $c['selling_above_standard'] === true && near($c['discount_amount'], 0.0) && near($c['discount_percent'], 0.0) && $c['discount_available'] === false);
check('500/600 -> warning present', count($c['warnings']) >= 1);

// 3. Net 1000, Standard 2000
$c = PricingService::compute(['net_amount' => 1000, 'standard_amount' => 2000, 'markup_percent' => 50]);
check('1000/2000 @50% -> selling 1500, discount 500 (25%)', near($c['selling_amount'], 1500.00) && near($c['discount_amount'], 500.00) && near($c['discount_percent'], 25.00));
check('1000/2000 -> profit 500, margin 33.33', near($c['profit_amount'], 500.00) && near($c['profit_margin_percent'], 33.33) && $c['pricing_status'] === 'valid');

// 4. Standard equals selling -> 0%
$c = PricingService::compute(['net_amount' => 100, 'standard_amount' => 150, 'markup_percent' => 50]);
check('standard == selling -> discount 0%', near($c['discount_amount'], 0.0) && near($c['discount_percent'], 0.0) && $c['discount_available'] === false);

// 5. Manual selling above standard -> no negative discount, warning
$c = PricingService::compute(['net_amount' => 100, 'standard_amount' => 250, 'markup_percent' => 50, 'selling_amount' => 300]);
check('manual selling 300 over standard 250 -> discount 0, above-standard warning', near($c['discount_amount'], 0.0) && $c['selling_above_standard'] === true);

// 6. Margin floor: markup 20 -> 16.67% blocked; 25 -> 20% valid; 50 -> 33.33%
$c = PricingService::compute(['net_amount' => 100, 'standard_amount' => 250, 'markup_percent' => 20]);
check('markup 20% -> selling 120, margin 16.67, below minimum', near($c['selling_amount'], 120.00) && near($c['profit_margin_percent'], 16.67) && $c['pricing_status'] === 'below_minimum_margin');
check('markup 20% -> assertSavable blocked (422)', expectBlocked(fn () => PricingService::assertSavable($c, null, 'inactive')));

$c = PricingService::compute(['net_amount' => 100, 'standard_amount' => 250, 'markup_percent' => 25]);
check('markup 25% -> margin exactly 20.00, valid', near($c['profit_margin_percent'], 20.00) && $c['pricing_status'] === 'valid');
PricingService::assertSavable($c, null, 'active');
check('markup 25% (20.00% margin) can be saved + published', true);

$c = PricingService::compute(['net_amount' => 100, 'markup_percent' => 50]);
check('default/discrete: 50% markup -> margin 33.33', near($c['profit_margin_percent'], 33.33));

$c = PricingService::compute(['net_amount' => 100, 'markup_percent' => null]);
check('missing markup defaults to 50%', near($c['markup_percent'], 50.0) && near($c['selling_amount'], 150.00));

// 7. Manual selling override
$c = PricingService::compute(['net_amount' => 200, 'standard_amount' => 400, 'markup_percent' => 50, 'selling_amount' => 260]);
check('manual selling 260 on net 200 -> markup derived 30.00, margin 23.08', near($c['markup_percent'], 30.00) && near($c['profit_margin_percent'], 23.08));
$c = PricingService::compute(['net_amount' => 200, 'standard_amount' => 400, 'markup_percent' => 50, 'selling_amount' => 220]);
check('manual selling 220 on net 200 -> margin 9.09 blocked', expectBlocked(fn () => PricingService::assertSavable(PricingService::compute(['net_amount' => 200, 'markup_percent' => 50, 'selling_amount' => 220]), null, 'inactive')));

// 8. Zero / missing standard amount handled safely
$c = PricingService::compute(['net_amount' => 100, 'standard_amount' => null, 'markup_percent' => 50]);
check('missing standard -> discount null, still valid', $c['discount_amount'] === null && $c['discount_percent'] === null && $c['pricing_status'] === 'valid');
$c = PricingService::compute(['net_amount' => 100, 'standard_amount' => 0, 'markup_percent' => 50]);
check('zero standard -> discount null, no division error', $c['discount_amount'] === null && $c['pricing_status'] === 'valid');

// 9. Incomplete pricing (no net) and publishing rules
$c = PricingService::compute(['markup_percent' => 50, 'selling_amount' => 450]);
check('missing net -> incomplete, profit/margin null', $c['pricing_status'] === 'incomplete' && $c['profit_amount'] === null && $c['profit_margin_percent'] === null);
check('new active test without net is blocked', expectBlocked(fn () => PricingService::assertSavable($c, null, 'active')));
$legacy = ['status' => 'active', 'pricing_status' => 'incomplete', 'price' => '450.00', 'net_amount' => null, 'standard_amount' => null, 'markup_percent' => '50.00'];
$legacyComputed = PricingService::compute(['markup_percent' => 50, 'selling_amount' => 450, 'existing_selling' => 450]);
PricingService::assertSavable($legacyComputed, $legacy, 'active');
check('legacy active incomplete test can be saved unchanged', true);
check('legacy incomplete test with changed price is blocked until cost entered', expectBlocked(fn () => PricingService::assertSavable(
    PricingService::compute(['markup_percent' => 50, 'selling_amount' => 500, 'existing_selling' => 500]),
    $legacy,
    'active'
)));

// 10. Rounding
$c = PricingService::compute(['net_amount' => 333, 'standard_amount' => 600, 'markup_percent' => 50]);
check('rounding: net 333 @50% -> 499.50 / profit 166.50 / margin 33.33', near($c['selling_amount'], 499.50) && near($c['profit_amount'], 166.50) && near($c['profit_margin_percent'], 33.33));

echo "\n{$passed} passed, {$failed} failed\n";
exit($failed === 0 ? 0 : 1);
