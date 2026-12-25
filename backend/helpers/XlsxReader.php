<?php

declare(strict_types=1);

/**
 * Minimal dependency-free XLSX reader (PHP zip + DOM only).
 * Reads the first worksheet of an .xlsx workbook and returns a 2D array of
 * strings (row 0 = first sheet row, column 0 = column A).
 */
class XlsxReader
{
    private const MAX_UNCOMPRESSED_ENTRY_BYTES = 20 * 1024 * 1024;
    private const SHEET_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    private const REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    private const PKG_REL_NS = 'http://schemas.openxmlformats.org/package/2006/relationships';

    /**
     * @return array<int, array<int, string>>
     */
    public static function readFile(string $path): array
    {
        if (!class_exists('ZipArchive')) {
            throw new HttpException('XLSX support is not available on this server (PHP zip extension is missing). Save the file as CSV instead.', 422);
        }

        $zip = new ZipArchive();
        $opened = $zip->open($path);
        if ($opened !== true) {
            throw new HttpException('The XLSX file could not be opened. It may be corrupted or password protected.', 422);
        }

        try {
            $sheetPath = self::firstSheetPath($zip);
            $sheetXml = self::readEntry($zip, $sheetPath);
            if ($sheetXml === null || $sheetXml === '') {
                throw new HttpException('The XLSX file does not contain a readable worksheet.', 422);
            }
            $shared = self::sharedStrings($zip);
            $rows = self::parseSheet($sheetXml, $shared);
            if ($rows === []) {
                throw new HttpException('The XLSX file contains no rows.', 422);
            }
            return $rows;
        } finally {
            $zip->close();
        }
    }

    private static function readEntry(ZipArchive $zip, string $name): ?string
    {
        $stat = $zip->statName($name);
        if ($stat === false) {
            return null;
        }
        if ((int) ($stat['size'] ?? 0) > self::MAX_UNCOMPRESSED_ENTRY_BYTES) {
            throw new HttpException('The XLSX file is too large to read (uncompressed limit exceeded).', 422);
        }
        $content = $zip->getFromName($name);
        return $content === false ? null : $content;
    }

    private static function firstSheetPath(ZipArchive $zip): string
    {
        $workbook = self::readEntry($zip, 'xl/workbook.xml');
        if ($workbook !== null) {
            $dom = self::loadXml($workbook);
            if ($dom !== null) {
                $xp = new DOMXPath($dom);
                $xp->registerNamespace('m', self::SHEET_NS);
                $xp->registerNamespace('r', self::REL_NS);
                $sheet = $xp->query('//m:sheets/m:sheet')->item(0);
                if ($sheet instanceof DOMElement) {
                    $relId = $sheet->getAttributeNS(self::REL_NS, 'id');
                    if ($relId !== '') {
                        $rels = self::relationshipMap($zip);
                        if (isset($rels[$relId])) {
                            $target = ltrim($rels[$relId], '/');
                            if (!str_starts_with($target, 'xl/')) {
                                $target = 'xl/' . $target;
                            }
                            return $target;
                        }
                    }
                }
            }
        }
        return 'xl/worksheets/sheet1.xml';
    }

    /**
     * @return array<string, string> relationship id => target
     */
    private static function relationshipMap(ZipArchive $zip): array
    {
        $map = [];
        $rels = self::readEntry($zip, 'xl/_rels/workbook.xml.rels');
        if ($rels === null) {
            return $map;
        }
        $dom = self::loadXml($rels);
        if ($dom === null) {
            return $map;
        }
        $xp = new DOMXPath($dom);
        $xp->registerNamespace('p', self::PKG_REL_NS);
        foreach ($xp->query('//p:Relationship') as $rel) {
            if ($rel instanceof DOMElement) {
                $id = $rel->getAttribute('Id');
                $target = $rel->getAttribute('Target');
                if ($id !== '' && $target !== '') {
                    $map[$id] = $target;
                }
            }
        }
        return $map;
    }

    /**
     * @return array<int, string>
     */
    private static function sharedStrings(ZipArchive $zip): array
    {
        $xml = self::readEntry($zip, 'xl/sharedStrings.xml');
        if ($xml === null || $xml === '') {
            return [];
        }
        $dom = self::loadXml($xml);
        if ($dom === null) {
            return [];
        }
        $xp = new DOMXPath($dom);
        $xp->registerNamespace('m', self::SHEET_NS);
        $strings = [];
        foreach ($xp->query('//m:sst/m:si') as $si) {
            $text = '';
            foreach ($xp->query('.//m:t', $si) as $t) {
                $text .= $t->textContent;
            }
            $strings[] = $text;
        }
        return $strings;
    }

    /**
     * @param array<int, string> $shared
     * @return array<int, array<int, string>>
     */
    private static function parseSheet(string $xml, array $shared): array
    {
        $dom = self::loadXml($xml);
        if ($dom === null) {
            throw new HttpException('The XLSX worksheet could not be parsed.', 422);
        }
        $xp = new DOMXPath($dom);
        $xp->registerNamespace('m', self::SHEET_NS);

        $rows = [];
        $maxCols = 0;
        foreach ($xp->query('//m:sheetData/m:row') as $rowNode) {
            $cells = [];
            $colCursor = 0;
            foreach ($xp->query('m:c', $rowNode) as $cell) {
                $colIndex = $colCursor;
                $ref = $cell->getAttribute('r');
                if ($ref !== '' && preg_match('/^([A-Z]+)/', strtoupper($ref), $m)) {
                    $colIndex = self::columnLettersToIndex($m[1]);
                }
                $colCursor = $colIndex + 1;

                $type = $cell->getAttribute('t');
                $value = '';
                if ($type === 'inlineStr') {
                    $value = '';
                    foreach ($xp->query('.//m:is//m:t', $cell) as $t) {
                        $value .= $t->textContent;
                    }
                } else {
                    $vNode = $xp->query('m:v', $cell)->item(0);
                    $raw = $vNode instanceof DOMNode ? $vNode->textContent : '';
                    if ($type === 's') {
                        $value = $shared[(int) $raw] ?? '';
                    } elseif ($type === 'b') {
                        $value = $raw === '1' ? 'TRUE' : 'FALSE';
                    } elseif ($type === 'e') {
                        $value = '';
                    } else {
                        $value = $raw;
                    }
                }
                $cells[$colIndex] = (string) $value;
                $maxCols = max($maxCols, $colIndex + 1);
            }
            $rows[] = $cells;
        }

        $normalized = [];
        foreach ($rows as $cells) {
            $line = [];
            for ($i = 0; $i < $maxCols; $i++) {
                $line[$i] = $cells[$i] ?? '';
            }
            $normalized[] = $line;
        }
        return $normalized;
    }

    private static function loadXml(string $xml): ?DOMDocument
    {
        $previous = libxml_use_internal_errors(true);
        $dom = new DOMDocument();
        $ok = $dom->loadXML($xml, LIBXML_NONET | LIBXML_NOCDATA | LIBXML_COMPACT);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);
        return $ok ? $dom : null;
    }

    public static function columnLettersToIndex(string $letters): int
    {
        $index = 0;
        foreach (str_split(strtoupper($letters)) as $char) {
            $index = $index * 26 + (ord($char) - 64);
        }
        return $index - 1;
    }

    public static function columnIndexToLetters(int $index): string
    {
        $letters = '';
        $index++;
        while ($index > 0) {
            $remainder = ($index - 1) % 26;
            $letters = chr(65 + $remainder) . $letters;
            $index = intdiv($index - 1, 26);
        }
        return $letters;
    }
}
