<?php

use App\Enums\DetectionJobStatus;
use App\Enums\GarmentModelStatus;
use App\Enums\OptimizationJobStatus;
use App\Enums\PatternProcessingStatus;
use App\Jobs\DetectPatternContourJob;
use App\Models\Fabric;
use App\Models\GarmentModel;
use App\Models\OptimizationJob;
use App\Models\Pattern;
use App\Models\PatternDetectionJob;
use App\Models\Project;
use App\Models\User;
use App\Services\Auth\JwtCookieService;
use App\Services\Auth\RefreshTokenService;
use App\Services\OptimizationResultRecorder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

/**
 * @return array<string, string>
 */
function garmentBuilderAuthCookies(User $user): array
{
    $session = app(RefreshTokenService::class)->issueSession(
        $user,
        Request::create('/login', 'POST'),
    );
    $cookieService = app(JwtCookieService::class);

    return [
        $cookieService->accessCookieName() => $session['access_token'],
        $cookieService->refreshCookieName() => $session['refresh_token'],
    ];
}

/**
 * Create a real PNG image containing a filled dark garment pattern polygon on a clean light background.
 *
 * @param  list<int>  $flatPolygonCoords
 */
function makeSampleGarmentPng(
    string $filename,
    int $width,
    int $height,
    array $flatPolygonCoords,
): UploadedFile {
    $img = imagecreatetruecolor($width, $height);
    $bg = imagecolorallocate($img, 248, 246, 240);
    $fg = imagecolorallocate($img, 32, 34, 36);

    imagefilledrectangle($img, 0, 0, $width - 1, $height - 1, $bg);
    imagefilledpolygon($img, $flatPolygonCoords, $fg);

    ob_start();
    imagepng($img);
    $binary = (string) ob_get_clean();
    imagedestroy($img);

    return UploadedFile::fake()->createWithContent($filename, $binary);
}

function makeBlankFeaturelessPng(string $filename, int $width = 640, int $height = 640): UploadedFile
{
    $img = imagecreatetruecolor($width, $height);
    $bg = imagecolorallocate($img, 245, 245, 245);
    imagefilledrectangle($img, 0, 0, $width - 1, $height - 1, $bg);

    ob_start();
    imagepng($img);
    $binary = (string) ob_get_clean();
    imagedestroy($img);

    return UploadedFile::fake()->createWithContent($filename, $binary);
}

test('garment model CRUD works and enforces readiness and relational rules', function () {
    $user = User::factory()->create();
    $cookies = garmentBuilderAuthCookies($user);

    // Empty state on index
    $this->withUnencryptedCookies($cookies)
        ->get('/garment-models')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('garment-models/index')
            ->where('stats.total_models', 0)
            ->has('models', 0),
        );

    // Create garment model -> redirects to detail page
    $createResponse = $this->withUnencryptedCookies($cookies)
        ->post('/garment-models', [
            'name' => 'Relaxed Oxford Shirt',
            'description' => '4-piece classic button-down shirt block',
            'category' => 'shirts',
        ]);

    $model = GarmentModel::query()->firstOrFail();
    $createResponse->assertRedirect(route('garment-models.show', ['garmentModel' => $model->id]));
    expect($model->user_id)->toBe($user->id);
    expect($model->status)->toBe(GarmentModelStatus::Draft);

    // Empty model cannot be forced into ready state
    expect(fn () => $model->update(['status' => GarmentModelStatus::Ready]))
        ->toThrow(InvalidArgumentException::class);

    // Update model metadata
    $this->withUnencryptedCookies($cookies)
        ->patch("/garment-models/{$model->id}", [
            'name' => 'Tailored Linen Shirt',
            'description' => 'Updated construction notes',
            'category' => 'shirts',
        ])
        ->assertRedirect();

    expect($model->fresh()?->name)->toBe('Tailored Linen Shirt');

    // Attach a pattern, then soft-delete the garment model cleanly without orphan errors
    $pattern = Pattern::factory()->for($user)->create(['name' => 'Collar Stand']);
    $model->patterns()->attach($pattern->id, [
        'quantity' => 2,
        'rotation_rules' => ['mode' => 'free', 'min_deg' => 0, 'max_deg' => 360, 'step_deg' => null, 'allowed_angles' => null],
        'grain_direction' => 'horizontal',
    ]);

    $this->withUnencryptedCookies($cookies)
        ->delete("/garment-models/{$model->id}")
        ->assertRedirect(route('garment-models.index'));

    expect($model->fresh()?->trashed())->toBeTrue();
    expect(Pattern::query()->whereKey($pattern->id)->exists())->toBeTrue();
});

