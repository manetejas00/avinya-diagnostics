<?php

declare(strict_types=1);

class AppointmentService
{
    // ------------------------------------------------------------------
    // Booking
    // ------------------------------------------------------------------
    public static function validateBookingInput(array $input): void
    {
        Validator::validateOrFail($input, [
            'appointment_date' => 'required|date',
            'time_slot_id' => 'required|integer',
            'collection_method' => 'required|in:home_collection',
            'collection_address' => 'max:500',
            'contact_name' => 'max:150',
            'contact_mobile' => 'max:20',
            'alternate_mobile' => 'max:20',
            'address_flat' => 'max:100',
            'address_building' => 'max:150',
            'address_street' => 'max:190',
            'address_area' => 'max:150',
            'address_city' => 'max:100',
            'address_state' => 'max:100',
            'address_pincode' => 'max:6',
            'special_instructions' => 'max:1000',
            'payment_method' => 'required|in:cash,online,pay_at_lab',
        ]);

        // The online method is a development-only simulation. Never allow it
        // to mark a production booking as paid without a verified gateway.
        if (config('app.env') === 'production' && ($input['payment_method'] ?? null) === 'online') {
            throw new HttpException(
                'Online payment is not available yet. Please choose payment at the laboratory.',
                422,
                ['payment_method' => 'Online payment is not available yet.']
            );
        }

        $testIds = $input['test_ids'] ?? [];
        $packageIds = $input['package_ids'] ?? [];
        if (!is_array($testIds) || !is_array($packageIds)) {
            throw new HttpException('Selected tests or packages are invalid.', 422, ['items' => 'Invalid selection.']);
        }
        if ($testIds === [] && $packageIds === []) {
            throw new HttpException('Please select at least one test or package.', 422, ['items' => 'Select at least one test or package.']);
        }
        if (count($testIds) > 30 || count($packageIds) > 10) {
            throw new HttpException('Too many items selected in one booking.', 422, ['items' => 'Please reduce the number of selected tests.']);
        }
    }

    private const ADDRESS_TEXT_FIELDS = [
        'contact_name', 'contact_mobile', 'alternate_mobile',
        'address_flat', 'address_building', 'address_street', 'address_area',
        'address_city', 'address_state', 'address_pincode',
    ];

    private static function collectAddressInput(array $input, array $existing = []): array
    {
        $out = [];
        foreach (self::ADDRESS_TEXT_FIELDS as $field) {
            $raw = array_key_exists($field, $input) ? $input[$field] : ($existing[$field] ?? null);
            $value = $raw === null ? '' : trim((string) $raw);
            $out[$field] = $value === '' ? null : $value;
        }
        foreach (['latitude', 'longitude'] as $field) {
            $raw = array_key_exists($field, $input) ? $input[$field] : ($existing[$field] ?? null);
            $out[$field] = ($raw === null || $raw === '' || !is_numeric($raw)) ? null : round((float) $raw, 6);
        }
        return $out;
    }

    private static function hasStructuredAddress(array $address): bool
    {
        foreach (['address_flat', 'address_building', 'address_street', 'address_area', 'address_city', 'address_state', 'address_pincode'] as $field) {
            if (($address[$field] ?? null) !== null) {
                return true;
            }
        }
        return false;
    }

    private static function validateAddress(array $address, bool $requireStructured): void
    {
        $errors = [];
        if (($address['address_pincode'] ?? null) !== null && !preg_match('/^[1-9][0-9]{5}$/', (string) $address['address_pincode'])) {
            $errors['address_pincode'] = 'Enter a valid 6-digit PIN code.';
        }
        foreach (['contact_mobile' => 'Mobile number', 'alternate_mobile' => 'Alternate contact number'] as $field => $label) {
            if (($address[$field] ?? null) !== null && !preg_match('/^[0-9+\-\s]{7,20}$/', (string) $address[$field])) {
                $errors[$field] = $label . ' must be a valid phone number.';
            }
        }
        if (($address['latitude'] ?? null) !== null && ((float) $address['latitude'] < -90 || (float) $address['latitude'] > 90)) {
            $errors['latitude'] = 'Latitude must be between -90 and 90.';
        }
        if (($address['longitude'] ?? null) !== null && ((float) $address['longitude'] < -180 || (float) $address['longitude'] > 180)) {
            $errors['longitude'] = 'Longitude must be between -180 and 180.';
        }
        if ($requireStructured) {
            $required = [
                'address_flat' => 'Flat / house number is required.',
                'address_area' => 'Area / locality is required.',
                'address_city' => 'City is required.',
                'address_state' => 'State is required.',
                'address_pincode' => 'PIN code is required.',
                'contact_mobile' => 'Mobile number is required.',
            ];
            foreach ($required as $field => $message) {
                if (($address[$field] ?? null) === null && !isset($errors[$field])) {
                    $errors[$field] = $message;
                }
            }
        }
        if ($errors !== []) {
            throw new HttpException('Please correct the highlighted fields.', 422, $errors);
        }
    }

    private static function composeAddress(array $address): string
    {
        $parts = [];
        foreach (['address_flat', 'address_building', 'address_street', 'address_area', 'address_city', 'address_state'] as $field) {
            if (!empty($address[$field])) {
                $parts[] = (string) $address[$field];
            }
        }
        if (!empty($address['address_pincode'])) {
            $parts[] = 'PIN ' . $address['address_pincode'];
        }
        return mb_substr(implode(', ', $parts), 0, 500);
    }

