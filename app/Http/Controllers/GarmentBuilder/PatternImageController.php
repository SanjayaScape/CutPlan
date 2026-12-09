<?php

namespace App\Http\Controllers\GarmentBuilder;

use App\Http\Controllers\Controller;
use App\Models\Pattern;
use App\Services\PatternProcessing\OpenCvContourService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use InvalidArgumentException;
use RuntimeException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class PatternImageController extends Controller
{
    public function show(
        Request $request,
        Pattern $pattern,
        OpenCvContourService $contourService,
    ): BinaryFileResponse {
        Gate::forUser($request->user())->authorize('view', $pattern);

        if ($pattern->original_image_path === null || trim($pattern->original_image_path) === '') {
            abort(404);
        }

        try {
            $safePath = $contourService->resolveSafePrivateImagePath($pattern->original_image_path);
        } catch (InvalidArgumentException|RuntimeException) {
            abort(404);
        }

        return response()->file($safePath, [
            'Content-Type' => $pattern->image_mime_type ?: 'image/png',
            'Cache-Control' => 'private, max-age=3600',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
