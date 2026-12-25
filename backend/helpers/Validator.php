<?php

declare(strict_types=1);

class Validator
{
    /**
     * Validate data against a set of rules. Returns an associative array of
     * field => error message. Empty array means valid.
     *
     * Supported rules: required, string, integer, numeric, email, date,
     * boolean, array, in:a,b,c, min:N, max:N, regex:/.../, confirmed
     */
    public static function validate(array $data, array $rules): array
    {
        $errors = [];

        foreach ($rules as $field => $ruleDef) {
            $fieldRules = is_array($ruleDef) ? $ruleDef : explode('|', (string) $ruleDef);
            $value = $data[$field] ?? null;

            $isRequired = in_array('required', $fieldRules, true);
            $isEmpty = $value === null || $value === '' || (is_array($value) && $value === []);

            if ($isEmpty) {
                if ($isRequired) {
                    $errors[$field] = self::label($field) . ' is required.';
                }
                continue;
            }

            foreach ($fieldRules as $rule) {
                if ($rule === 'required' || $rule === 'nullable') {
                    continue;
                }

                $name = $rule;
                $param = null;
                if (str_contains($rule, ':')) {
                    [$name, $param] = explode(':', $rule, 2);
                }

                switch ($name) {
                    case 'string':
                        if (!is_string($value) && !is_numeric($value)) {
                            $errors[$field] = self::label($field) . ' must be text.';
                        }
                        break;

                    case 'integer':
                        if (filter_var($value, FILTER_VALIDATE_INT) === false) {
                            $errors[$field] = self::label($field) . ' must be a whole number.';
                        }
                        break;

                    case 'numeric':
                        if (!is_numeric($value)) {
                            $errors[$field] = self::label($field) . ' must be a number.';
                        }
                        break;

                    case 'email':
                        if (!is_string($value) || !filter_var($value, FILTER_VALIDATE_EMAIL)) {
                            $errors[$field] = self::label($field) . ' must be a valid email address.';
                        }
                        break;

                    case 'date':
                        $timestamp = is_string($value) ? strtotime($value) : false;
                        if ($timestamp === false || date('Y-m-d', $timestamp) !== $value) {
                            $errors[$field] = self::label($field) . ' must be a valid date (YYYY-MM-DD).';
                        }
                        break;

                    case 'boolean':
                        if (!in_array($value, [true, false, 0, 1, '0', '1'], true)) {
                            $errors[$field] = self::label($field) . ' must be true or false.';
                        }
                        break;

                    case 'array':
                        if (!is_array($value)) {
                            $errors[$field] = self::label($field) . ' must be a list.';
                        }
                        break;

                    case 'in':
                        $allowed = explode(',', (string) $param);
                        if (!in_array((string) $value, $allowed, true)) {
                            $errors[$field] = self::label($field) . ' must be one of: ' . implode(', ', $allowed) . '.';
                        }
                        break;

                    case 'min':
                        if (is_numeric($value) && !is_string($value)) {
                            if ((float) $value < (float) $param) {
                                $errors[$field] = self::label($field) . ' must be at least ' . $param . '.';
                            }
                        } elseif (mb_strlen((string) $value) < (int) $param) {
                            $errors[$field] = self::label($field) . ' must be at least ' . $param . ' characters.';
                        }
                        break;

                    case 'max':
                        if (is_numeric($value) && !is_string($value)) {
                            if ((float) $value > (float) $param) {
                                $errors[$field] = self::label($field) . ' must not be greater than ' . $param . '.';
                            }
                        } elseif (mb_strlen((string) $value) > (int) $param) {
                            $errors[$field] = self::label($field) . ' must not exceed ' . $param . ' characters.';
                        }
                        break;

                    case 'regex':
                        $pattern = (string) $param;
                        if (!(strlen($pattern) >= 2 && $pattern[0] === '/' && $pattern[strlen($pattern) - 1] === '/')) {
                            $pattern = '#' . str_replace('#', '\\#', $pattern) . '#';
                        }
                        if ((!is_string($value) && !is_numeric($value)) || !preg_match($pattern, (string) $value)) {
                            $errors[$field] = self::label($field) . ' has an invalid format.';
                        }
                        break;

                    case 'confirmed':
                        $confirmation = $data[$field . '_confirmation'] ?? null;
                        if ((string) $value !== (string) $confirmation) {
                            $errors[$field] = self::label($field) . ' confirmation does not match.';
                        }
                        break;
                }
            }
        }

        return $errors;
    }

    public static function validateOrFail(array $data, array $rules): void
    {
        $errors = self::validate($data, $rules);
        if ($errors !== []) {
            throw new HttpException('Please correct the highlighted fields.', 422, $errors);
        }
    }

    private static function label(string $field): string
    {
        return ucfirst(str_replace(['_', '-'], ' ', $field));
    }
}