test('multiple pattern image upload stores files privately, creates separate pattern records, and isolates partial failures', function () {
    Storage::fake('local');
    Queue::fake();
    config()->set('pattern_processing.max_upload_kb', 512);

    $user = User::factory()->create();
    $cookies = garmentBuilderAuthCookies($user);
    $model = GarmentModel::factory()->for($user)->create(['name' => 'Workwear Chore Coat']);

    $frontBody = makeSampleGarmentPng('front_body.png', 600, 800, [
        120, 80,
        480, 80,
        500, 720,
        100, 720,
    ]);
    $backBody = makeSampleGarmentPng('back_body.png', 600, 800, [
        110, 70,
        490, 70,
        490, 730,
        110, 730,
    ]);

    // 1. Valid multiple upload
    $this->withUnencryptedCookies($cookies)
        ->post("/garment-models/{$model->id}/patterns/upload", [
            'files' => [$frontBody, $backBody],
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $patterns = $model->patterns()->orderBy('id')->get();
    expect($patterns)->toHaveCount(2);
    expect($patterns[0]->name)->toBe('Front Body');
    expect($patterns[1]->name)->toBe('Back Body');
    expect($patterns[0]->processing_status)->toBe(PatternProcessingStatus::Queued);
    expect($patterns[0]->is_confirmed)->toBeFalse();
    expect($patterns[0]->original_image_path)->not->toBeNull();

    Storage::disk('local')->assertExists((string) $patterns[0]->original_image_path);
    Storage::disk('local')->assertExists((string) $patterns[1]->original_image_path);
    Queue::assertPushed(DetectPatternContourJob::class, 2);

    // 2. Invalid non-image file alone is rejected with validation error
    $fakeTextAsPng = UploadedFile::fake()->createWithContent('not_an_image.png', 'plain text disguised as png');
    $this->withUnencryptedCookies($cookies)
        ->post("/garment-models/{$model->id}/patterns/upload", [
            'files' => [$fakeTextAsPng],
        ])
        ->assertSessionHasErrors('files');

    expect($model->patterns()->count())->toBe(2);

    // 3. Oversized file alone is rejected with validation error
    $oversized = UploadedFile::fake()->create('huge_scan.png', 1024, 'image/png');
    $this->withUnencryptedCookies($cookies)
        ->post("/garment-models/{$model->id}/patterns/upload", [
            'files' => [$oversized],
        ])
        ->assertSessionHasErrors('files');

    expect($model->patterns()->count())->toBe(2);

    // 4. Partial batch failure: 1 valid sleeve PNG + 1 corrupt file -> valid sleeve still succeeds!
    $validSleeve = makeSampleGarmentPng('left_sleeve.png', 500, 700, [
        100, 90,
        400, 90,
        360, 620,
        140, 620,
    ]);
    $corruptSibling = UploadedFile::fake()->createWithContent('broken_collar.png', 'corrupted-bytes');

    $this->withUnencryptedCookies($cookies)
        ->post("/garment-models/{$model->id}/patterns/upload", [
            'files' => [$corruptSibling, $validSleeve],
        ])
        ->assertRedirect()
        ->assertSessionHas('upload_failures');

    expect($model->patterns()->count())->toBe(3);
    expect($model->patterns()->where('name', 'Left Sleeve')->exists())->toBeTrue();
    Queue::assertPushed(DetectPatternContourJob::class, 3);
});

test('real Python OpenCV worker extracts contour in original high-resolution image pixel coordinates and handles blank or corrupt images safely', function () {
    Storage::fake('local');

    $user = User::factory()->create();
    $model = GarmentModel::factory()->for($user)->create(['name' => 'OpenCV Verification Shirt']);

    // High-res 1800x2200 image (> 1600px processing downscale threshold) to verify inverse scaling back to original coordinates
    $highResBodice = makeSampleGarmentPng('bodice_panel.png', 1800, 2200, [
        360, 240,
        1440, 240,
        1520, 700,
        1380, 1960,
        420, 1960,
        280, 700,
    ]);

    $blankImage = makeBlankFeaturelessPng('blank_sheet.png', 700, 700);

    // Run with sync queue so DetectPatternContourJob executes real Python + OpenCV worker immediately
    config()->set('queue.default', 'sync');

    $cookies = garmentBuilderAuthCookies($user);
    $this->withUnencryptedCookies($cookies)
        ->post("/garment-models/{$model->id}/patterns/upload", [
            'files' => [$highResBodice, $blankImage],
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $bodicePattern = $model->patterns()->where('name', 'Bodice Panel')->firstOrFail();
    $blankPattern = $model->patterns()->where('name', 'Blank Sheet')->firstOrFail();

    // Verify valid garment contour extraction in original 1800x2200 coordinate space
    expect($bodicePattern->processing_status)->toBe(PatternProcessingStatus::NeedsReview);
    expect($bodicePattern->is_confirmed)->toBeFalse();
    expect($bodicePattern->image_width)->toBe(1800);
    expect($bodicePattern->image_height)->toBe(2200);
    expect($bodicePattern->original_polygon_data)->toBeArray();
    expect(count($bodicePattern->original_polygon_data ?? []))->toBeGreaterThanOrEqual(4);
    expect($bodicePattern->polygon_data)->toBe($bodicePattern->original_polygon_data);

    $xs = array_column($bodicePattern->polygon_data ?? [], 'x');
    $ys = array_column($bodicePattern->polygon_data ?? [], 'y');
    expect(min($xs))->toBeBetween(250.0, 320.0);
    expect(max($xs))->toBeBetween(1480.0, 1550.0);
    expect(min($ys))->toBeBetween(210.0, 280.0);
    expect(max($ys))->toBeBetween(1920.0, 1990.0);

    $bodiceJob = $bodicePattern->latestDetectionJob()->firstOrFail();
    expect($bodiceJob->status)->toBe(DetectionJobStatus::Completed);
    expect($bodiceJob->detection_method)->not->toBeNull();
    expect($bodiceJob->detection_result)->toBeArray();

    // Verify blank featureless image transitions cleanly to needs_manual_drawing
    expect($blankPattern->processing_status)->toBe(PatternProcessingStatus::NeedsManualDrawing);
    expect($blankPattern->polygon_data)->toBeNull();
    expect($blankPattern->latestDetectionJob()->firstOrFail()->status)->toBe(DetectionJobStatus::Completed);

    // Verify corrupt/missing image failure handling does not corrupt pattern metadata
    Storage::disk('local')->put('garment-patterns/corrupt.png', 'not-valid-png-binary');
    $corruptPattern = Pattern::query()->create([
        'user_id' => $user->id,
        'name' => 'Preserved Metadata Pattern',
        'original_image_path' => 'garment-patterns/corrupt.png',
        'polygon_data' => null,
        'width' => 0,
        'height' => 0,
        'area' => 0,
        'is_system' => false,
        'processing_status' => PatternProcessingStatus::Queued,
        'is_confirmed' => false,
    ]);
    $corruptJobRecord = PatternDetectionJob::query()->create([
        'pattern_id' => $corruptPattern->id,
        'status' => DetectionJobStatus::Pending,
    ]);

    DetectPatternContourJob::dispatchSync($corruptPattern->id, $corruptJobRecord->id);

    $corruptPattern->refresh();
    $corruptJobRecord->refresh();
    expect($corruptPattern->processing_status)->toBe(PatternProcessingStatus::Failed);
    expect($corruptPattern->name)->toBe('Preserved Metadata Pattern');
    expect($corruptPattern->user_id)->toBe($user->id);
    expect($corruptJobRecord->status)->toBe(DetectionJobStatus::Failed);
    expect($corruptJobRecord->error_message)->not->toBeEmpty();
});

test('polygon correction workspace saves vertex edits and redraws, preserves original AI polygon, rejects self-intersections, and resets to AI result', function () {
    $user = User::factory()->create();
    $cookies = garmentBuilderAuthCookies($user);
    $model = GarmentModel::factory()->for($user)->create();

    $originalAiPolygon = [
        ['x' => 100.0, 'y' => 80.0],
        ['x' => 500.0, 'y' => 80.0],
        ['x' => 500.0, 'y' => 720.0],
        ['x' => 100.0, 'y' => 720.0],
    ];

    $pattern = Pattern::factory()->unconfirmed()->for($user)->create([
        'name' => 'Front Body',
        'image_width' => 600,
        'image_height' => 800,
        'original_polygon_data' => $originalAiPolygon,
        'polygon_data' => $originalAiPolygon,
    ]);
    $model->patterns()->attach($pattern->id, [
        'quantity' => 1,
        'rotation_rules' => ['mode' => 'free', 'min_deg' => 0, 'max_deg' => 360, 'step_deg' => null, 'allowed_angles' => null],
    ]);

    // 1. Add vertex + move vertex (5 vertices)
    $editedFivePoints = [
        ['x' => 105.0, 'y' => 75.0],
        ['x' => 300.0, 'y' => 60.0],
        ['x' => 495.0, 'y' => 75.0],
        ['x' => 500.0, 'y' => 720.0],
        ['x' => 100.0, 'y' => 720.0],
    ];

    $this->withUnencryptedCookies($cookies)
        ->patch("/garment-patterns/{$pattern->id}/polygon", [
            'polygon_data' => $editedFivePoints,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $pattern->refresh();
    expect($pattern->polygon_data)->toHaveCount(5);
    // Original AI detection must NEVER be overwritten!
    expect($pattern->original_polygon_data)->toEqual($originalAiPolygon);

    // 2. Delete vertices / manual redraw from scratch (3-point collar triangle)
    $redrawnTriangle = [
        ['x' => 80.0, 'y' => 120.0],
        ['x' => 520.0, 'y' => 120.0],
        ['x' => 300.0, 'y' => 440.0],
    ];

    $this->withUnencryptedCookies($cookies)
        ->patch("/garment-patterns/{$pattern->id}/polygon", [
            'polygon_data' => $redrawnTriangle,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    expect($pattern->fresh()?->polygon_data)->toEqual($redrawnTriangle);
    expect($pattern->fresh()?->original_polygon_data)->toEqual($originalAiPolygon);

    // 3. Self-intersecting bowtie polygon is rejected by backend
    $selfIntersecting = [
        ['x' => 100.0, 'y' => 100.0],
        ['x' => 500.0, 'y' => 500.0],
        ['x' => 500.0, 'y' => 100.0],
        ['x' => 100.0, 'y' => 500.0],
    ];

    $this->withUnencryptedCookies($cookies)
        ->patch("/garment-patterns/{$pattern->id}/polygon", [
            'polygon_data' => $selfIntersecting,
        ])
        ->assertSessionHasErrors('polygon_data');

    expect($pattern->fresh()?->polygon_data)->toEqual($redrawnTriangle);

    // 4. Reset restores polygon_data back to immutable original_polygon_data
    $this->withUnencryptedCookies($cookies)
        ->post("/garment-patterns/{$pattern->id}/reset-polygon")
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    expect($pattern->fresh()?->polygon_data)->toEqual($originalAiPolygon);
});

test('manual dimension calibration computes scale_factor accurately for cm and mm, preserves aspect ratio, and rejects non-positive values', function () {
    $user = User::factory()->create();
    $cookies = garmentBuilderAuthCookies($user);

    // Exact 400 x 800 px rectangle -> aspect ratio 1 : 2, pixel area = 320,000 px^2
    $rectPolygon = [
        ['x' => 100.0, 'y' => 50.0],
        ['x' => 500.0, 'y' => 50.0],
        ['x' => 500.0, 'y' => 850.0],
        ['x' => 100.0, 'y' => 850.0],
    ];

    $pattern = Pattern::factory()->unconfirmed()->for($user)->create([
        'image_width' => 700,
        'image_height' => 1000,
        'original_polygon_data' => $rectPolygon,
        'polygon_data' => $rectPolygon,
    ]);

    // 1. Calibrate known height = 80 cm (800 mm) -> scale_factor = 1.0 mm/px -> width = 400 mm, height = 800 mm
    $this->withUnencryptedCookies($cookies)
        ->post("/garment-patterns/{$pattern->id}/calibrate", [
            'axis' => 'height',
            'known_value' => 80,
            'unit' => 'cm',
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $pattern->refresh();
    expect((float) $pattern->scale_factor)->toBe(1.0);
    expect((float) $pattern->width_mm)->toBe(400.0);
    expect((float) $pattern->height_mm)->toBe(800.0);
    expect((float) $pattern->area_mm2)->toBe(320000.0);
    // Polygon shape and pixel coordinates must remain untouched by calibration
    expect($pattern->polygon_data)->toEqual($rectPolygon);

    // 2. Calibrate known width = 200 mm -> scale_factor = 0.5 mm/px -> width = 200 mm, height = 400 mm, area = 80,000 mm^2
    $this->withUnencryptedCookies($cookies)
        ->post("/garment-patterns/{$pattern->id}/calibrate", [
            'axis' => 'width',
            'known_value' => 200,
            'unit' => 'mm',
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $pattern->refresh();
    expect((float) $pattern->scale_factor)->toBe(0.5);
    expect((float) $pattern->width_mm)->toBe(200.0);
    expect((float) $pattern->height_mm)->toBe(400.0);
    expect((float) $pattern->area_mm2)->toBe(80000.0);

    // 3. Reject zero and negative calibration dimensions
    $this->withUnencryptedCookies($cookies)
        ->post("/garment-patterns/{$pattern->id}/calibrate", [
            'axis' => 'width',
            'known_value' => 0,
            'unit' => 'cm',
        ])
        ->assertSessionHasErrors('known_value');

    $this->withUnencryptedCookies($cookies)
        ->post("/garment-patterns/{$pattern->id}/calibrate", [
            'axis' => 'height',
            'known_value' => -25,
            'unit' => 'mm',
        ])
        ->assertSessionHasErrors('known_value');
});

test('pattern configuration, confirmation readiness transitions, and optimization guard prevent unconfirmed patterns from being optimized', function () {
    $user = User::factory()->create();
    $cookies = garmentBuilderAuthCookies($user);
    $model = GarmentModel::factory()->for($user)->create(['status' => GarmentModelStatus::Draft]);

    $patternA = Pattern::factory()->unconfirmed()->for($user)->create(['name' => 'Sleeve']);
    $patternB = Pattern::factory()->unconfirmed()->for($user)->create(['name' => 'Collar']);

    $model->patterns()->attach($patternA->id, [
        'quantity' => 1,
        'rotation_rules' => ['mode' => 'free', 'min_deg' => 0, 'max_deg' => 360, 'step_deg' => null, 'allowed_angles' => null],
    ]);
    $model->patterns()->attach($patternB->id, [
        'quantity' => 1,
        'rotation_rules' => ['mode' => 'free', 'min_deg' => 0, 'max_deg' => 360, 'step_deg' => null, 'allowed_angles' => null],
    ]);

    // Uncalibrated pattern cannot be confirmed
    $this->withUnencryptedCookies($cookies)
        ->post("/garment-patterns/{$patternA->id}/confirm")
        ->assertSessionHasErrors('confirm');

    // Unconfirmed pattern is blocked by OptimizationResultRecorder
    $project = Project::factory()->for($user)->create();
    $fabric = Fabric::factory()->confirmed()->for($project)->create();
    $optJob = OptimizationJob::factory()->create([
        'project_id' => $project->id,
        'fabric_id' => $fabric->id,
        'status' => OptimizationJobStatus::Processing,
    ]);

    expect(fn () => (new OptimizationResultRecorder)->record($optJob, [
        [
            'name' => 'Blocked Layout',
            'utilization_percentage' => 80,
            'used_area' => 1000,
            'waste_area' => 250,
            'layout_data' => [],
            'placements' => [
                [
                    'pattern_id' => $patternA->id,
                    'quantity' => 2,
                    'position_x' => 0,
                    'position_y' => 0,
                    'polygon_data' => [
                        ['x' => 0, 'y' => 0],
                        ['x' => 30, 'y' => 0],
                        ['x' => 30, 'y' => 50],
                        ['x' => 0, 'y' => 50],
                    ],
                ],
            ],
        ],
    ]))->toThrow(InvalidArgumentException::class);

    // Update configuration (quantity, stepped rotation, grain direction)
    $this->withUnencryptedCookies($cookies)
        ->patch("/garment-models/{$model->id}/patterns/{$patternA->id}/config", [
            'name' => 'Long Sleeve',
            'quantity' => 2,
            'rotation_rules' => [
                'mode' => 'step',
                'step_deg' => 180,
            ],
            'grain_direction' => 'vertical',
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $pivotA = $model->modelPatterns()->where('pattern_id', $patternA->id)->firstOrFail();
    expect($pivotA->quantity)->toBe(2);
    expect($pivotA->rotation_rules['mode'])->toBe('step');
    expect($pivotA->rotation_rules['allowed_angles'])->toEqual([0.0, 180.0]);
    expect($pivotA->grain_direction)->toBe('vertical');

    // Calibrate & confirm Pattern A -> Model must STILL remain Draft because Pattern B is unconfirmed
    $this->withUnencryptedCookies($cookies)
        ->post("/garment-patterns/{$patternA->id}/calibrate", [
            'axis' => 'height',
            'known_value' => 62,
            'unit' => 'cm',
        ])
        ->assertSessionHasNoErrors();

    $this->withUnencryptedCookies($cookies)
        ->post("/garment-patterns/{$patternA->id}/confirm")
        ->assertSessionHasNoErrors();

    expect($patternA->fresh()?->is_confirmed)->toBeTrue();
    expect($model->fresh()?->status)->toBe(GarmentModelStatus::Draft);

    // Calibrate & confirm Pattern B -> Model automatically transitions to Ready!
    $this->withUnencryptedCookies($cookies)
        ->post("/garment-patterns/{$patternB->id}/calibrate", [
            'axis' => 'width',
            'known_value' => 420,
            'unit' => 'mm',
        ])
        ->assertSessionHasNoErrors();

    $this->withUnencryptedCookies($cookies)
        ->post("/garment-patterns/{$patternB->id}/confirm")
        ->assertSessionHasNoErrors();

    expect($model->fresh()?->status)->toBe(GarmentModelStatus::Ready);
    expect($model->fresh()?->isReadyForOptimization())->toBeTrue();

    // Modifying Pattern B polygon later demotes Pattern B & GarmentModel back to Draft
    $this->withUnencryptedCookies($cookies)
        ->patch("/garment-patterns/{$patternB->id}/polygon", [
            'polygon_data' => [
                ['x' => 90, 'y' => 80],
                ['x' => 510, 'y' => 80],
                ['x' => 510, 'y' => 700],
                ['x' => 90, 'y' => 700],
            ],
        ])
        ->assertSessionHasNoErrors();

    expect($patternB->fresh()?->is_confirmed)->toBeFalse();
    expect($model->fresh()?->status)->toBe(GarmentModelStatus::Draft);
});

test('pattern reuse copies pattern into a new independent record and private image file without shared mutable geometry', function () {
    Storage::fake('local');

    $user = User::factory()->create();
    $cookies = garmentBuilderAuthCookies($user);

    $sourceModel = GarmentModel::factory()->for($user)->create(['name' => 'Base Shirt']);
    $targetModel = GarmentModel::factory()->for($user)->create(['name' => 'Winter Flannel Shirt']);

    $srcImagePath = "garment-patterns/{$user->id}/source-collar.png";
    Storage::disk('local')->put($srcImagePath, 'fake-png-content-for-copy-verification');

    $sourceGeometry = [
        ['x' => 50.0, 'y' => 50.0],
        ['x' => 450.0, 'y' => 50.0],
        ['x' => 450.0, 'y' => 200.0],
        ['x' => 50.0, 'y' => 200.0],
    ];

    $sourcePattern = Pattern::factory()->for($user)->create([
        'name' => 'Classic Collar',
        'original_image_path' => $srcImagePath,
        'image_mime_type' => 'image/png',
        'image_width' => 500,
        'image_height' => 250,
        'original_polygon_data' => $sourceGeometry,
        'polygon_data' => $sourceGeometry,
        'width_mm' => 400.00,
        'height_mm' => 150.00,
        'area_mm2' => 60000.00,
        'scale_factor' => 1.000000,
        'processing_status' => PatternProcessingStatus::Confirmed,
        'is_confirmed' => true,
    ]);

    $sourceModel->patterns()->attach($sourcePattern->id, [
        'quantity' => 2,
        'rotation_rules' => ['mode' => 'step', 'min_deg' => 0, 'max_deg' => 360, 'step_deg' => 180, 'allowed_angles' => [0, 180]],
        'grain_direction' => 'horizontal',
    ]);

    $this->withUnencryptedCookies($cookies)
        ->post("/garment-models/{$targetModel->id}/patterns/copy", [
            'source_pattern_id' => $sourcePattern->id,
            'quantity' => 2,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $copiedPattern = $targetModel->patterns()->firstOrFail();

    expect($copiedPattern->id)->not->toBe($sourcePattern->id);
    expect($copiedPattern->copied_from_pattern_id)->toBe($sourcePattern->id);
    expect($copiedPattern->original_image_path)->not->toBe($sourcePattern->original_image_path);
    Storage::disk('local')->assertExists((string) $copiedPattern->original_image_path);
    Storage::disk('local')->assertExists($srcImagePath);

    // Mutate copied pattern geometry -> source pattern must remain 100% untouched
    $mutatedCopyGeometry = [
        ['x' => 20.0, 'y' => 20.0],
        ['x' => 480.0, 'y' => 20.0],
        ['x' => 480.0, 'y' => 230.0],
        ['x' => 20.0, 'y' => 230.0],
    ];

    $this->withUnencryptedCookies($cookies)
        ->patch("/garment-patterns/{$copiedPattern->id}/polygon", [
            'polygon_data' => $mutatedCopyGeometry,
        ])
        ->assertSessionHasNoErrors();

    expect($copiedPattern->fresh()?->polygon_data)->toEqual($mutatedCopyGeometry);
    expect($sourcePattern->fresh()?->polygon_data)->toEqual($sourceGeometry);
});

test('strict authorization prevents cross-user access to garment models, patterns, and private pattern image streams', function () {
    Storage::fake('local');

    $owner = User::factory()->create();
    $intruder = User::factory()->create();

    $privatePath = "garment-patterns/{$owner->id}/secret-sleeve.png";
    $sampleUpload = makeSampleGarmentPng('secret.png', 200, 200, [30, 30, 170, 30, 170, 170, 30, 170]);
    Storage::disk('local')->put($privatePath, (string) file_get_contents($sampleUpload->getRealPath()));

    $ownerModel = GarmentModel::factory()->for($owner)->create(['name' => 'Proprietary Jacket']);
    $ownerPattern = Pattern::factory()->unconfirmed()->for($owner)->create([
        'original_image_path' => $privatePath,
    ]);
    $ownerModel->patterns()->attach($ownerPattern->id, [
        'quantity' => 1,
        'rotation_rules' => ['mode' => 'free', 'min_deg' => 0, 'max_deg' => 360, 'step_deg' => null, 'allowed_angles' => null],
    ]);

    // Owner can stream their own private pattern image
    $this->withUnencryptedCookies(garmentBuilderAuthCookies($owner))
        ->get("/garment-patterns/{$ownerPattern->id}/image")
        ->assertOk()
        ->assertHeader('Content-Type', 'image/png');

    // Intruder is blocked with 403 across all model, workspace, mutation, and private file routes
    $intruderCookies = garmentBuilderAuthCookies($intruder);
    $intruderModel = GarmentModel::factory()->for($intruder)->create();

    $this->withUnencryptedCookies($intruderCookies)
        ->get("/garment-models/{$ownerModel->id}")
        ->assertForbidden();

    $this->withUnencryptedCookies($intruderCookies)
        ->patch("/garment-models/{$ownerModel->id}", ['name' => 'Hijacked'])
        ->assertForbidden();

    $this->withUnencryptedCookies($intruderCookies)
        ->delete("/garment-models/{$ownerModel->id}")
        ->assertForbidden();

    $this->withUnencryptedCookies($intruderCookies)
        ->get("/garment-models/{$ownerModel->id}/patterns/{$ownerPattern->id}/edit")
        ->assertForbidden();

    $this->withUnencryptedCookies($intruderCookies)
        ->patch("/garment-patterns/{$ownerPattern->id}/polygon", [
            'polygon_data' => [['x' => 10, 'y' => 10], ['x' => 90, 'y' => 10], ['x' => 50, 'y' => 90]],
        ])
        ->assertForbidden();

    $this->withUnencryptedCookies($intruderCookies)
        ->post("/garment-models/{$intruderModel->id}/patterns/copy", [
            'source_pattern_id' => $ownerPattern->id,
        ])
        ->assertForbidden();

    $this->withUnencryptedCookies($intruderCookies)
        ->get("/garment-patterns/{$ownerPattern->id}/image")
        ->assertForbidden();
});

test('status polling endpoint and Inertia workspace pages expose typed props without leaking internal filesystem paths', function () {
    Storage::fake('local');

    $user = User::factory()->create();
    $cookies = garmentBuilderAuthCookies($user);

    $model = GarmentModel::factory()->for($user)->create(['name' => 'Polling Dress Model']);
    $secretStoragePath = "garment-patterns/{$user->id}/internal-private-uuid.png";
    Storage::disk('local')->put($secretStoragePath, 'png-placeholder');

    $pattern = Pattern::factory()->unconfirmed()->for($user)->create([
        'name' => 'Skirt Panel',
        'original_image_path' => $secretStoragePath,
        'processing_status' => PatternProcessingStatus::Processing,
    ]);
    $job = PatternDetectionJob::factory()->for($pattern)->create([
        'status' => DetectionJobStatus::Processing,
        'started_at' => now(),
    ]);
    $model->patterns()->attach($pattern->id, [
        'quantity' => 2,
        'rotation_rules' => ['mode' => 'free', 'min_deg' => 0, 'max_deg' => 360, 'step_deg' => null, 'allowed_angles' => null],
    ]);

    // 1. Detail page Inertia props while job is processing (loading/active queue state)
    $this->withUnencryptedCookies($cookies)
        ->get("/garment-models/{$model->id}")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('garment-models/show')
            ->where('hasActiveJobs', true)
            ->where('model.id', $model->id)
            ->has('patterns', 1)
            ->where('patterns.0.processing_status', 'processing')
            ->where('patterns.0.image_url', "/garment-patterns/{$pattern->id}/image")
            ->missing('patterns.0.original_image_path'),
        );

    // 2. JSON status polling endpoint reports active job, then reflects completion when job finishes
    $pollingBefore = $this->withCredentials()
        ->withUnencryptedCookies($cookies)
        ->getJson("/garment-models/{$model->id}/patterns/status")
        ->assertOk();

    expect($pollingBefore->json('has_active_jobs'))->toBeTrue();
    expect(json_encode($pollingBefore->json()))->not->toContain('internal-private-uuid.png');

    $pattern->update(['processing_status' => PatternProcessingStatus::NeedsReview]);
    $job->update(['status' => DetectionJobStatus::Completed, 'completed_at' => now()]);

    $pollingAfter = $this->withCredentials()
        ->withUnencryptedCookies($cookies)
        ->getJson("/garment-models/{$model->id}/patterns/status")
        ->assertOk();

    expect($pollingAfter->json('has_active_jobs'))->toBeFalse();
    expect($pollingAfter->json('patterns.0.processing_status'))->toBe('needs_review');

    // 3. Pattern editor Inertia page props
    $this->withUnencryptedCookies($cookies)
        ->get("/garment-models/{$model->id}/patterns/{$pattern->id}/edit")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('garment-models/pattern-editor')
            ->where('model.id', $model->id)
            ->where('pattern.id', $pattern->id)
            ->where('pattern.processing_status', 'needs_review')
            ->has('siblingPatterns', 1),
        );
});