    public static function create(array $input, array $actor): array
    {
        self::validateBookingInput($input);

        $patientId = (int) ($input['patient_id'] ?? 0);
        $patient = PatientService::getById($patientId);
        if ($patient === null) {
            throw new HttpException('Please select a valid patient.', 422, ['patient_id' => 'Patient not found.']);
        }

        $date = (string) $input['appointment_date'];
        $today = date('Y-m-d');
        if ($date < $today) {
            throw new HttpException('Appointment date cannot be in the past.', 422, ['appointment_date' => 'Choose today or a future date.']);
        }
        if (SettingsService::isDateBlocked($date)) {
            throw new HttpException('No appointments are available on the selected date. Please choose another date.', 422, ['appointment_date' => 'The selected date is unavailable (laboratory holiday).']);
        }

        $slotId = (int) $input['time_slot_id'];
        $method = (string) $input['collection_method'];
        $legacyAddress = trim((string) ($input['collection_address'] ?? ''));
        $instructions = trim((string) ($input['special_instructions'] ?? ''));
        $paymentMethod = (string) $input['payment_method'];

        $address = self::collectAddressInput($input);
        if ($address['contact_name'] === null) {
            $address['contact_name'] = $patient['full_name'] ?? null;
        }
        if ($address['contact_mobile'] === null) {
            $address['contact_mobile'] = $patient['mobile'] ?? null;
        }
        $hasStructured = self::hasStructuredAddress($address);
        if ($method === 'home_collection') {
            if ($hasStructured) {
                self::validateAddress($address, true);
            } elseif ($legacyAddress === '') {
                throw new HttpException('A collection address is required for home sample collection.', 422, ['address_flat' => 'Enter the address for home collection.']);
            } else {
                self::validateAddress($address, false);
            }
        } else {
            self::validateAddress($address, false);
        }
        $addressText = $method === 'home_collection'
            ? ($hasStructured ? self::composeAddress($address) : $legacyAddress)
            : ($legacyAddress !== '' ? $legacyAddress : null);

        $testIds = array_values(array_unique(array_map('intval', (array) ($input['test_ids'] ?? []))));
        $packageIds = array_values(array_unique(array_map('intval', (array) ($input['package_ids'] ?? []))));

        $items = self::resolveSelectedItems($testIds, $packageIds);
        $total = 0.0;
        $maxTat = 0;
        $sampleTypes = [];
        foreach ($items as $item) {
            $total += (float) $item['price'];
            $maxTat = max($maxTat, (int) $item['report_turnaround_hours']);
            if ($item['item_type'] === 'package') {
                $sampleTypes[] = 'Multiple sample types';
                if ($method === 'home_collection' && (int) $item['home_collection_available'] === 0) {
                    throw new HttpException('The selected package is not available for home collection.', 422, ['items' => 'Home collection is not available for this package.']);
                }
            } else {
                $sampleTypes[] = (string) $item['sample_type'];
                if ($method === 'home_collection' && (int) $item['home_collection_available'] === 0) {
                    throw new HttpException('One or more selected tests are not available for home collection.', 422, ['items' => 'Home collection is not available for one or more selected tests.']);
                }
            }
        }
        $total = round($total, 2);
        $collectionFee = 0.0;
        if ($method === 'home_collection') {
            $collectionFee = round(max(0.0, (float) SettingsService::getValue('home_collection_charge', '0')), 2);
            $total = round($total + $collectionFee, 2);
        }
        $sampleTypeSummary = mb_substr(implode(', ', array_values(array_unique($sampleTypes))), 0, 150);
        $maxTat = $maxTat > 0 ? $maxTat : 24;
        $expectedReportAt = date('Y-m-d H:i:s', strtotime($date . ' 18:00:00') + $maxTat * 3600);

        if ($method === 'home_collection' && SettingsService::getValue('home_collection_enabled', '1') !== '1') {
            throw new HttpException('Home sample collection is currently unavailable.', 422, ['collection_method' => 'Home collection is currently unavailable.']);
        }

        $paymentStatus = $paymentMethod === 'online' ? 'paid' : 'pending';

        $appointmentId = Database::transaction(function () use (
            $patient, $date, $slotId, $method, $address, $addressText, $instructions, $paymentMethod, $paymentStatus,
            $items, $total, $collectionFee, $sampleTypeSummary, $expectedReportAt, $actor
        ): int {
            // Lock the slot row so concurrent bookings cannot oversubscribe it.
            $slot = Database::fetchOne('SELECT * FROM time_slots WHERE id = ? AND deleted_at IS NULL FOR UPDATE', [$slotId]);
            if ($slot === null || $slot['status'] !== 'active') {
                throw new HttpException('The selected time slot is not available.', 422, ['time_slot_id' => 'Please choose an available time slot.']);
            }

            if ($date < date('Y-m-d')) {
                throw new HttpException('Appointment date cannot be in the past.', 422, ['appointment_date' => 'Choose today or a future date.']);
            }
            if (SettingsService::isDateBlocked($date)) {
                throw new HttpException('No appointments are available on the selected date. Please choose another date.', 422, ['appointment_date' => 'The selected date is unavailable (laboratory holiday).']);
            }

            $slotCount = (int) (Database::fetchOne(
                "SELECT COUNT(*) AS c FROM appointments
                 WHERE appointment_date = ? AND time_slot_id = ? AND status <> 'cancelled' AND deleted_at IS NULL",
                [$date, $slotId]
            )['c'] ?? 0);
            if ($slotCount >= (int) $slot['max_appointments']) {
                throw new HttpException('The selected time slot is fully booked. Please choose another slot or date.', 409, ['time_slot_id' => 'This time slot is full.']);
            }

            $dailyCapacity = max(1, (int) SettingsService::getValue('daily_capacity', '40'));
            $dayCount = (int) (Database::fetchOne(
                "SELECT COUNT(*) AS c FROM appointments
                 WHERE appointment_date = ? AND status <> 'cancelled' AND deleted_at IS NULL",
                [$date]
            )['c'] ?? 0);
            if ($dayCount >= $dailyCapacity) {
                throw new HttpException('Daily appointment capacity has been reached for this date. Please choose another date.', 409, ['appointment_date' => 'No appointments left for this date.']);
            }

            $duplicate = Database::fetchOne(
                "SELECT id, appointment_ref FROM appointments
                 WHERE patient_id = ? AND appointment_date = ? AND time_slot_id = ? AND status <> 'cancelled' AND deleted_at IS NULL
                 LIMIT 1",
                [(int) $patient['id'], $date, $slotId]
            );
            if ($duplicate !== null) {
                throw new HttpException('An active booking already exists for this patient on this date and time slot.', 409, ['appointment_date' => 'Duplicate booking detected.']);
            }

            $ref = self::generateRef();
            $now = date('Y-m-d H:i:s');

            $appointmentId = Database::insert(
                'INSERT INTO appointments (
                    appointment_ref, patient_id, contact_name, contact_mobile, alternate_mobile,
                    booked_by_user_id, appointment_date, time_slot_id,
                    collection_method, collection_address, address_flat, address_building, address_street,
                    address_area, address_city, address_state, address_pincode, latitude, longitude,
                    special_instructions, payment_method, payment_status, status, total_amount, collection_fee,
                    expected_report_at, created_at, updated_at
                 ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [
                    $ref,
                    (int) $patient['id'],
                    $address['contact_name'],
                    $address['contact_mobile'],
                    $address['alternate_mobile'],
                    (int) $actor['id'],
                    $date,
                    $slotId,
                    $method,
                    $addressText,
                    $address['address_flat'],
                    $address['address_building'],
                    $address['address_street'],
                    $address['address_area'],
                    $address['address_city'],
                    $address['address_state'],
                    $address['address_pincode'],
                    $address['latitude'],
                    $address['longitude'],
                    $instructions !== '' ? $instructions : null,
                    $paymentMethod,
                    $paymentStatus,
                    'booking_confirmed',
                    $total,
                    $collectionFee,
                    $expectedReportAt,
                    $now,
                    $now,
                ]
            );

            foreach ($items as $item) {
                Database::execute(
                    'INSERT INTO appointment_tests (appointment_id, test_id, package_id, item_type, test_name, test_code, sample_type, price, standard_amount, discount_percent, created_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    [
                        $appointmentId,
                        $item['item_type'] === 'test' ? (int) $item['id'] : null,
                        $item['item_type'] === 'package' ? (int) $item['id'] : null,
                        $item['item_type'],
                        $item['name'],
                        $item['code'] ?? null,
                        $item['sample_type'] ?? null,
                        (float) $item['price'],
                        $item['standard_amount'] ?? null,
                        $item['discount_percent'] ?? null,
                        $now,
                    ]
                );
            }

            Database::execute(
                'INSERT INTO appointment_status_history (appointment_id, status, note, changed_by_user_id, created_at)
                 VALUES (?, ?, ?, ?, ?)',
                [$appointmentId, 'booking_confirmed', 'Appointment booked', (int) $actor['id'], $now]
            );

            $sampleRef = 'SMP-' . date('Y') . '-' . str_pad((string) $appointmentId, 6, '0', STR_PAD_LEFT);
            $sampleCollectionId = Database::insert(
                'INSERT INTO sample_collections (appointment_id, staff_id, sample_ref, status, scheduled_date, scheduled_time, collection_address, patient_contact, sample_type, created_at, updated_at)
                 VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [
                    $appointmentId,
                    $sampleRef,
                    'pending',
                    $date,
                    $slot['label'],
                    $method === 'home_collection' ? $addressText : null,
                    (string) ($address['contact_mobile'] ?? $patient['mobile']),
                    $sampleTypeSummary !== '' ? $sampleTypeSummary : 'To be confirmed',
                    $now,
                    $now,
                ]
            );
            Database::execute(
                'INSERT INTO sample_tracking (sample_collection_id, status, note, created_by_user_id, created_at)
                 VALUES (?, ?, ?, ?, ?)',
                [$sampleCollectionId, 'pending', 'Sample collection record created at booking', (int) $actor['id'], $now]
            );

            // Subtotal = pre-discount value (standard amount when present, else selling price).
            // Discount = standard - selling price. Total = subtotal - discount = payable selling price.
            $invoiceSubtotal = 0.0;
            $invoiceDiscount = 0.0;
            foreach ($items as $item) {
                $itemPrice = (float) $item['price'];
                $itemStandard = $item['standard_amount'] !== null ? (float) $item['standard_amount'] : null;
                $invoiceSubtotal += ($itemStandard !== null && $itemStandard > $itemPrice) ? $itemStandard : $itemPrice;
                if ($itemStandard !== null) {
                    $invoiceDiscount += max(0.0, $itemStandard - $itemPrice);
                }
            }
            $invoiceSubtotal = round($invoiceSubtotal, 2);
            $invoiceDiscount = round($invoiceDiscount, 2);
            $invoiceTotal = round($invoiceSubtotal - $invoiceDiscount, 2);

            $invoiceId = Database::insert(
                'INSERT INTO invoices (invoice_number, appointment_id, patient_name, subtotal, discount, tax, total, status, issued_at, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)',
                [
                    'INV-' . date('Y') . '-' . str_pad((string) $appointmentId, 5, '0', STR_PAD_LEFT),
                    $appointmentId,
                    (string) $patient['full_name'],
                    $invoiceSubtotal,
                    $invoiceDiscount,
                    $invoiceTotal,
                    $paymentStatus,
                    $now,
                    $now,
                    $now,
                ]
            );

            Database::execute(
                'INSERT INTO payments (appointment_id, invoice_id, amount, method, status, reference, notes, paid_at, recorded_by_user_id, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [
                    $appointmentId,
                    $invoiceId,
                    $total,
                    $paymentMethod,
                    $paymentStatus,
                    $paymentMethod === 'online' ? 'SIM-' . $ref : null,
                    $paymentMethod === 'online' ? 'Simulated online payment (demo)' : 'Payment pending',
                    $paymentStatus === 'paid' ? $now : null,
                    (int) $actor['id'],
                    $now,
                    $now,
                ]
            );

            Database::execute(
                'INSERT INTO reports (appointment_id, patient_id, report_number, status, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?)',
                [
                    $appointmentId,
                    (int) $patient['id'],
                    'RPT-' . date('Y') . '-' . str_pad((string) $appointmentId, 5, '0', STR_PAD_LEFT),
                    'pending',
                    $now,
                    $now,
                ]
            );

            if (!empty($patient['user_id'])) {
                self::notifyUser(
                    (int) $patient['user_id'],
                    'Appointment booked',
                    "Your appointment {$ref} is confirmed for {$date} ({$slot['label']}).",
                    'appointment'
                );
            }

            Audit::log((int) $actor['id'], 'appointment.created', 'appointments', $appointmentId, [
                'appointment_ref' => $ref,
                'patient_id' => (int) $patient['id'],
                'collection_method' => $method,
                'total_amount' => $total,
                'collection_fee' => $collectionFee,
                'payment_method' => $paymentMethod,
            ]);

            return $appointmentId;
        });

        return self::findDetailed($appointmentId);
    }

    /**
     * Resolve and merge selected test/package rows (used for totals and snapshots).
     */
    private static function resolveSelectedItems(array $testIds, array $packageIds): array
    {
        $items = [];

        if ($testIds !== []) {
            $placeholders = implode(',', array_fill(0, count($testIds), '?'));
            $tests = Database::fetchAll(
                "SELECT id, name, code, sample_type, price, standard_amount, discount_percent, report_turnaround_hours, home_collection_available
                 FROM tests WHERE id IN ({$placeholders}) AND status = 'active' AND deleted_at IS NULL",
                $testIds
            );
            if (count($tests) !== count($testIds)) {
                throw new HttpException('One or more selected tests are not available.', 422, ['items' => 'One or more selected tests are unavailable.']);
            }
            foreach ($tests as $test) {
                $test['item_type'] = 'test';
                $items[] = $test;
            }
        }

        if ($packageIds !== []) {
            $placeholders = implode(',', array_fill(0, count($packageIds), '?'));
            $packages = Database::fetchAll(
                "SELECT id, name, NULL AS code, 'Multiple sample types' AS sample_type, price, NULL AS standard_amount, NULL AS discount_percent, report_turnaround_hours, home_collection_available
                 FROM test_packages WHERE id IN ({$placeholders}) AND status = 'active' AND deleted_at IS NULL",
                $packageIds
            );
            if (count($packages) !== count($packageIds)) {
                throw new HttpException('One or more selected packages are not available.', 422, ['items' => 'One or more selected packages are unavailable.']);
            }
            foreach ($packages as $package) {
                $package['item_type'] = 'package';
                $items[] = $package;
            }
        }

        return $items;
    }

    private static function generateRef(): string
    {
        $year = (int) date('Y');
        $row = Database::fetchOne('SELECT last_number FROM appointment_sequences WHERE year = ? FOR UPDATE', [$year]);
        if ($row === null) {
            Database::execute('INSERT INTO appointment_sequences (year, last_number) VALUES (?, 1)', [$year]);
            $number = 1;
        } else {
            $number = (int) $row['last_number'] + 1;
            Database::execute('UPDATE appointment_sequences SET last_number = ? WHERE year = ?', [$number, $year]);
        }
        return sprintf('TPL-%d-%06d', $year, $number);
    }

    // ------------------------------------------------------------------
    // Updates
    // ------------------------------------------------------------------
    public static function update(int $id, array $input, array $actor): array
    {
        $appointment = self::findRawAppointment($id, true);
        if ($appointment['status'] === 'cancelled') {
            throw new HttpException('Cancelled appointments cannot be edited.', 409);
        }
        if ($appointment['status'] === 'report_delivered') {
            throw new HttpException('Delivered appointments cannot be edited.', 409);
        }

        $date = (string) ($input['appointment_date'] ?? $appointment['appointment_date']);
        $slotId = (int) ($input['time_slot_id'] ?? $appointment['time_slot_id']);
        $method = (string) ($input['collection_method'] ?? $appointment['collection_method']);
        $legacyAddress = array_key_exists('collection_address', $input) ? trim((string) ($input['collection_address'] ?? '')) : (string) ($appointment['collection_address'] ?? '');
        $instructions = array_key_exists('special_instructions', $input) ? trim((string) ($input['special_instructions'] ?? '')) : (string) ($appointment['special_instructions'] ?? '');

        Validator::validateOrFail([
            'appointment_date' => $date,
            'time_slot_id' => $slotId,
            'collection_method' => $method,
            'collection_address' => $legacyAddress,
            'special_instructions' => $instructions,
        ], [
            'appointment_date' => 'required|date',
            'time_slot_id' => 'required|integer',
            'collection_method' => 'required|in:home_collection',
            'collection_address' => 'max:500',
            'special_instructions' => 'max:1000',
        ]);

        $address = self::collectAddressInput($input, $appointment);
        $structuredTouched = false;
        foreach (self::ADDRESS_TEXT_FIELDS as $field) {
            if (array_key_exists($field, $input)) {
                $structuredTouched = true;
                break;
            }
        }
        if (!$structuredTouched) {
            foreach (['latitude', 'longitude'] as $field) {
                if (array_key_exists($field, $input)) {
                    $structuredTouched = true;
                    break;
                }
            }
        }
        self::validateAddress($address, $structuredTouched && self::hasStructuredAddress($address) && $method === 'home_collection');
        $addressText = $method === 'home_collection'
            ? ($structuredTouched && self::hasStructuredAddress($address) ? self::composeAddress($address) : $legacyAddress)
            : ($legacyAddress !== '' ? $legacyAddress : null);
        if ($method === 'home_collection' && ($addressText === null || $addressText === '')) {
            throw new HttpException('A collection address is required for home sample collection.', 422, ['collection_address' => 'Enter the address for home collection.']);
        }

        $slot = Database::fetchOne('SELECT * FROM time_slots WHERE id = ? AND deleted_at IS NULL', [$slotId]);
        if ($slot === null || $slot['status'] !== 'active') {
            throw new HttpException('The selected time slot is not available.', 422, ['time_slot_id' => 'Please choose an available time slot.']);
        }

        $changedSchedule = $date !== $appointment['appointment_date'] || $slotId !== (int) $appointment['time_slot_id'];

        if ($changedSchedule && $date < date('Y-m-d')) {
            throw new HttpException('Appointment date cannot be in the past.', 422, ['appointment_date' => 'Choose today or a future date.']);
        }
        if ($changedSchedule && SettingsService::isDateBlocked($date)) {
            throw new HttpException('No appointments are available on the selected date. Please choose another date.', 422, ['appointment_date' => 'The selected date is unavailable (laboratory holiday).']);
        }

        Database::transaction(function () use ($id, $appointment, $date, $slotId, $method, $address, $addressText, $instructions, $changedSchedule, $slot, $actor): void {
            $locked = Database::fetchOne('SELECT * FROM appointments WHERE id = ? FOR UPDATE', [$id]);

            if ($changedSchedule) {
                if (SettingsService::isDateBlocked($date)) {
                    throw new HttpException('No appointments are available on the selected date. Please choose another date.', 422, ['appointment_date' => 'The selected date is unavailable (laboratory holiday).']);
                }
                $slotCount = (int) (Database::fetchOne(
                    "SELECT COUNT(*) AS c FROM appointments
                     WHERE appointment_date = ? AND time_slot_id = ? AND status <> 'cancelled' AND deleted_at IS NULL AND id <> ?",
                    [$date, $slotId, $id]
                )['c'] ?? 0);
                if ($slotCount >= (int) $slot['max_appointments']) {
                    throw new HttpException('The selected time slot is fully booked. Please choose another slot or date.', 409, ['time_slot_id' => 'This time slot is full.']);
                }
                $dailyCapacity = max(1, (int) SettingsService::getValue('daily_capacity', '40'));
                $dayCount = (int) (Database::fetchOne(
                    "SELECT COUNT(*) AS c FROM appointments
                     WHERE appointment_date = ? AND status <> 'cancelled' AND deleted_at IS NULL AND id <> ?",
                    [$date, $id]
                )['c'] ?? 0);
                if ($dayCount >= $dailyCapacity) {
                    throw new HttpException('Daily appointment capacity has been reached for this date.', 409, ['appointment_date' => 'No appointments left for this date.']);
                }
                $duplicate = Database::fetchOne(
                    "SELECT id FROM appointments
                     WHERE patient_id = ? AND appointment_date = ? AND time_slot_id = ? AND status <> 'cancelled' AND deleted_at IS NULL AND id <> ?
                     LIMIT 1",
                    [(int) $locked['patient_id'], $date, $slotId, $id]
                );
                if ($duplicate !== null) {
                    throw new HttpException('Another active booking already exists for this patient on this date and time slot.', 409, ['appointment_date' => 'Duplicate booking detected.']);
                }
            }

            Database::execute(
                'UPDATE appointments SET appointment_date = ?, time_slot_id = ?, collection_method = ?, collection_address = ?,
                    contact_name = ?, contact_mobile = ?, alternate_mobile = ?,
                    address_flat = ?, address_building = ?, address_street = ?, address_area = ?, address_city = ?, address_state = ?, address_pincode = ?,
                    latitude = ?, longitude = ?, special_instructions = ?, updated_at = NOW()
                 WHERE id = ?',
                [
                    $date,
                    $slotId,
                    $method,
                    $addressText,
                    $address['contact_name'],
                    $address['contact_mobile'],
                    $address['alternate_mobile'],
                    $address['address_flat'],
                    $address['address_building'],
                    $address['address_street'],
                    $address['address_area'],
                    $address['address_city'],
                    $address['address_state'],
                    $address['address_pincode'],
                    $address['latitude'],
                    $address['longitude'],
                    $instructions !== '' ? $instructions : null,
                    $id,
                ]
            );

            // Keep the sample collection schedule in sync while the sample is not yet collected.
            Database::execute(
                "UPDATE sample_collections
                 SET scheduled_date = ?, scheduled_time = ?, collection_address = ?, updated_at = NOW()
                 WHERE appointment_id = ? AND status IN ('assigned','pending','not_collected','rescheduled')",
                [$date, $slot['label'], $method === 'home_collection' ? $addressText : null, $id]
            );

            if ($changedSchedule) {
                Database::execute(
                    'INSERT INTO appointment_status_history (appointment_id, status, note, changed_by_user_id, created_at)
                     VALUES (?, ?, ?, ?, NOW())',
                    [$id, $locked['status'], 'Rescheduled to ' . $date . ' (' . $slot['label'] . ')', (int) $actor['id']]
                );
                $patientUser = Database::fetchOne('SELECT user_id FROM patients WHERE id = ?', [(int) $locked['patient_id']]);
                if (!empty($patientUser['user_id'])) {
                    self::notifyUser(
                        (int) $patientUser['user_id'],
                        'Appointment rescheduled',
                        "Your appointment {$locked['appointment_ref']} has been rescheduled to {$date} ({$slot['label']}).",
                        'appointment'
                    );
                }
                Audit::log((int) $actor['id'], 'appointment.rescheduled', 'appointments', $id, [
                    'from_date' => $appointment['appointment_date'],
                    'to_date' => $date,
                    'to_slot_id' => $slotId,
                ]);
            }

            Audit::log((int) $actor['id'], 'appointment.updated', 'appointments', $id, [
                'rescheduled' => $changedSchedule,
                'appointment_date' => $date,
                'time_slot_id' => $slotId,
            ]);
        });

        return self::findDetailed($id);
    }

    public static function reschedule(int $id, array $input, array $actor): array
    {
        $appointment = self::findRawAppointment($id);
        $date = trim((string) ($input['appointment_date'] ?? ''));
        $slotId = (int) ($input['time_slot_id'] ?? 0);
        if ($date === '' || $slotId < 1) {
            throw new HttpException('Select a new collection date and time slot.', 422, ['appointment_date' => 'Select a new date and time slot.']);
        }
        if ($date === $appointment['appointment_date'] && $slotId === (int) $appointment['time_slot_id']) {
            throw new HttpException('Please choose a different date or time slot.', 422, ['appointment_date' => 'Choose a different date or time slot.']);
        }
        $payload = ['appointment_date' => $date, 'time_slot_id' => $slotId];
        $optional = [
            'collection_address', 'contact_name', 'contact_mobile', 'alternate_mobile', 'address_flat', 'address_building',
            'address_street', 'address_area', 'address_city', 'address_state', 'address_pincode', 'latitude', 'longitude',
            'special_instructions',
        ];
        foreach ($optional as $field) {
            if (array_key_exists($field, $input)) {
                $payload[$field] = $input[$field];
            }
        }
        return self::update($id, $payload, $actor);
    }

    public static function updateStatus(int $id, string $status, ?string $note, array $actor): array
    {
        if (!array_key_exists($status, Constants::APPOINTMENT_STATUSES)) {
            throw new HttpException('Invalid appointment status.', 422, ['status' => 'Invalid status.']);
        }

        Database::transaction(function () use ($id, $status, $note, $actor): void {
            $appt = Database::fetchOne('SELECT * FROM appointments WHERE id = ? AND deleted_at IS NULL FOR UPDATE', [$id]);
            if ($appt === null) {
                throw new HttpException('Appointment not found.', 404);
            }
            if ($appt['status'] === 'cancelled' && $status !== 'cancelled') {
                throw new HttpException('Cancelled appointments cannot be updated.', 409);
            }
            if ($appt['status'] === $status) {
                throw new HttpException('This appointment is already marked as "' . Constants::appointmentStatusLabel($status) . '".', 422);
            }
            if (in_array($status, ['collection_agent_assigned', 'collector_on_the_way', 'collector_arrived'], true) && empty($appt['collection_agent_id'])) {
                throw new HttpException('Assign a collection agent before setting this status.', 422, ['status' => 'Assign a collection agent first.']);
            }
            if (in_array($status, ['collector_on_the_way', 'collector_arrived'], true) && ($appt['collection_method'] ?? '') !== 'home_collection') {
                throw new HttpException('This status is only available for home sample collection bookings.', 422, ['status' => 'Only applies to home collection bookings.']);
            }
            self::applyStatus($appt, $status, $note, $actor);
        });

        return self::findDetailed($id);
    }

    /**
     * Move an appointment forward only (never regress). Used by sample/report flows.
     * Safe to call inside an existing transaction.
     */
    public static function advanceStatusIfBehind(int $appointmentId, string $targetStatus, ?string $note, array $actor): void
    {
        if (!array_key_exists($targetStatus, Constants::TRACKING_FLOW)) {
            return;
        }
        $appt = Database::fetchOne('SELECT * FROM appointments WHERE id = ? AND deleted_at IS NULL FOR UPDATE', [$appointmentId]);
        if ($appt === null || $appt['status'] === 'cancelled') {
            return;
        }
        if (Constants::appointmentStatusOrder($appt['status']) >= Constants::appointmentStatusOrder($targetStatus)) {
            return;
        }
        self::applyStatus($appt, $targetStatus, $note, $actor);
    }

    /**
     * Apply a status transition within the current transaction.
     */
    private static function applyStatus(array $appt, string $status, ?string $note, array $actor): void
    {
        $id = (int) $appt['id'];
        $from = (string) $appt['status'];
        $now = date('Y-m-d H:i:s');

        if ($status === 'cancelled') {
            if (in_array($from, ['report_ready', 'report_delivered'], true)) {
                throw new HttpException('Appointments with a ready or delivered report cannot be cancelled.', 409);
            }
            $reason = $note !== null && trim($note) !== '' ? trim($note) : 'Cancelled by laboratory staff';
            Database::execute(
                "UPDATE appointments SET status = 'cancelled', cancelled_at = ?, cancellation_reason = ?, updated_at = ? WHERE id = ?",
                [$now, mb_substr($reason, 0, 255), $now, $id]
            );
            $appt['status'] = 'cancelled';
            $appt['cancelled_at'] = $now;
        } else {
            if (!array_key_exists($status, Constants::TRACKING_FLOW)) {
                throw new HttpException('Invalid appointment status.', 422);
            }

            // Ensure a report record exists once the appointment reaches the testing phase.
            $report = self::ensureReport($appt);

            // Report gates
            $report = Database::fetchOne(
                'SELECT r.*, (SELECT COUNT(*) FROM report_files rf WHERE rf.report_id = r.id) AS file_count
                 FROM reports r WHERE r.appointment_id = ? LIMIT 1',
                [$id]
            );
            if ($status === 'report_ready') {
                if ($report === null || (int) $report['file_count'] < 1) {
                    throw new HttpException('Upload a report file before marking the report ready.', 422, ['status' => 'No report file uploaded yet.']);
                }
                if (!in_array($report['status'], ['verified', 'published', 'delivered'], true)) {
                    throw new HttpException('Verify the report before marking the appointment as report ready.', 422, ['status' => 'Report must be verified first.']);
                }
                if ($report['status'] === 'verified') {
                    Database::execute(
                        "UPDATE reports SET status = 'published', published_at = COALESCE(published_at, ?), updated_at = ? WHERE id = ?",
                        [$now, $now, (int) $report['id']]
                    );
                }
            }
            if ($status === 'report_delivered') {
                if ($report === null || (int) $report['file_count'] < 1) {
                    throw new HttpException('A report file must be uploaded before marking the appointment as delivered.', 422, ['status' => 'No report file uploaded yet.']);
                }
                if (!in_array($report['status'], ['published', 'delivered'], true)) {
                    throw new HttpException('Publish the report before marking the appointment as delivered.', 422, ['status' => 'Report must be published first.']);
                }
                if ($report['status'] === 'published') {
                    Database::execute(
                        "UPDATE reports SET status = 'delivered', delivered_at = COALESCE(delivered_at, ?), updated_at = ? WHERE id = ?",
                        [$now, $now, (int) $report['id']]
                    );
                }
            }

            Database::execute(
                'UPDATE appointments SET status = ?, updated_at = ? WHERE id = ?',
                [$status, $now, $id]
            );
            $appt['status'] = $status;

            self::syncOperationalRecords($appt, $status, $actor);
        }

        Database::execute(
            'INSERT INTO appointment_status_history (appointment_id, status, note, changed_by_user_id, created_at)
             VALUES (?, ?, ?, ?, ?)',
            [$id, $status, $note !== null && $note !== '' ? mb_substr($note, 0, 255) : null, (int) $actor['id'], $now]
        );

        $patientRow = Database::fetchOne('SELECT user_id FROM patients WHERE id = ?', [(int) $appt['patient_id']]);
        if (!empty($patientRow['user_id'])) {
            $label = Constants::appointmentStatusLabel($status);
            self::notifyUser(
                (int) $patientRow['user_id'],
                'Appointment status updated',
                "Your appointment {$appt['appointment_ref']} is now: {$label}.",
                'appointment'
            );
        }

        Audit::log((int) $actor['id'], 'appointment.status_updated', 'appointments', $id, [
            'from' => $from,
            'to' => $status,
        ]);
    }

    private static function syncOperationalRecords(array $appt, string $status, array $actor): void
    {
        $id = (int) $appt['id'];
        $now = date('Y-m-d H:i:s');
        $sample = self::ensureSampleCollection($appt);
        $sampleId = (int) $sample['id'];

        $map = [
            'collection_agent_assigned' => 'assigned',
            'sample_collection_pending' => 'pending',
            'sample_collected' => 'collected',
            'sample_received' => 'received_at_lab',
        ];

        if (isset($map[$status])) {
            $sampleStatus = $map[$status];
            $sampleOrder = ['assigned' => 1, 'pending' => 2, 'collected' => 3, 'received_at_lab' => 4];
            $currentSampleOrder = $sampleOrder[$sample['status']] ?? 0;
            $targetSampleOrder = $sampleOrder[$sampleStatus] ?? 0;

            if ($targetSampleOrder >= $currentSampleOrder) {
                $collectedAt = $sampleStatus === 'collected' ? "COALESCE(collected_at, '{$now}')" : 'collected_at';
                $receivedAt = $sampleStatus === 'received_at_lab' ? "COALESCE(received_at, '{$now}')" : 'received_at';

                Database::execute(
                    "UPDATE sample_collections
                     SET status = ?, collected_at = {$collectedAt}, received_at = {$receivedAt}, updated_at = ?
                     WHERE id = ?",
                    [$sampleStatus, $now, $sampleId]
                );
                self::addSampleTracking($sampleId, $sampleStatus, 'Appointment status updated to ' . Constants::appointmentStatusLabel($status), (int) $actor['id']);
            }
        }

        if (in_array($status, ['sample_received', 'testing_in_progress', 'quality_check', 'report_ready', 'report_delivered'], true)) {
            $labStatus = match ($status) {
                'sample_received' => 'received',
                'testing_in_progress' => 'processing',
                'quality_check' => 'quality_check',
                default => 'completed',
            };
            self::upsertLabSample($appt, $labStatus, (int) $actor['id']);
        }
    }

    // ------------------------------------------------------------------
    // Assignment & cancellation
    // ------------------------------------------------------------------
    public static function assignAgent(int $id, int $staffId, ?string $note, array $actor): array
    {
        $staff = Database::fetchOne('SELECT * FROM collection_staff WHERE id = ? AND deleted_at IS NULL AND status = "active"', [$staffId]);
        if ($staff === null) {
            throw new HttpException('Please select an active collection staff member.', 422, ['staff_id' => 'Collection staff not found or inactive.']);
        }

        Database::transaction(function () use ($id, $staff, $staffId, $note, $actor): void {
            $appt = Database::fetchOne('SELECT * FROM appointments WHERE id = ? AND deleted_at IS NULL FOR UPDATE', [$id]);
            if ($appt === null) {
                throw new HttpException('Appointment not found.', 404);
            }
            if ($appt['status'] === 'cancelled') {
                throw new HttpException('Cancelled appointments cannot be assigned.', 409);
            }

            $now = date('Y-m-d H:i:s');
            Database::execute(
                'UPDATE appointments SET collection_agent_id = ?, updated_at = ? WHERE id = ?',
                [$staffId, $now, $id]
            );

            $sample = self::ensureSampleCollection($appt);
            $sampleId = (int) $sample['id'];
            Database::execute(
                "UPDATE sample_collections
                 SET staff_id = ?, status = CASE WHEN status IN ('pending','assigned') THEN 'assigned' ELSE status END,
                     assigned_at = COALESCE(assigned_at, ?), updated_at = ?
                 WHERE id = ?",
                [$staffId, $now, $now, $sampleId]
            );
            self::addSampleTracking($sampleId, 'assigned', 'Collection agent assigned: ' . $staff['name'], (int) $actor['id']);

            if (Constants::appointmentStatusOrder($appt['status']) < Constants::appointmentStatusOrder('collection_agent_assigned')) {
                self::applyStatus($appt, 'collection_agent_assigned', $note !== null && $note !== '' ? $note : 'Collection agent assigned: ' . $staff['name'], $actor);
            } else {
                Audit::log((int) $actor['id'], 'appointment.agent_assigned', 'appointments', $id, ['staff_id' => $staffId]);
            }

            $patientUser = Database::fetchOne('SELECT user_id FROM patients WHERE id = ?', [(int) $appt['patient_id']]);
            if (!empty($patientUser['user_id'])) {
                self::notifyUser(
                    (int) $patientUser['user_id'],
                    'Collector assigned',
                    "{$staff['name']} has been assigned to collect your sample for appointment {$appt['appointment_ref']}.",
                    'appointment'
                );
            }
            if (!empty($staff['user_id'])) {
                self::notifyUser(
                    (int) $staff['user_id'],
                    'New sample collection assigned',
                    "You have been assigned appointment {$appt['appointment_ref']} on {$appt['appointment_date']}.",
                    'collection'
                );
            }
        });

        return self::findDetailed($id);
    }

    public static function cancel(int $id, ?string $reason, array $actor, bool $patientInitiated = false): array
    {
        Database::transaction(function () use ($id, $reason, $actor, $patientInitiated): void {
            $appt = Database::fetchOne('SELECT * FROM appointments WHERE id = ? AND deleted_at IS NULL FOR UPDATE', [$id]);
            if ($appt === null) {
                throw new HttpException('Appointment not found.', 404);
            }
            if ($appt['status'] === 'cancelled') {
                throw new HttpException('This appointment is already cancelled.', 422);
            }
            if (in_array($appt['status'], ['report_ready', 'report_delivered'], true)) {
                throw new HttpException('Appointments with a ready or delivered report cannot be cancelled.', 409);
            }
            if ($patientInitiated && !in_array($appt['status'], ['booking_confirmed', 'appointment_scheduled', 'collection_agent_assigned', 'sample_collection_pending'], true)) {
                throw new HttpException('Sample collection has already started. Please contact the laboratory for further assistance.', 409);
            }
            self::applyStatus($appt, 'cancelled', $reason !== null && trim($reason) !== '' ? $reason : ($patientInitiated ? 'Cancelled by patient' : 'Cancelled by laboratory staff'), $actor);
        });
        return self::findDetailed($id);
    }

    // ------------------------------------------------------------------
    // Queries
    // ------------------------------------------------------------------
    private static function findRawAppointment(int $id, bool $forUpdate = false): array
    {
        $lock = $forUpdate ? ' FOR UPDATE' : '';
        $appt = Database::fetchOne('SELECT * FROM appointments WHERE id = ? AND deleted_at IS NULL' . $lock, [$id]);
        if ($appt === null) {
            throw new HttpException('Appointment not found.', 404);
        }
        return $appt;
    }

    public static function findDetailed(int $id): array
    {
        $appt = Database::fetchOne(
            'SELECT a.*, p.full_name AS patient_name, p.mobile AS patient_mobile, p.email AS patient_email, p.user_id AS patient_user_id,
                    p.gender AS patient_gender, p.date_of_birth AS patient_dob,
                    ts.label AS time_slot_label, ts.start_time, ts.end_time,
                    cs.name AS agent_name, cs.mobile AS agent_mobile, cs.user_id AS agent_user_id,
                    bu.name AS booked_by_name
             FROM appointments a
             JOIN patients p ON p.id = a.patient_id
             JOIN time_slots ts ON ts.id = a.time_slot_id
             LEFT JOIN collection_staff cs ON cs.id = a.collection_agent_id
             LEFT JOIN users bu ON bu.id = a.booked_by_user_id
             WHERE a.id = ? AND a.deleted_at IS NULL',
            [$id]
        );
        if ($appt === null) {
            throw new HttpException('Appointment not found.', 404);
        }

        $appt['id'] = (int) $appt['id'];
        $appt['patient_id'] = (int) $appt['patient_id'];
        $appt['total_amount'] = (float) $appt['total_amount'];
        $appt['collection_fee'] = (float) ($appt['collection_fee'] ?? 0);
        $appt['status_label'] = Constants::appointmentStatusLabel((string) $appt['status']);
        $appt['payment_method_label'] = Constants::paymentMethodLabel((string) $appt['payment_method']);
        $appt['payment_status_label'] = Constants::paymentStatusLabel((string) $appt['payment_status']);
        $appt['collection_method_label'] = Constants::collectionMethodLabel((string) $appt['collection_method']);

        $items = Database::fetchAll(
            'SELECT id, test_id, package_id, item_type, test_name, test_code, sample_type, price, standard_amount, discount_percent
             FROM appointment_tests WHERE appointment_id = ? ORDER BY id ASC',
            [$id]
        );
        foreach ($items as &$item) {
            $item['price'] = (float) $item['price'];
            $item['standard_amount'] = $item['standard_amount'] !== null ? (float) $item['standard_amount'] : null;
            $item['discount_percent'] = $item['discount_percent'] !== null ? (float) $item['discount_percent'] : null;
        }
        unset($item);
        $appt['items'] = $items;
        $appt['tests'] = $items;

        $history = Database::fetchAll(
            'SELECT h.status, h.note, h.created_at, u.name AS changed_by_name
             FROM appointment_status_history h
             LEFT JOIN users u ON u.id = h.changed_by_user_id
             WHERE h.appointment_id = ?
             ORDER BY h.created_at ASC, h.id ASC',
            [$id]
        );
        foreach ($history as &$row) {
            $row['status_label'] = Constants::appointmentStatusLabel((string) $row['status']);
        }
        $appt['status_history'] = $history;
        $appt['status_updated_at'] = $history === [] ? $appt['updated_at'] : $history[count($history) - 1]['created_at'];
        $appt['progress'] = self::buildProgress((string) $appt['status'], $history);

        $sample = Database::fetchOne(
            'SELECT sc.*, cs.name AS staff_name, cs.mobile AS staff_mobile
             FROM sample_collections sc
             LEFT JOIN collection_staff cs ON cs.id = sc.staff_id
             WHERE sc.appointment_id = ?',
            [$id]
        );
        if ($sample !== null) {
            $sample['status_label'] = Constants::sampleStatusLabel((string) $sample['status']);
            $sample['tracking'] = Database::fetchAll(
                'SELECT st.status, st.note, st.created_at, u.name AS created_by_name
                 FROM sample_tracking st
                 LEFT JOIN users u ON u.id = st.created_by_user_id
                 WHERE st.sample_collection_id = ?
                 ORDER BY st.created_at ASC, st.id ASC',
                [(int) $sample['id']]
            );
            foreach ($sample['tracking'] as &$track) {
                $track['status_label'] = Constants::sampleStatusLabel((string) $track['status']);
            }
        }
        $appt['sample_collection'] = $sample;

        $labSample = Database::fetchOne(
            'SELECT ls.*, u.name AS processed_by_name
             FROM laboratory_samples ls
             LEFT JOIN users u ON u.id = ls.processed_by_user_id
             WHERE ls.appointment_id = ?',
            [$id]
        );
        if ($labSample !== null) {
            $labSample['status_label'] = Constants::LAB_SAMPLE_STATUSES[$labSample['status']] ?? $labSample['status'];
        }
        $appt['lab_sample'] = $labSample;

        $report = Database::fetchOne('SELECT * FROM reports WHERE appointment_id = ? LIMIT 1', [$id]);
        if ($report !== null) {
            $report['status_label'] = Constants::reportStatusLabel((string) $report['status']);
            $files = Database::fetchAll(
                'SELECT rf.id, rf.file_name, rf.original_name, rf.mime_type, rf.file_size, rf.version, rf.created_at, u.name AS uploaded_by_name
                 FROM report_files rf
                 LEFT JOIN users u ON u.id = rf.uploaded_by_user_id
                 WHERE rf.report_id = ?
                 ORDER BY rf.version DESC',
                [(int) $report['id']]
            );
            $report['files'] = $files;
            $report['latest_file'] = $files[0] ?? null;
        }
        $appt['report'] = $report;

        $invoice = Database::fetchOne('SELECT * FROM invoices WHERE appointment_id = ? LIMIT 1', [$id]);
        $appt['invoice'] = $invoice;
        $appt['payments'] = Database::fetchAll(
            'SELECT py.*, u.name AS recorded_by_name
             FROM payments py LEFT JOIN users u ON u.id = py.recorded_by_user_id
             WHERE py.appointment_id = ? ORDER BY py.id DESC',
            [$id]
        );

        $appt['can_cancel'] = in_array($appt['status'], ['booking_confirmed', 'appointment_scheduled', 'collection_agent_assigned', 'collector_on_the_way', 'collector_arrived', 'sample_collection_pending'], true);
        return $appt;
    }

    private static function buildProgress(string $currentStatus, array $history): array
    {
        $flow = Constants::TRACKING_FLOW;
        $currentOrder = Constants::appointmentStatusOrder($currentStatus);
        $cancelled = $currentStatus === 'cancelled';

        $maxReached = 0;
        foreach ($history as $row) {
            if ($row['status'] === 'cancelled') {
                continue;
            }
            $maxReached = max($maxReached, Constants::appointmentStatusOrder((string) $row['status']));
        }

        $steps = [];
        $order = 0;
        foreach ($flow as $key => $label) {
            $order++;
            if ($cancelled) {
                $state = $order <= $maxReached ? 'completed' : 'pending';
            } elseif ($order < $currentOrder) {
                $state = 'completed';
            } elseif ($order === $currentOrder) {
                $state = 'current';
            } else {
                $state = 'pending';
            }
            $steps[] = ['status' => $key, 'label' => $label, 'state' => $state];
        }
        return $steps;
    }

    public static function listAdmin(array $filters, int $page, int $perPage, int $offset, ?int $restrictStaffId = null): array
    {
        [$whereSql, $params] = self::buildAdminFilters($filters, $restrictStaffId);

        $total = (int) (Database::fetchOne("SELECT COUNT(*) AS c FROM appointments a JOIN patients p ON p.id = a.patient_id WHERE {$whereSql}", $params)['c'] ?? 0);

        $rows = Database::fetchAll(
            "SELECT a.id, a.appointment_ref, a.patient_id, p.full_name AS patient_name, p.mobile AS patient_mobile, p.email AS patient_email,
                    a.contact_name, a.contact_mobile, a.alternate_mobile,
                    a.appointment_date, a.time_slot_id, ts.label AS time_slot_label, a.collection_method, a.collection_address,
                    a.address_flat, a.address_building, a.address_street, a.address_area, a.address_city, a.address_state,
                    a.address_pincode, a.latitude, a.longitude, a.collection_fee,
                    a.status, a.payment_method, a.payment_status, a.total_amount, a.collection_agent_id,
                    cs.name AS agent_name, cs.mobile AS agent_mobile, a.expected_report_at, a.created_at, a.updated_at, a.cancelled_at,
                    (SELECT GROUP_CONCAT(at.test_name ORDER BY at.id SEPARATOR ', ') FROM appointment_tests at WHERE at.appointment_id = a.id) AS tests_summary,
                    (SELECT COUNT(*) FROM appointment_tests at WHERE at.appointment_id = a.id) AS item_count,
                    r.id AS report_id, r.status AS report_status, r.report_number,
                    sc.status AS sample_status, sc.sample_ref, sc.staff_id AS sample_staff_id
             FROM appointments a
             JOIN patients p ON p.id = a.patient_id
             JOIN time_slots ts ON ts.id = a.time_slot_id
             LEFT JOIN collection_staff cs ON cs.id = a.collection_agent_id
             LEFT JOIN reports r ON r.appointment_id = a.id
             LEFT JOIN sample_collections sc ON sc.appointment_id = a.id
             WHERE {$whereSql}
             ORDER BY a.appointment_date DESC, a.id DESC
             LIMIT {$perPage} OFFSET {$offset}",
            $params
        );

        foreach ($rows as &$row) {
            $row['status_label'] = Constants::appointmentStatusLabel((string) $row['status']);
            $row['payment_method_label'] = Constants::paymentMethodLabel((string) $row['payment_method']);
            $row['payment_status_label'] = Constants::paymentStatusLabel((string) $row['payment_status']);
            $row['collection_method_label'] = Constants::collectionMethodLabel((string) $row['collection_method']);
            if ($row['report_status'] !== null) {
                $row['report_status_label'] = Constants::reportStatusLabel((string) $row['report_status']);
            }
            if ($row['sample_status'] !== null) {
                $row['sample_status_label'] = Constants::sampleStatusLabel((string) $row['sample_status']);
            }
        }

        return ['items' => $rows, 'pagination' => Pagination::meta($total, $page, $perPage)];
    }

    /**
     * @return array{0:string,1:array}
     */
    private static function buildAdminFilters(array $filters, ?int $restrictStaffId): array
    {
        $where = ['a.deleted_at IS NULL'];
        $params = [];

        if ($restrictStaffId !== null) {
            $where[] = 'a.collection_agent_id = ?';
            $params[] = $restrictStaffId;
        }

        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $where[] = '(a.appointment_ref LIKE ? OR p.full_name LIKE ? OR p.mobile LIKE ? OR p.email LIKE ? OR a.contact_name LIKE ? OR a.contact_mobile LIKE ?)';
            $like = '%' . $search . '%';
            array_push($params, $like, $like, $like, $like, $like, $like);
        }

        if (!empty($filters['status']) && array_key_exists((string) $filters['status'], Constants::APPOINTMENT_STATUSES)) {
            $where[] = 'a.status = ?';
            $params[] = (string) $filters['status'];
        }
        if (!empty($filters['date'])) {
            $where[] = 'a.appointment_date = ?';
            $params[] = (string) $filters['date'];
        }
        if (!empty($filters['date_from'])) {
            $where[] = 'a.appointment_date >= ?';
            $params[] = (string) $filters['date_from'];
        }
        if (!empty($filters['date_to'])) {
            $where[] = 'a.appointment_date <= ?';
            $params[] = (string) $filters['date_to'];
        }
        if (!empty($filters['payment_status'])) {
            $where[] = 'a.payment_status = ?';
            $params[] = (string) $filters['payment_status'];
        }
        if (!empty($filters['collection_method'])) {
            $where[] = 'a.collection_method = ?';
            $params[] = (string) $filters['collection_method'];
        }
        if (!empty($filters['agent_id'])) {
            $where[] = 'a.collection_agent_id = ?';
            $params[] = (int) $filters['agent_id'];
        }
        if (!empty($filters['unassigned'])) {
            $where[] = 'a.collection_agent_id IS NULL';
        }
        if (!empty($filters['test_id'])) {
            $where[] = 'EXISTS (SELECT 1 FROM appointment_tests at2 WHERE at2.appointment_id = a.id AND at2.test_id = ?)';
            $params[] = (int) $filters['test_id'];
        }
        if (!empty($filters['test_search'])) {
            $where[] = 'EXISTS (SELECT 1 FROM appointment_tests at3 WHERE at3.appointment_id = a.id AND at3.test_name LIKE ?)';
            $params[] = '%' . $filters['test_search'] . '%';
        }

        return [implode(' AND ', $where), $params];
    }

    public static function listPatient(int $patientId, array $filters, int $page, int $perPage, int $offset): array
    {
        $where = ['a.deleted_at IS NULL', 'a.patient_id = ?'];
        $params = [$patientId];

        if (!empty($filters['status']) && array_key_exists((string) $filters['status'], Constants::APPOINTMENT_STATUSES)) {
            $where[] = 'a.status = ?';
            $params[] = (string) $filters['status'];
        }
        $whereSql = implode(' AND ', $where);

        $total = (int) (Database::fetchOne("SELECT COUNT(*) AS c FROM appointments a WHERE {$whereSql}", $params)['c'] ?? 0);

        $rows = Database::fetchAll(
            "SELECT a.id, a.appointment_ref, a.appointment_date, a.time_slot_id, ts.label AS time_slot_label,
                    a.contact_name, a.collection_fee, a.collection_address, a.address_flat, a.address_building, a.address_street,
                    a.address_area, a.address_city, a.address_state, a.address_pincode,
                    a.collection_method, a.status, a.payment_method, a.payment_status, a.total_amount,
                    a.expected_report_at, a.created_at, a.updated_at,
                    (SELECT GROUP_CONCAT(at.test_name ORDER BY at.id SEPARATOR ', ') FROM appointment_tests at WHERE at.appointment_id = a.id) AS tests_summary,
                    r.id AS report_id, r.status AS report_status, r.report_number,
                    sc.status AS sample_status, sc.sample_ref
             FROM appointments a
             JOIN time_slots ts ON ts.id = a.time_slot_id
             LEFT JOIN reports r ON r.appointment_id = a.id
             LEFT JOIN sample_collections sc ON sc.appointment_id = a.id
             WHERE {$whereSql}
             ORDER BY a.appointment_date DESC, a.id DESC
             LIMIT {$perPage} OFFSET {$offset}",
            $params
        );

        foreach ($rows as &$row) {
            $row['status_label'] = Constants::appointmentStatusLabel((string) $row['status']);
            $row['payment_method_label'] = Constants::paymentMethodLabel((string) $row['payment_method']);
            $row['payment_status_label'] = Constants::paymentStatusLabel((string) $row['payment_status']);
            $row['collection_method_label'] = Constants::collectionMethodLabel((string) $row['collection_method']);
            if ($row['report_status'] !== null) {
                $row['report_status_label'] = Constants::reportStatusLabel((string) $row['report_status']);
            }
            if ($row['sample_status'] !== null) {
                $row['sample_status_label'] = Constants::sampleStatusLabel((string) $row['sample_status']);
            }
            $row['can_cancel'] = in_array($row['status'], ['booking_confirmed', 'appointment_scheduled', 'collection_agent_assigned', 'collector_on_the_way', 'collector_arrived', 'sample_collection_pending'], true);
        }

        return ['items' => $rows, 'pagination' => Pagination::meta($total, $page, $perPage)];
    }

    public static function publicTracking(string $ref, string $mobile): array
    {
        $ref = strtoupper(trim($ref));
        $digits = preg_replace('/\D+/', '', $mobile) ?? '';
        if ($ref === '' || strlen($digits) < 7) {
            throw new HttpException('Please enter a valid appointment ID and registered mobile number.', 422);
        }

        $appt = Database::fetchOne(
            'SELECT a.*, p.full_name AS patient_name, p.mobile AS patient_mobile,
                    ts.label AS time_slot_label
             FROM appointments a
             JOIN patients p ON p.id = a.patient_id
             JOIN time_slots ts ON ts.id = a.time_slot_id
             WHERE a.appointment_ref = ? AND a.deleted_at IS NULL
             LIMIT 1',
            [$ref]
        );

        if ($appt === null) {
            throw new HttpException('No appointment found for the provided details.', 404);
        }

        $storedDigits = preg_replace('/\D+/', '', (string) $appt['patient_mobile']) ?? '';
        $matches = $storedDigits === $digits || substr($storedDigits, -10) === substr($digits, -10);
        if (!$matches) {
            throw new HttpException('No appointment found for the provided details.', 404);
        }

        $items = Database::fetchAll(
            'SELECT test_name, item_type, sample_type FROM appointment_tests WHERE appointment_id = ? ORDER BY id ASC',
            [(int) $appt['id']]
        );

        $history = Database::fetchAll(
            'SELECT status, note, created_at FROM appointment_status_history WHERE appointment_id = ? ORDER BY created_at ASC, id ASC',
            [(int) $appt['id']]
        );

        $publicHistory = [];
        foreach ($history as $row) {
            $publicHistory[] = [
                'status' => $row['status'],
                'status_label' => Constants::appointmentStatusLabel((string) $row['status']),
                'created_at' => $row['created_at'],
            ];
        }

        $sample = Database::fetchOne(
            'SELECT status, sample_ref, collected_at, received_at, updated_at FROM sample_collections WHERE appointment_id = ?',
            [(int) $appt['id']]
        );
        $report = Database::fetchOne(
            'SELECT report_number, status, published_at, delivered_at, updated_at FROM reports WHERE appointment_id = ?',
            [(int) $appt['id']]
        );

        return [
            'appointment_ref' => $appt['appointment_ref'],
            'patient_name' => $appt['patient_name'],
            'tests' => array_map(static fn ($i) => [
                'name' => $i['test_name'],
                'type' => $i['item_type'],
                'sample_type' => $i['sample_type'],
            ], $items),
            'booking_date' => $appt['created_at'],
            'appointment_date' => $appt['appointment_date'],
            'time_slot' => $appt['time_slot_label'],
            'laboratory' => (static function (): array {
                $settings = SettingsService::publicSettings();
                return [
                    'name' => $settings['lab_name'] ?? config('app.name', 'Avinya Diagnostics'),
                    'address' => $settings['lab_address'] ?? '',
                    'phone' => $settings['contact_phone'] ?? '',
                    'operating_hours' => $settings['lab_operating_hours'] ?? '',
                ];
            })(),
            'collection_method' => $appt['collection_method'],
            'collection_method_label' => Constants::collectionMethodLabel((string) $appt['collection_method']),
            'status' => $appt['status'],
            'status_label' => Constants::appointmentStatusLabel((string) $appt['status']),
            'status_updated_at' => $publicHistory === [] ? $appt['updated_at'] : $publicHistory[count($publicHistory) - 1]['created_at'],
            'expected_report_at' => $appt['status'] === 'cancelled' ? null : $appt['expected_report_at'],
            'cancelled_reason' => $appt['status'] === 'cancelled' ? $appt['cancellation_reason'] : null,
            'sample_status' => $sample['status'] ?? null,
            'sample_status_label' => isset($sample['status']) ? Constants::sampleStatusLabel((string) $sample['status']) : null,
            'report_available' => $report !== null && in_array($report['status'], ['published', 'delivered'], true),
            'progress' => self::buildProgress((string) $appt['status'], $history),
            'history' => $publicHistory,
        ];
    }

    public static function exportRows(array $filters, ?int $restrictStaffId = null): array
    {
        [$whereSql, $params] = self::buildAdminFilters($filters, $restrictStaffId);
        return Database::fetchAll(
            "SELECT a.appointment_ref, a.patient_id, p.full_name AS patient_name, p.mobile AS patient_mobile, p.email AS patient_email,
                    a.contact_name, a.contact_mobile, a.alternate_mobile,
                    a.appointment_date, ts.label AS time_slot, a.collection_method, a.collection_address, a.address_pincode,
                    a.status, a.payment_method, a.payment_status, a.total_amount, a.collection_fee, cs.name AS agent_name,
                    a.special_instructions, a.created_at, a.updated_at, a.expected_report_at, a.cancelled_at, a.cancellation_reason,
                    (SELECT GROUP_CONCAT(at.test_name ORDER BY at.id SEPARATOR '; ') FROM appointment_tests at WHERE at.appointment_id = a.id) AS tests
             FROM appointments a
             JOIN patients p ON p.id = a.patient_id
             JOIN time_slots ts ON ts.id = a.time_slot_id
             LEFT JOIN collection_staff cs ON cs.id = a.collection_agent_id
             WHERE {$whereSql}
             ORDER BY a.appointment_date DESC, a.id DESC",
            $params
        );
    }

    public static function receipt(int $id): array
    {
        return self::findDetailed($id);
    }

    // ------------------------------------------------------------------
    // Shared helpers
    // ------------------------------------------------------------------
    public static function findCollectionStaffProfileIdForUser(int $userId): ?int
    {
        $row = Database::fetchOne('SELECT id FROM collection_staff WHERE user_id = ? AND deleted_at IS NULL', [$userId]);
        return $row === null ? null : (int) $row['id'];
    }

    private static function ensureReport(array $appt): ?array
    {
        $report = Database::fetchOne(
            'SELECT r.*, (SELECT COUNT(*) FROM report_files rf WHERE rf.report_id = r.id) AS file_count
             FROM reports r WHERE r.appointment_id = ? LIMIT 1',
            [(int) $appt['id']]
        );
        if ($report !== null) {
            return $report;
        }

        $now = date('Y-m-d H:i:s');
        $reportId = Database::insert(
            'INSERT INTO reports (appointment_id, patient_id, report_number, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?)',
            [
                (int) $appt['id'],
                (int) $appt['patient_id'],
                'RPT-' . date('Y') . '-' . str_pad((string) $appt['id'], 5, '0', STR_PAD_LEFT),
                'pending',
                $now,
                $now,
            ]
        );
        return Database::fetchOne(
            'SELECT r.*, (SELECT COUNT(*) FROM report_files rf WHERE rf.report_id = r.id) AS file_count
             FROM reports r WHERE r.id = ?',
            [$reportId]
        );
    }

    private static function ensureSampleCollection(array $appt): array
    {
        $sample = Database::fetchOne('SELECT * FROM sample_collections WHERE appointment_id = ?', [(int) $appt['id']]);
        if ($sample !== null) {
            return $sample;
        }

        $patient = Database::fetchOne('SELECT mobile FROM patients WHERE id = ?', [(int) $appt['patient_id']]);
        $slot = Database::fetchOne('SELECT label FROM time_slots WHERE id = ?', [(int) $appt['time_slot_id']]);
        $sampleRef = 'SMP-' . date('Y') . '-' . str_pad((string) $appt['id'], 6, '0', STR_PAD_LEFT);
        $now = date('Y-m-d H:i:s');

        $sampleId = Database::insert(
            'INSERT INTO sample_collections (appointment_id, staff_id, sample_ref, status, scheduled_date, scheduled_time, collection_address, patient_contact, sample_type, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
                (int) $appt['id'],
                $appt['collection_agent_id'] ?? null,
                $sampleRef,
                ($appt['collection_agent_id'] ?? null) !== null ? 'assigned' : 'pending',
                $appt['appointment_date'],
                $slot['label'] ?? null,
                $appt['collection_method'] === 'home_collection' ? $appt['collection_address'] : null,
                $patient['mobile'] ?? '',
                'To be confirmed',
                $now,
                $now,
            ]
        );
        return Database::fetchOne('SELECT * FROM sample_collections WHERE id = ?', [$sampleId]);
    }

    private static function addSampleTracking(int $sampleCollectionId, string $status, ?string $note, ?int $userId): void
    {
        Database::execute(
            'INSERT INTO sample_tracking (sample_collection_id, status, note, created_by_user_id, created_at)
             VALUES (?, ?, ?, ?, NOW())',
            [$sampleCollectionId, $status, $note, $userId]
        );
    }

    private static function upsertLabSample(array $appt, string $status, ?int $userId): void
    {
        $appointmentId = (int) $appt['id'];
        $existing = Database::fetchOne('SELECT * FROM laboratory_samples WHERE appointment_id = ?', [$appointmentId]);
        $now = date('Y-m-d H:i:s');
        if ($existing !== null) {
            Database::execute(
                'UPDATE laboratory_samples SET status = ?, processed_by_user_id = COALESCE(?, processed_by_user_id),
                    received_at = COALESCE(received_at, ?), updated_at = ?
                 WHERE id = ?',
                [$status, $userId, $now, $now, (int) $existing['id']]
            );
            return;
        }
        $sample = Database::fetchOne('SELECT sample_ref, sample_type FROM sample_collections WHERE appointment_id = ?', [$appointmentId]);
        $sampleRef = $sample['sample_ref'] ?? ('SMP-' . date('Y') . '-' . str_pad((string) $appointmentId, 6, '0', STR_PAD_LEFT));
        Database::execute(
            'INSERT INTO laboratory_samples (appointment_id, sample_ref, sample_type, status, received_at, processed_by_user_id, remarks, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
                $appointmentId,
                $sampleRef,
                $sample['sample_type'] ?? 'Blood / Urine (see appointment tests)',
                $status,
                $now,
                $userId,
                'Created during appointment workflow',
                $now,
                $now,
            ]
        );
    }

    private static function notifyUser(int $userId, string $title, string $message, string $type = 'general'): void
    {
        Database::execute(
            'INSERT INTO notifications (user_id, title, message, type, created_at) VALUES (?, ?, ?, ?, NOW())',
            [$userId, $title, $message, $type]
        );
    }
}
