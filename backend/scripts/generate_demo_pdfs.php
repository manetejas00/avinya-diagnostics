<?php

declare(strict_types=1);

/**
 * Generates dummy PDF report files for seeded reports (development / QA only).
 * Usage: php backend/scripts/generate_demo_pdfs.php
 */

require __DIR__ . '/../config/bootstrap.php';

function buildDemoPdf(string $title, string $body): string
{
    $escape = static function (string $text): string {
        return str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], $text);
    };

    $content = "BT /F1 18 Tf 72 750 Td (" . $escape($title) . ") Tj ET\n"
        . "BT /F1 11 Tf 72 720 Td (" . $escape($body) . ") Tj ET\n"
        . "BT /F1 10 Tf 72 690 Td (This is a dummy PDF report for development and QA only. Not a medical diagnosis.) Tj ET";

    $objects = [
        1 => "<< /Type /Catalog /Pages 2 0 R >>",
        2 => "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        3 => "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
        4 => "<< /Length " . strlen($content) . " >>\nstream\n" . $content . "\nendstream",
        5 => "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ];

    $pdf = "%PDF-1.4\n";
    $offsets = [];
    foreach ($objects as $number => $object) {
        $offsets[$number] = strlen($pdf);
        $pdf .= $number . " 0 obj\n" . $object . "\nendobj\n";
    }

    $xrefPos = strlen($pdf);
    $pdf .= "xref\n0 " . (count($objects) + 1) . "\n";
    $pdf .= "0000000000 65535 f \n";
    foreach ($offsets as $offset) {
        $pdf .= sprintf("%010d 00000 n \n", $offset);
    }
    $pdf .= "trailer\n<< /Size " . (count($objects) + 1) . " /Root 1 0 R >>\nstartxref\n" . $xrefPos . "\n%%EOF";

    return $pdf;
}

$templateDir = config('storage.templates');
$reportsDir = (string) config('storage.reports');
if (!is_dir($templateDir)) {
    mkdir($templateDir, 0775, true);
}
if (!is_dir($reportsDir)) {
    mkdir($reportsDir, 0775, true);
}

$templatePath = rtrim($templateDir, '/\\') . '/demo-report.pdf';
$template = buildDemoPdf('Avinya Diagnostics — Demo Report', 'Dummy report PDF for development and QA testing.');
file_put_contents($templatePath, $template);
echo "Template written: {$templatePath}\n";

$rows = Database::fetchAll('SELECT id, report_id, file_name, original_name FROM report_files');
$created = 0;
foreach ($rows as $row) {
    $target = rtrim($reportsDir, '/\\') . '/' . basename((string) $row['file_name']);
    if (!is_file($target)) {
        $report = Database::fetchOne('SELECT report_number FROM reports WHERE id = ?', [(int) $row['report_id']]);
        $number = $report['report_number'] ?? ('RPT-' . $row['report_id']);
        file_put_contents($target, buildDemoPdf('Avinya Diagnostics — Demo Report', 'Demo report number: ' . $number));
        $created++;
    }
}
echo "Demo report files created: {$created} (total report_files rows: " . count($rows) . ")\n";
