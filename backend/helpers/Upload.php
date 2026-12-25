<?php

declare(strict_types=1);

class Upload
{
    /**
     * Validate and store a PDF upload in a private storage directory.
     *
     * @return array{file_name: string, original_name: string, mime_type: string, file_size: int}
     */
    public static function pdf(array $file, string $destDir): array
    {
        if (!isset($file['error'])) {
            throw new HttpException('No file was uploaded.', 422);
        }
        if (is_array($file['error'])) {
            throw new HttpException('Invalid upload payload.', 422);
        }

        switch ((int) $file['error']) {
            case UPLOAD_ERR_OK:
                break;
            case UPLOAD_ERR_INI_SIZE:
            case UPLOAD_ERR_FORM_SIZE:
                throw new HttpException('The uploaded file is too large.', 422);
            case UPLOAD_ERR_NO_FILE:
                throw new HttpException('Please choose a PDF file to upload.', 422);
            default:
                throw new HttpException('File upload failed. Please try again.', 422);
        }

        $maxBytes = (int) config('uploads.max_report_bytes', 5 * 1024 * 1024);
        $size = (int) ($file['size'] ?? 0);
        if ($size <= 0 || $size > $maxBytes) {
            $maxMb = round($maxBytes / (1024 * 1024), 1);
            throw new HttpException("The uploaded file must be smaller than {$maxMb} MB.", 422);
        }

        $originalName = (string) ($file['name'] ?? 'report.pdf');
        $originalName = basename(str_replace(['\\', "\0"], ['/', ''], $originalName));
        if ($originalName === '' || $originalName === '.') {
            $originalName = 'report.pdf';
        }
        $originalName = mb_substr($originalName, 0, 255);

        $extension = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));
        if ($extension !== 'pdf') {
            throw new HttpException('Only PDF report files are accepted.', 422);
        }

        if (!is_uploaded_file($file['tmp_name'])) {
            throw new HttpException('Invalid upload source.', 422);
        }

        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($file['tmp_name']) ?: '';
        $allowed = (array) config('uploads.allowed_mimes', ['application/pdf']);
        if (!in_array($mime, $allowed, true)) {
            throw new HttpException('Uploaded file content is not a valid PDF.', 422);
        }

        if (!is_dir($destDir) && !@mkdir($destDir, 0775, true) && !is_dir($destDir)) {
            throw new HttpException('Report storage is not writable. Please contact the administrator.', 500);
        }

        $fileName = 'report_' . bin2hex(random_bytes(16)) . '.pdf';
        $destination = rtrim($destDir, '/\\') . '/' . $fileName;

        if (!move_uploaded_file($file['tmp_name'], $destination)) {
            throw new HttpException('Could not save the uploaded report.', 500);
        }
        @chmod($destination, 0640);

        return [
            'file_name' => $fileName,
            'original_name' => $originalName,
            'mime_type' => 'application/pdf',
            'file_size' => $size,
        ];
    }
}
