<?php

declare(strict_types=1);

/**
 * Minimal dependency-free XLSX writer (PHP zip only).
 * Cells are written as inline strings, which every spreadsheet application reads.
 */
class XlsxWriter
{
    /**
     * @param array<int, array{name:string, rows: array<int, array<int, string|int|float|null>>, widths?: array<int, int>}> $sheets
     * @return string Binary .xlsx content
     */
    public static function build(array $sheets): string
    {
        if (!class_exists('ZipArchive')) {
            throw new HttpException('XLSX support is not available on this server (PHP zip extension is missing).', 500);
        }
        if ($sheets === []) {
            throw new HttpException('No sheets to write.', 500);
        }

        $tmp = tempnam(sys_get_temp_dir(), 'xlsx_');
        if ($tmp === false) {
            throw new HttpException('Could not create a temporary file for the spreadsheet.', 500);
        }

        try {
            $zip = new ZipArchive();
            if ($zip->open($tmp, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
                throw new HttpException('Could not create the spreadsheet archive.', 500);
            }

            $sheetCount = count($sheets);
            $contentTypes = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                . '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
                . '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
                . '<Default Extension="xml" ContentType="application/xml"/>'
                . '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>';
            $workbookSheets = '';
            $workbookRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                . '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">';

            foreach (array_values($sheets) as $i => $sheet) {
                $n = $i + 1;
                $name = self::escape((string) ($sheet['name'] ?? ('Sheet' . $n)));
                $contentTypes .= '<Override PartName="/xl/worksheets/sheet' . $n . '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
                $workbookSheets .= '<sheet name="' . $name . '" sheetId="' . $n . '" r:id="rId' . $n . '"/>';
                $workbookRels .= '<Relationship Id="rId' . $n . '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' . $n . '.xml"/>';
                $zip->addFromString('xl/worksheets/sheet' . $n . '.xml', self::sheetXml($sheet['rows'] ?? [], $sheet['widths'] ?? []));
            }

            $contentTypes .= '</Types>';
            $workbookRels .= '</Relationships>';
            $workbook = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                . '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
                . '<sheets>' . $workbookSheets . '</sheets></workbook>';
            $rootRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                . '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                . '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
                . '</Relationships>';

            $zip->addFromString('[Content_Types].xml', $contentTypes);
            $zip->addFromString('_rels/.rels', $rootRels);
            $zip->addFromString('xl/workbook.xml', $workbook);
            $zip->addFromString('xl/_rels/workbook.xml.rels', $workbookRels);
            $zip->close();

            $content = file_get_contents($tmp);
            if ($content === false) {
                throw new HttpException('Could not read the generated spreadsheet.', 500);
            }
            return $content;
        } finally {
            @unlink($tmp);
        }
    }

    /**
     * @param array<int, array<int, string|int|float|null>> $rows
     * @param array<int, int> $widths column index => width
     */
    private static function sheetXml(array $rows, array $widths = []): string
    {
        $xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">';
        if ($widths !== []) {
            $xml .= '<cols>';
            foreach ($widths as $colIndex => $width) {
                $n = (int) $colIndex + 1;
                $xml .= '<col min="' . $n . '" max="' . $n . '" width="' . (int) $width . '" customWidth="1"/>';
            }
            $xml .= '</cols>';
        }
        $xml .= '<sheetData>';
        foreach (array_values($rows) as $rIndex => $row) {
            $r = $rIndex + 1;
            $xml .= '<row r="' . $r . '">';
            foreach (array_values($row) as $cIndex => $value) {
                if ($value === null || $value === '') {
                    continue;
                }
                $ref = XlsxReader::columnIndexToLetters((int) $cIndex) . $r;
                $xml .= '<c r="' . $ref . '" t="inlineStr"><is><t xml:space="preserve">' . self::escape((string) $value) . '</t></is></c>';
            }
            $xml .= '</row>';
        }
        $xml .= '</sheetData></worksheet>';
        return $xml;
    }

    private static function escape(string $value): string
    {
        $clean = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/u', '', $value) ?? $value;
        return htmlspecialchars($clean, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    }
}
